import { fetchChannelStats } from './providers/youtube.mjs';

const TTL_MS = 10 * 60 * 1000;
const DEFAULT_KICK_URL = 'https://kick-data-server.netlify.app/api/kick-data?channel=FizZon';

// מחפש מספר עוקבים בתשובת kick-data הקיימת. קודם בשמות הצפויים, אחר כך חיפוש רקורסיבי
// אחרי מפתח שמתחיל ב-follow (בלי following), כדי לא להיות תלויים בשם מדויק.
export function findFollowers(json) {
  const c = json?.channel || json || {};
  for (const k of ['followers', 'followersCount', 'followers_count', 'followerCount', 'follower_count']) {
    const v = Number(c[k]);
    if (c[k] != null && c[k] !== '' && Number.isFinite(v) && v >= 0) return v;
  }
  const walk = (o, depth) => {
    if (!o || typeof o !== 'object' || depth > 4) return null;
    for (const [k, v] of Object.entries(o)) {
      if (/^follower/i.test(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) return v;
    }
    for (const v of Object.values(o)) {
      const r = walk(v, depth + 1);
      if (r !== null) return r;
    }
    return null;
  };
  return walk(json, 0);
}

async function fetchKickFollowers({ env, fetchFn }) {
  const url = (env.KICK_DATA_URL || DEFAULT_KICK_URL).trim();
  const res = await fetchFn(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`kick-data http ${res.status}`);
  const followers = findFollowers(await res.json());
  if (followers === null) throw new Error('kick-data has no followers field');
  return { followers };
}

// עוקבי Kick נטענים רק אם הוגדר KICK_DATA_URL (שרת הנתונים הישן ב-Netlify כבר לא בשימוש)
const sourcesFor = (env) => (env.KICK_DATA_URL ? { youtube: fetchChannelStats, kick: fetchKickFollowers } : { youtube: fetchChannelStats });

const defaultCache = {}; // name -> { value, at }

// מחזיר { ok, generatedAt, youtube: { subscribers }, kick: { followers } }.
// כל מקור עצמאי: כשל באחד לא מפיל את השני; בכשל מוגש נתון ישן אם קיים.
export async function getStats({ env = {}, fetchFn = (...a) => fetch(...a), now = Date.now, cache = defaultCache } = {}) {
  const out = { ok: false, generatedAt: new Date(now()).toISOString() };
  await Promise.all(
    Object.entries(sourcesFor(env)).map(async ([name, fn]) => {
      const hit = cache[name];
      if (hit && now() - hit.at < TTL_MS) { out[name] = hit.value; out.ok = true; return; }
      try {
        const value = await fn({ env, fetchFn });
        cache[name] = { value, at: now() };
        out[name] = value; out.ok = true;
      } catch (e) {
        console.error(`[stats] ${name} failed:`, e.message);
        if (hit) { out[name] = hit.value; out.ok = true; (out.stale ||= []).push(name); }
      }
    }),
  );
  return out;
}
