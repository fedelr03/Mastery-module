// Shared request handling for every API endpoint: CORS, token and body parsing.

/* Only the app's own domain may call the API from a browser. localhost is allowed for
   local development, never in production. */
function allowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return null;
  try {
    const url = new URL(origin);
    if (url.host === req.headers.host) return origin;
    if (process.env.VERCEL_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(url.hostname)) return origin;
  } catch (_) { /* malformed origin */ }
  return null;
}

/* Sets the common headers. Returns true if the request was already answered. */
function preflight(req, res) {
  const origin = allowedOrigin(req);
  if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store'); // answers are personal: never kept by a proxy or browser
  if (req.method === 'OPTIONS') { res.status(200).end(); return true; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return true; }
  return false;
}

function bearerToken(req) {
  const m = /^Bearer\s+(\S+)$/i.exec(String(req.headers.authorization || '').trim());
  return m ? m[1] : '';
}

/* The body as a plain object, or null if it isn't one (bad JSON, "null", a list...). */
function readBody(req) {
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch (_) { return null; }
  return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
}

module.exports = { allowedOrigin, preflight, bearerToken, readBody };
