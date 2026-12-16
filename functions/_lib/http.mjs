// עזרי HTTP משותפים ל-Pages Functions
export const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', ...extra } });

export const fetcher = (...a) => fetch(...a);

// מטמון קצר בקצה של Cloudflare כדי לא להפציץ את Kick/YouTube כשיש הרבה גולשים
export async function cached(ctx, ttl, produce, keySuffix = '') {
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const u = new URL(ctx.request.url);
  // המפתח נבנה רק מפרמטרים שאושרו, כדי שאי אפשר יהיה להציף את המטמון ואת מכסת ה-API עם כתובות אקראיות
  const key = new Request(u.origin + u.pathname + keySuffix, { method: 'GET' });
  if (cache) { const hit = await cache.match(key); if (hit) return hit; }
  const res = await produce();
  if (cache && res.status === 200) {
    const out = new Response(res.body, res);
    out.headers.set('Cache-Control', `public, max-age=${ttl}`);
    ctx.waitUntil(cache.put(key, out.clone()));
    return out;
  }
  return res;
}
