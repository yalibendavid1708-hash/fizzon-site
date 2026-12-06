// GET /api/kick-status -> { online, viewers, title, category, thumbnail, startedAt }
import { getStatus } from '../_lib/status.mjs';
import { json, fetcher, cached } from '../_lib/http.mjs';

export const onRequestGet = (ctx) =>
  cached(ctx, 15, async () => {
    try { return json(await getStatus({ env: ctx.env, fetchFn: fetcher }), 200); }
    catch (e) {
      const missing = /^missing /.test(e.message); // הודעות השגיאה כאן לא כוללות סודות
      if (!missing) console.error('[kick-status]', e.message);
      return json({ ok: false, error: missing ? 'not-configured' : 'upstream-unavailable', detail: e.message, ...(missing ? { seenEnvNames: Object.keys(ctx.env || {}).filter((n) => n !== 'ASSETS') } : {}) }, missing ? 503 : 502, { 'Cache-Control': 'no-store' });
    }
  });
