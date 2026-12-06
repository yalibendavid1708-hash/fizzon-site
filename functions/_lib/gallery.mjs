import { providers } from './providers/index.mjs';

const TTL_MS = 10 * 60 * 1000; // סרטון חדש יופיע באתר תוך עד ~10 דקות
const defaultCache = new Map(); // `${platform}:${limit}` -> { items, at }

export async function getGallery({
  platforms,
  limit,
  env = {},
  fetchFn = (...a) => fetch(...a),
  now = Date.now,
  cache = defaultCache,
}) {
  const status = {};
  const items = [];

  await Promise.all(
    platforms.map(async (name) => {
      const provider = providers[name];
      if (!provider || !provider.enabled) {
        status[name] = { ok: false, error: 'unavailable' };
        return;
      }
      const key = `${name}:${limit}`;
      const hit = cache.get(key);
      if (hit && now() - hit.at < TTL_MS) {
        status[name] = { ok: true, cached: true };
        items.push(...hit.items);
        return;
      }
      try {
        const fresh = await provider.fetchLatest({ limit, env, fetchFn });
        cache.set(key, { items: fresh, at: now() });
        status[name] = { ok: true };
        items.push(...fresh);
      } catch (e) {
        console.error(`[gallery] ${name} failed:`, e.message);
        if (hit) {
          // עדיף להציג נתון ישן מאשר גלריה ריקה
          status[name] = { ok: true, stale: true };
          items.push(...hit.items);
        } else {
          status[name] = { ok: false, error: 'fetch-failed' };
        }
      }
    }),
  );

  items.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  return {
    ok: Object.values(status).some((s) => s.ok),
    generatedAt: new Date(now()).toISOString(),
    platforms: status,
    items: items.slice(0, limit),
  };
}
