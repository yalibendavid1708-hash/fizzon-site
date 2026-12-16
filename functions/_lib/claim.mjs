// קוד תביעה חתום (HMAC-SHA256). הסוד נשמר רק ב-Cloudflare (CLAIM_SECRET).
export const MIN_BALANCE = 10000;
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const key = (secret) => crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

export function cleanName(v) {
  const n = String(v ?? '').trim().replace(/\s+/g, ' ');
  return /^[\w֐-׿ .\-]{2,30}$/.test(n) ? n : null;
}

export async function makeCode(secret, { name, balance, now = Date.now() }) {
  const payload = b64u(enc.encode(JSON.stringify({ n: name, b: balance, t: now })));
  const sig = b64u(await crypto.subtle.sign('HMAC', await key(secret), enc.encode(payload))).slice(0, 22);
  return `${payload}.${sig}`;
}

export async function checkCode(secret, code) {
  const [payload, sig] = String(code ?? '').trim().split('.');
  if (!payload || !sig) return null;
  const full = b64u(await crypto.subtle.sign('HMAC', await key(secret), enc.encode(payload))).slice(0, 22);
  if (full.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < full.length; i++) diff |= full.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff) return null;
  try {
    const p = JSON.parse(new TextDecoder().decode(fromB64u(payload)));
    return { name: p.n, balance: p.b, issuedAt: p.t };
  } catch { return null; }
}
