// Cloudflare Worker: מגיש את האתר הסטטי (public/) ואת ה-API (/api/*).
import { onRequestGet as status } from '../functions/api/kick-status.js';
import { onRequestGet as videos } from '../functions/api/videos.js';
import { onRequestGet as stats } from '../functions/api/channel-stats.js';
import { onRequestPost as claim } from '../functions/api/claim.js';
import { onRequestGet as claimVerify } from '../functions/api/claim-verify.js';

// [handler לפי שיטה, מגבלת בקשות לדקה לכל כתובת IP, האם לחסום בקשות חוצות-אתרים]
const routes = {
  '/api/kick-status': { GET: status, limit: 60 },
  '/api/videos': { GET: videos, limit: 60 },
  '/api/channel-stats': { GET: stats, limit: 60 },
  '/api/claim': { POST: claim, limit: 6, sameOrigin: true, private: true },
  '/api/claim-verify': { GET: claimVerify, limit: 30, sameOrigin: true, private: true },
};

const SEC = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};

// הגבלת קצב בזיכרון (מאמץ סביר לכל מופע של ה-Worker). להגנה מלאה מומלץ גם חוק Rate Limiting ב-Cloudflare.
const hits = new Map();
export function rateLimited(key, limit, now = Date.now(), windowMs = 60000) {
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return arr.length > limit;
}

const reply = (body, status, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SEC, ...extra } });

function harden(res, route) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(SEC)) out.headers.set(k, v);
  if (route.private) { out.headers.delete('Access-Control-Allow-Origin'); out.headers.set('Cache-Control', 'no-store'); }
  return out;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const route = routes[url.pathname.replace(/\/+$/, '')];
    if (route) {
      const method = request.method === 'HEAD' ? 'GET' : request.method;
      const h = route[method];
      if (!h) return reply({ ok: false, error: 'method-not-allowed' }, 405, { Allow: ['GET', 'POST'].filter((m) => route[m]).join(', ') });
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      if (rateLimited(`${ip}|${url.pathname}`, route.limit)) return reply({ ok: false, error: 'too-many-requests' }, 429, { 'Retry-After': '60' });
      if (route.sameOrigin) {
        const origin = request.headers.get('Origin');
        const site = request.headers.get('Sec-Fetch-Site');
        if ((origin && origin !== url.origin) || site === 'cross-site') return reply({ ok: false, error: 'forbidden' }, 403);
      }
      try {
        return harden(await h({ request, env, waitUntil: (p) => ctx.waitUntil(p) }), route);
      } catch (e) {
        console.error('[api]', url.pathname, e && e.message);
        return reply({ ok: false, error: 'server-error' }, 500);
      }
    }
    if (url.pathname.startsWith('/api/')) return reply({ ok: false, error: 'not-found' }, 404);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD', ...SEC } });
    return env.ASSETS.fetch(request);
  },
};
