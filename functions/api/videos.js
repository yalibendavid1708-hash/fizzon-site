// GET /api/videos?platforms=youtube&limit=8
import { getGallery } from '../_lib/gallery.mjs';
import { json, fetcher, cached } from '../_lib/http.mjs';
const ALLOWED = new Set(['youtube', 'tiktok']);
export const onRequestGet = (ctx) => {
  const q = new URL(ctx.request.url).searchParams;
  const platforms = [...new Set((q.get('platforms') || 'youtube').split(',').map((s) => s.trim().toLowerCase()).filter((s) => ALLOWED.has(s)))].sort();
  if (!platforms.length) platforms.push('youtube');
  const limit = Math.min(Math.max(parseInt(q.get('limit'), 10) || 8, 1), 24);
  return cached(ctx, 60, async () => {
  const r = await getGallery({ platforms, limit, env: ctx.env, fetchFn: fetcher });
  return r.ok ? json(r, 200) : json({ ok: false, error: 'upstream-unavailable', platforms: r.platforms }, 502, { 'Cache-Control': 'no-store' });
  }, `?platforms=${platforms.join(',')}&limit=${limit}`);
};
