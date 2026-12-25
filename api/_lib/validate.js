// Checks what the browser sends to /api/claude before any of it reaches Claude or the
// database. Anything not listed here is dropped or rejected.

const MODES = ['lite', 'fast', 'think', 'fast_haiku', 'think_haiku', 'simplify', 'classify', 'recall', 'feynman'];
const MODULES = ['math', 'stats', 'econ', 'finance', 'general', 'classifier', 'recall', 'feynman'];
const LANGS = ['es', 'en'];

const MAX = {
  system: 40000,   // the app's longest instructions are about half of this
  message: 20000,  // a topic plus up to 5,000 characters of an uploaded file
  topic: 300,
  groupId: 64,
};

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

/* Returns { meta, request } ready to use, or { error } with a message for the user. */
function parseClaudeRequest(body) {
  if (!body) return { error: 'Invalid request body.' };

  const raw = body._meta && typeof body._meta === 'object' ? body._meta : {};
  // The mode decides the model, its limits and how usage is counted, so it can't be free text:
  // a request sent as mode "pending" used to be left out of the daily budget.
  if (!MODES.includes(raw.mode)) return { error: 'Invalid request body.' };
  const meta = {
    mode: raw.mode,
    module: MODULES.includes(raw.module) ? raw.module : 'general',
    lang: LANGS.includes(raw.lang) ? raw.lang : 'es',
    topic: text(raw.topic, MAX.topic),
    request_group_id: text(raw.request_group_id, MAX.groupId) || null,
  };

  // The app always sends exactly one user message made of plain text.
  const list = body.messages;
  if (!Array.isArray(list) || list.length !== 1) return { error: 'Invalid request body.' };
  const content = list[0] && list[0].role === 'user' ? list[0].content : null;
  if (typeof content !== 'string' || !content.trim()) return { error: 'Invalid request body.' };
  if (body.system !== undefined && typeof body.system !== 'string') return { error: 'Invalid request body.' };
  if (content.length > MAX.message || (body.system || '').length > MAX.system) return { error: 'Request too long.' };

  // Built from scratch: extra fields in the body never reach the Claude API.
  const request = { max_tokens: Number(body.max_tokens) || undefined, messages: [{ role: 'user', content }] };
  if (body.system) request.system = body.system;
  return { meta, request };
}

module.exports = { MODES, MODULES, MAX, parseClaudeRequest };
