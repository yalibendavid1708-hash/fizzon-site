// סטטוס לייב של ערוץ Kick מה-API הרשמי. משתמש ב-KICK_CLIENT_ID / KICK_CLIENT_SECRET (טוקן אפליקציה, בשרת בלבד).
const ID = 'https://id.kick.com', API = 'https://api.kick.com/public/v1';
let tok = null;

async function appToken(env, fetchFn, force = false) {
  if (!force && tok && tok.exp > Date.now() + 60000) return tok.v;
  // KIKC_CLIENT_SECRET: שם שגוי שהוגדר בטעות בלוח הבקרה; נתמך זמנית עד שהשם יתוקן
  const id = (env.KICK_CLIENT_ID || '').trim(), secret = (env.KICK_CLIENT_SECRET || env.KIKC_CLIENT_SECRET || '').trim();
  if (!id) throw new Error('missing KICK_CLIENT_ID');
  if (!secret) throw new Error('missing KICK_CLIENT_SECRET');
  const res = await fetchFn(`${ID}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }).toString(),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`token http ${res.status}`); // בלי גוף התשובה
  const j = await res.json();
  if (!j.access_token) throw new Error('token: no access_token');
  tok = { v: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  return tok.v;
}

export const _reset = () => { tok = null; };

export function normalizeChannel(c) {
  const s = c?.stream;
  const online = !!(s && s.is_live);
  const pick = (v) => {
    if (Array.isArray(v)) v = v[0];
    if (v && typeof v === 'object') v = v.url || v.src || v.original || v.large || v.medium;
    if (typeof v !== 'string') return null;
    v = v.trim();
    if (v.startsWith('//')) v = 'https:' + v;
    else if (v.startsWith('http://')) v = 'https://' + v.slice(7);
    return /^https:\/\//.test(v) ? v : null;
  };
  const th = pick(s?.thumbnail) || pick(s?.thumbnail_url) || pick(c?.thumbnail) || pick(c?.stream_thumbnail) || null;
  const st = Date.parse(s?.start_time);
  return {
    online,
    viewers: online && Number.isFinite(Number(s.viewer_count)) ? Number(s.viewer_count) : null,
    title: online ? String(c.stream_title || '') : '',
    category: online ? String(c.category?.name || '') : '',
    thumbnail: online ? th : null,
    startedAt: online && Number.isFinite(st) ? new Date(st).toISOString() : null,
  };
}

export async function getStatus({ env, fetchFn }) {
  const slug = (env.KICK_CHANNEL_SLUG || 'FizZon').trim().toLowerCase();
  const call = async (force) => fetchFn(`${API}/channels?slug=${encodeURIComponent(slug)}`, {
    headers: { Authorization: `Bearer ${await appToken(env, fetchFn, force)}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000),
  });
  let res = await call(false);
  if (res.status === 401) res = await call(true);
  if (!res.ok) throw new Error(`channels http ${res.status}`);
  const j = await res.json();
  const c = Array.isArray(j?.data) ? j.data[0] : j?.data;
  if (!c) throw new Error('channel not found');
  return { ok: true, ...normalizeChannel(c) };
}
