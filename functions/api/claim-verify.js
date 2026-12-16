// GET /api/claim-verify?code=...  -> { ok, valid, name, balance, issuedAt, ageHours }
import { json } from '../_lib/http.mjs';
import { checkCode } from '../_lib/claim.mjs';

export async function onRequestGet({ request, env }) {
  const secret = env.CLAIM_SECRET;
  if (!secret || secret.length < 16) return json({ ok: false, error: 'not-configured' }, 503, { 'Cache-Control': 'no-store' });
  const code = new URL(request.url).searchParams.get('code');
  const r = await checkCode(secret, code);
  if (!r) return json({ ok: true, valid: false }, 200, { 'Cache-Control': 'no-store' });
  return json({ ok: true, valid: true, ...r, ageHours: Math.round(((Date.now() - r.issuedAt) / 36e5) * 10) / 10 }, 200, { 'Cache-Control': 'no-store' });
}
