// YouTube provider — משתמש ב-YouTube Data API v3.
// עלות מכסה: channels.list (1 יחידה, רק בפעם הראשונה) + playlistItems.list (1 יחידה).
// בכוונה לא משתמשים ב-search.list (100 יחידות לקריאה).
//
// חוזה של provider (כל פלטפורמה עתידית, כמו TikTok, צריכה לעמוד בו):
//   { id, enabled, fetchLatest({ limit, env, fetchFn }) -> Promise<Item[]> }
//   Item = { id, platform, title, url, thumbnail, publishedAt (ISO), views, likes, comments (מספר או null) }

const API = 'https://www.googleapis.com/youtube/v3';
const VIDEO_ID = /^[\w-]{11}$/;
const CHANNEL_ID = /^UC[\w-]{22}$/;
const DEFAULT_HANDLE = 'peakkickil'; // הערוץ שמקושר באתר; אפשר לשנות עם YOUTUBE_HANDLE / YOUTUBE_CHANNEL_ID
const HIDDEN_TITLES = new Set(['Private video', 'Deleted video']);

export class ProviderError extends Error {}

const uploadsByHandle = new Map(); // handle -> uploads playlist id (נשמר בזיכרון בין קריאות)

async function call(fetchFn, endpoint, params, apiKey) {
  const url = new URL(`${API}/${endpoint}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('key', apiKey);
  const res = await fetchFn(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    let reason = '';
    try {
      const j = await res.json();
      reason = j?.error?.errors?.[0]?.reason || j?.error?.status || '';
    } catch {}
    // בכוונה בלי ה-URL בהודעה: הוא מכיל את המפתח.
    throw new ProviderError(`youtube ${endpoint} http ${res.status}${reason ? ` (${reason})` : ''}`);
  }
  return res.json();
}

async function uploadsPlaylistId({ env, fetchFn, apiKey }) {
  const channelId = (env.YOUTUBE_CHANNEL_ID || '').trim();
  if (channelId) {
    if (!CHANNEL_ID.test(channelId)) throw new ProviderError('YOUTUBE_CHANNEL_ID is invalid');
    return 'UU' + channelId.slice(2); // רשימת ההעלאות של ערוץ: UC… -> UU…, בלי קריאת API
  }
  const handle = (env.YOUTUBE_HANDLE || DEFAULT_HANDLE).trim().replace(/^@/, '');
  if (uploadsByHandle.has(handle)) return uploadsByHandle.get(handle);
  const data = await call(fetchFn, 'channels', { part: 'contentDetails', forHandle: '@' + handle }, apiKey);
  const id = data?.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!id) throw new ProviderError(`youtube channel not found: @${handle}`);
  uploadsByHandle.set(handle, id);
  return id;
}

// ‏maxres ו-standard/high הם 16:9 (או 4:3 עם פסים שחורים שנחתכים ע"י object-fit:cover בצד הלקוח).
function pickThumbnail(t = {}) {
  const url = (t.maxres || t.standard || t.high || t.medium || t.default || {}).url;
  return typeof url === 'string' && url.startsWith('https://') ? url : '';
}

export function normalize(items = []) {
  const out = [];
  for (const it of items) {
    const id = it?.contentDetails?.videoId || it?.snippet?.resourceId?.videoId;
    const title = (it?.snippet?.title || '').trim();
    const publishedAt = it?.contentDetails?.videoPublishedAt || '';
    const thumbnail = pickThumbnail(it?.snippet?.thumbnails);
    // סרטון פרטי/מחוק: אין לו תאריך פרסום ציבורי או שהכותרת היא placeholder
    if (!VIDEO_ID.test(id || '') || !title || HIDDEN_TITLES.has(title) || !publishedAt || !thumbnail) continue;
    out.push({
      id,
      platform: 'youtube',
      title,
      url: `https://www.youtube.com/watch?v=${id}`,
      thumbnail,
      publishedAt,
    });
  }
  return out.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export const youtube = {
  id: 'youtube',
  enabled: true,
  async fetchLatest({ limit, env, fetchFn = (...a) => fetch(...a) }) {
    const apiKey = (env.YOUTUBE_API_KEY || '').trim();
    if (!apiKey) throw new ProviderError('missing YOUTUBE_API_KEY');
    const playlistId = await uploadsPlaylistId({ env, fetchFn, apiKey });
    const data = await call(
      fetchFn,
      'playlistItems',
      { part: 'snippet,contentDetails', playlistId, maxResults: '50' },
      apiKey,
    );
    const items = normalize(data?.items).slice(0, limit);
    return withStats({ items, fetchFn, apiKey });
  },
};

const count = (v) => { const n = v == null || v === '' ? NaN : Number(v); return Number.isFinite(n) && n >= 0 ? n : null; };

// צפיות/לייקים/תגובות (videos.list, part=statistics: יחידת מכסה אחת לכל הבקשה).
// לייקים או תגובות שהוסתרו/כובו מוחזרים כ-null. כשל בשליפה לא מפיל את הגלריה.
export async function withStats({ items, fetchFn, apiKey }) {
  const blank = items.map((it) => ({ ...it, views: null, likes: null, comments: null }));
  if (!items.length) return blank;
  try {
    const data = await call(fetchFn, 'videos', { part: 'statistics', id: items.map((i) => i.id).join(','), maxResults: '50' }, apiKey);
    const by = new Map((data?.items || []).map((v) => [v.id, v.statistics || {}]));
    return items.map((it) => {
      const s = by.get(it.id) || {};
      return { ...it, views: count(s.viewCount), likes: count(s.likeCount), comments: count(s.commentCount) };
    });
  } catch (e) {
    console.error('[youtube] stats failed:', e.message);
    return blank;
  }
}

// מספר המנויים של הערוץ (channels.list, part=statistics: 1 יחידת מכסה).
// יוטיוב מעגל את המספר ל-3 ספרות משמעותיות; ערוצים שמסתירים מנויים מחזירים null.
export async function fetchChannelStats({ env, fetchFn = (...a) => fetch(...a) }) {
  const apiKey = (env.YOUTUBE_API_KEY || '').trim();
  if (!apiKey) throw new ProviderError('missing YOUTUBE_API_KEY');
  const channelId = (env.YOUTUBE_CHANNEL_ID || '').trim();
  if (channelId && !CHANNEL_ID.test(channelId)) throw new ProviderError('YOUTUBE_CHANNEL_ID is invalid');
  const handle = (env.YOUTUBE_HANDLE || DEFAULT_HANDLE).trim().replace(/^@/, '');
  const selector = channelId ? { id: channelId } : { forHandle: '@' + handle };
  const data = await call(fetchFn, 'channels', { part: 'statistics', ...selector }, apiKey);
  const st = data?.items?.[0]?.statistics;
  if (!st) throw new ProviderError('youtube channel stats not found');
  const n = Number(st.subscriberCount);
  return { subscribers: st.hiddenSubscriberCount || !Number.isFinite(n) ? null : n };
}
