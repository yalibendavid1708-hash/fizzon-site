// GET /api/channel-stats -> { ok, youtube:{subscribers}, kick:{followers} }
import { getStats } from '../_lib/stats.mjs';
import { json, fetcher, cached } from '../_lib/http.mjs';
export const onRequestGet = (ctx) => cached(ctx, 60, async () => {
  const r = await getStats({ env: ctx.env, fetchFn: fetcher });
  return r.ok ? json(r, 200) : json({ ok: false, error: 'upstream-unavailable' }, 502, { 'Cache-Control': 'no-store' });
});
