// Cloudflare Worker: מגיש את האתר הסטטי (public/) ואת ה-API (/api/*).
import { onRequestGet as status } from '../functions/api/kick-status.js';
import { onRequestGet as videos } from '../functions/api/videos.js';
import { onRequestGet as stats } from '../functions/api/channel-stats.js';

const routes = { '/api/kick-status': status, '/api/videos': videos, '/api/channel-stats': stats };

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    const h = routes[pathname.replace(/\/+$/, '')];
    if (h) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405 });
      return h({ request, env, waitUntil: (p) => ctx.waitUntil(p) });
    }
    if (pathname.startsWith('/api/')) return new Response(JSON.stringify({ ok: false, error: 'not-found' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
    return env.ASSETS.fetch(request);
  },
};
