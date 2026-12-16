// Cloudflare Worker: מגיש את האתר הסטטי (public/) ואת ה-API (/api/*).
import { onRequestGet as status } from '../functions/api/kick-status.js';
import { onRequestGet as videos } from '../functions/api/videos.js';
import { onRequestGet as stats } from '../functions/api/channel-stats.js';
import { onRequestPost as claim } from '../functions/api/claim.js';
import { onRequestGet as claimVerify } from '../functions/api/claim-verify.js';

const routes = {
  '/api/kick-status': { GET: status },
  '/api/videos': { GET: videos },
  '/api/channel-stats': { GET: stats },
  '/api/claim': { POST: claim },
  '/api/claim-verify': { GET: claimVerify },
};

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    const route = routes[pathname.replace(/\/+$/, '')];
    if (route) {
      const method = request.method === 'HEAD' ? 'GET' : request.method;
      const h = route[method];
      if (!h) return new Response('Method Not Allowed', { status: 405, headers: { Allow: Object.keys(route).join(', ') } });
      return h({ request, env, waitUntil: (p) => ctx.waitUntil(p) });
    }
    if (pathname.startsWith('/api/')) return new Response(JSON.stringify({ ok: false, error: 'not-found' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
    return env.ASSETS.fetch(request);
  },
};
