/* gateway.mjs — POST to the SHELL sandbox gateway (Ent Tools).

   The gateway presents a certificate signed by an internal CA that Node does
   not trust (the platform docs call it with `curl -k`), so these calls skip
   certificate verification. Nothing else in the site uses this helper: calls
   to public APIs go through normal fetch. Returns a fetch-like
   { ok, status, text(), json() }. */

import { request as httpsRequest } from 'node:https';
import { loadEnv } from './env.mjs';

export function gatewayConfigured() {
  loadEnv();
  return !!process.env.ENT_TOOLS_API_KEY;
}

export function gatewayUrl(path) {
  loadEnv();
  if (!process.env.ENT_TOOLS_URL) throw new Error('ENT_TOOLS_URL is not set (the address of the enterprise tools gateway).');
  const base = process.env.ENT_TOOLS_URL.replace(/\/$/, '');
  return base + path;
}

/* One retry on a dropped connection: the gateway occasionally resets a socket. */
export async function gatewayPost(path, body, opts = {}) {
  try { return await gatewayPostOnce(path, body, opts); }
  catch (e) {
    if (!/ECONNRESET|socket hang up|EPIPE|ETIMEDOUT/i.test((e && (e.code || e.message)) || '')) throw e;
    return gatewayPostOnce(path, body, opts);
  }
}

async function gatewayPostOnce(path, body, { contentType, headers = {}, timeoutMs = 300000 } = {}) {
  loadEnv();
  const key = process.env.ENT_TOOLS_API_KEY;
  if (!key) throw new Error('ENT_TOOLS_API_KEY is not set');
  let buf = body, ct = contentType;
  if (typeof body !== 'string' && !Buffer.isBuffer(body)) {   // FormData
    const r = new Response(body);
    ct = r.headers.get('content-type');
    buf = Buffer.from(await r.arrayBuffer());
  }
  return new Promise((resolvePost, reject) => {
    const req = httpsRequest(gatewayUrl(path), {
      method: 'POST', rejectUnauthorized: false, timeout: timeoutMs,
      headers: { 'X-API-Key': key, ...headers, 'content-type': ct, 'content-length': Buffer.byteLength(buf) },
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        resolvePost({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, text: async () => text, json: async () => JSON.parse(text) });
      });
    });
    req.on('timeout', () => req.destroy(new Error('Gateway request timed out')));
    req.on('error', reject);
    req.end(buf);
  });
}
