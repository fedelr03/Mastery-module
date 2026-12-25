import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { loadWithFakeSupabase, call, fakeDb } from './helpers.js';

const USER = { id: 'u1', email: 'u1@x' };
let db; let api; let fetchMock;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const log = (o) => ({ id: Math.random(), user_id: USER.id, estimated_cost: 0, mode: 'fast', created_at: ago(10 * 60_000), ...o });
const body = { messages: [{ role: 'user', content: 'hola' }], _meta: { mode: 'fast', topic: 'x', lang: 'es' } };

beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = 'k';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 's';
  db = fakeDb({ profiles: [{ id: USER.id, role: 'user' }, { id: 'adm', role: 'admin' }], usage_logs: [] });
  const client = { from: db.from, auth: { getUser: async (t) => ({ data: { user: t === 'adm' ? { id: 'adm', email: 'a@x' } : USER } }) } };
  api = loadWithFakeSupabase('../api/claude.js', () => client);
  fetchMock = vi.fn(async () => new Response(JSON.stringify({
    content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 1000, output_tokens: 500 }, stop_reason: 'end_turn',
  }), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('checkLimits', () => {
  it('lets a normal user through', async () => {
    expect(await api.checkLimits(db, USER.id)).toBeNull();
  });
  it('stops at the daily budget', async () => {
    db.tables.usage_logs.push(log({ estimated_cost: api.LIMITS.dailyCost, created_at: ago(1000) }));
    expect((await api.checkLimits(db, USER.id)).code).toBe('DAILY_LIMIT_REACHED');
  });
  it('stops too many calls in a minute, counting requests still in flight', async () => {
    for (let i = 0; i < api.LIMITS.perMinute; i++) db.tables.usage_logs.push(log({ mode: 'pending', created_at: ago(5000) }));
    expect((await api.checkLimits(db, USER.id)).code).toBe('RATE_LIMITED');
  });
  it('ignores stale reservations from a crashed request', async () => {
    for (let i = 0; i < api.LIMITS.perMinute; i++) db.tables.usage_logs.push(log({ mode: 'pending', created_at: ago(api.LIMITS.pendingTtlMs + 1000) }));
    expect(await api.checkLimits(db, USER.id)).toBeNull();
  });
});

describe('/api/claude', () => {
  it('reserves a usage row and fills it in with the real cost', async () => {
    const r = await call(api, { token: 'u1', body });
    expect(r.status).toBe(200);
    expect(db.tables.usage_logs).toHaveLength(1);
    const row = db.tables.usage_logs[0];
    expect(row.mode).toBe('fast');
    expect(row.estimated_cost).toBeGreaterThan(0);
    expect(row.input_tokens).toBe(1000);
  });
  it('answers 429 in the user language when over the limit, without calling the AI', async () => {
    db.tables.usage_logs.push(log({ estimated_cost: 5, created_at: ago(1000) }));
    const r = await call(api, { token: 'u1', body });
    expect(r.status).toBe(429);
    expect(r.body.error).toMatch(/Límite diario/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('admins are not limited', async () => {
    db.tables.usage_logs.push(log({ user_id: 'adm', estimated_cost: 5, created_at: ago(1000) }));
    expect((await call(api, { token: 'adm', body: { ...body, _meta: { ...body._meta, topic: 'admin' } } })).status).toBe(200);
  });
  it('drops the reservation when the AI call fails', async () => {
    fetchMock.mockImplementation(async () => { throw new Error('down'); });
    vi.useFakeTimers();
    const p = call(api, { token: 'u1', body: { ...body, _meta: { ...body._meta, topic: 'fails' } } });
    await vi.runAllTimersAsync();
    const r = await p;
    vi.useRealTimers();
    expect(r.status).toBe(502);
    expect(db.tables.usage_logs).toHaveLength(0);
  });
  it('a token claiming to be someone else is judged as the real user', async () => {
    // Payload says "adm" (admin, no limits) but Supabase says the token is u1's, who is blocked.
    const forged = 'x.' + Buffer.from(JSON.stringify({ sub: 'adm' })).toString('base64url') + '.y';
    db.tables.profiles[0].role = 'blocked';
    expect((await call(api, { token: forged, body: { ...body, _meta: { ...body._meta, topic: 'forged' } } })).status).toBe(403);
  });
  it('can not be used without logging in', async () => {
    expect((await call(api, { body })).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('rejects made-up modes ("pending" rows were left out of the budget)', async () => {
    for (const mode of ['pending', 'cached', '', undefined, { a: 1 }]) {
      expect((await call(api, { token: 'u1', body: { ...body, _meta: { mode, topic: 'x' } } })).status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('rejects bodies that are not a single text message', async () => {
    const m = (messages, extra = {}) => ({ messages, _meta: body._meta, ...extra });
    const bad = [null, 'null', '[]', '{', {}, m([]), m([{ role: 'assistant', content: 'x' }]),
      m([{ role: 'user', content: [{ type: 'image' }] }]), m([...body.messages, ...body.messages]),
      m([{ role: 'user', content: 'x'.repeat(20001) }]), m(body.messages, { system: [{ type: 'text', text: 'x' }] }),
      m(body.messages, { system: 'x'.repeat(40001) })];
    for (const b of bad) expect((await call(api, { token: 'u1', body: b })).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('extra fields never reach the Claude API', async () => {
    await call(api, { token: 'u1', body: { ...body, stream: true, mcp_servers: [{}], service_tier: 'x', container: 'y', _meta: { ...body._meta, topic: 'extra' }, messages: [{ role: 'user', content: 'extra' }] } });
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(Object.keys(sent).sort()).toEqual(['max_tokens', 'messages', 'model', 'output_config', 'thinking']);
  });
  it('a batch of simultaneous requests can not all slip past the budget', async () => {
    db.tables.usage_logs.push(log({ estimated_cost: api.LIMITS.dailyCost - 0.01, created_at: ago(1000) }));
    const all = await Promise.all(Array.from({ length: 4 }, (_, i) => call(api, { token: 'u1', body: { ...body, messages: [{ role: 'user', content: 'burst ' + i }] } })));
    expect(all.filter((r) => r.status === 200).length).toBeLessThanOrEqual(1);
  });
  it('refuses instead of working without limits when the database fails', async () => {
    const from = db.from; let broken = '';
    const client = { from: (t) => (t === broken ? { select: () => { throw new Error('db'); }, insert: () => { throw new Error('db'); } } : from(t)), auth: { getUser: async () => ({ data: { user: USER } }) } };
    api = loadWithFakeSupabase('../api/claude.js', () => client);
    broken = 'usage_logs';
    expect((await call(api, { token: 'u1', body })).status).toBe(503);
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    expect((await call(api, { token: 'u1', body })).status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('does not show provider errors to users', async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ error: { type: 'x', message: 'credit balance is too low' } }), { status: 403 }));
    const r = await call(api, { token: 'u1', body: { ...body, messages: [{ role: 'user', content: 'prov' }] } });
    expect(r.status).toBe(502);
    expect(JSON.stringify(r.body)).not.toMatch(/credit/);
    expect(db.tables.usage_logs).toHaveLength(0);
  });
  it('refused answers still count, because they are billed', async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ content: [], usage: { input_tokens: 1000, output_tokens: 5 }, stop_reason: 'refusal' }), { status: 200 }));
    expect((await call(api, { token: 'u1', body: { ...body, messages: [{ role: 'user', content: 'ref' }] } })).status).toBe(422);
    expect(db.tables.usage_logs[0].estimated_cost).toBeGreaterThan(0);
  });
  it('other websites get no CORS permission, nor does localhost in production', async () => {
    const { allowedOrigin } = await import('../api/_lib/http.js').then((m) => m.default || m);
    const o = (origin) => allowedOrigin({ headers: { origin, host: 'app.com' } });
    expect(o('https://evil.com')).toBeNull();
    expect(o('https://app.com')).toBe('https://app.com');
    process.env.VERCEL_ENV = 'production';
    expect(o('http://localhost:3000')).toBeNull();
    delete process.env.VERCEL_ENV;
  });
  it('blocked users get 403', async () => {
    db.tables.profiles[0].role = 'blocked';
    expect((await call(api, { token: 'u1', body })).status).toBe(403);
  });
});
