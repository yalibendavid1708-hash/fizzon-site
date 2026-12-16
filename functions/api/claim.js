// POST /api/claim  { name, balance } -> { ok, code, name, issuedAt }
import { json } from '../_lib/http.mjs';
import { makeCode, cleanName, MIN_BALANCE } from '../_lib/claim.mjs';

export async function onRequestPost({ request, env }) {
  const secret = env.CLAIM_SECRET;
  if (!secret || secret.length < 16) return json({ ok: false, error: 'not-configured' }, 503, { 'Cache-Control': 'no-store' });
  let body;
  try {
    const text = await request.text();
    if (text.length > 1000) throw new Error('big');
    body = JSON.parse(text);
  } catch { return json({ ok: false, error: 'bad-request' }, 400, { 'Cache-Control': 'no-store' }); }
  const name = cleanName(body?.name);
  const balance = Number.isInteger(body?.balance) ? body.balance : NaN;
  if (!name) return json({ ok: false, error: 'bad-name' }, 400, { 'Cache-Control': 'no-store' });
  if (!(balance >= MIN_BALANCE && balance <= 1e9)) return json({ ok: false, error: 'not-enough' }, 400, { 'Cache-Control': 'no-store' });
  const now = Date.now();
  return json({ ok: true, code: await makeCode(secret, { name, balance, now }), name, issuedAt: now }, 200, { 'Cache-Control': 'no-store' });
}
