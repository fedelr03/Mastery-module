import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const headers = Object.fromEntries(JSON.parse(read('vercel.json')).headers[0].headers.map((h) => [h.key, h.value]));
const csp = headers['Content-Security-Policy'];

describe('security headers', () => {
  it('the inline script in index.html is the one the policy allows', () => {
    const scripts = [...read('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(scripts).toHaveLength(1);
    expect(csp).toContain(`'sha256-${createHash('sha256').update(scripts[0]).digest('base64')}'`);
  });
  it('no inline event handlers, which the policy would block', () => {
    expect(read('index.html')).not.toMatch(/\son\w+=/);
  });
  it('scripts only come from the app itself', () => {
    const src = csp.match(/script-src ([^;]+)/)[1];
    expect(src).not.toMatch(/unsafe|https:|\*/);
    expect(read('src/module/io.js')).not.toMatch(/cdnjs|createElement\("script"\)/);
  });
  it('allows the database the app uses', () => {
    const url = read('src/supabase.js').match(/https:\/\/[a-z]+\.supabase\.co/)[0];
    expect(csp).toContain('connect-src \'self\' ' + url);
  });
});
