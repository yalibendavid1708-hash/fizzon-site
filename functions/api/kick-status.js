// GET /api/kick-status -> { online, viewers, title, category, thumbnail, startedAt }
import { getStatus } from '../_lib/status.mjs';
import { json, fetcher, cached } from '../_lib/http.mjs';

export const onRequestGet = (ctx) =>
  cached(ctx, 15, async () => {
    try { return json(await getStatus({ env: ctx.env, fetchFn: fetcher }), 200); }
    catch (e) { console.error('[kick-status]', e.message); return json({ ok: false, error: 'upstream-unavailable' }, 502, { 'Cache-Control': 'no-store' }); }
  });
