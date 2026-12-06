# שרת הנתונים של האתר (Cloudflare Worker)

הלוגיקה ב-`functions/` והניתוב ב-`src/worker.js`, באותו Worker עם האתר, ולכן אין CORS וכתובת הבסיס באתר היא `/api`.
כל המפתחות נקראים רק ממשתני הסביבה של Cloudflare ולא נשלחים לדפדפן.

## משתני סביבה (Settings → Variables and Secrets)
| שם | שימוש |
|---|---|
| `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET` | סטטוס לייב מה-API הרשמי של Kick |
| `YOUTUBE_API_KEY` | `/api/videos` ו-`/api/channel-stats` (לא חובה לאתר הנוכחי) |
| `KICK_CHANNEL_SLUG` | אופציונלי, ברירת מחדל `FizZon` |

## נקודות קצה
- `GET /api/kick-status` → `{ ok, online, viewers, title, category, thumbnail, startedAt }`. מטמון של 15 שניות בקצה. כשהערוץ לא משדר, האתר מסתיר את כרטיס "בשידור עכשיו".
- `GET /api/videos?platforms=youtube&limit=4` → סרטוני YouTube אחרונים: `{ items:[{ id, title, url, thumbnail, publishedAt, views, likes, comments }] }`. לייקים/תגובות שמוסתרים מוחזרים כ-null. עולה 2 יחידות מכסה לבקשה, עם מטמון.
- `GET /api/channel-stats` → `{ youtube:{ subscribers } }` (מוצג בכרטיס היוטיוב). עוקבי Kick רק אם הוגדר `KICK_DATA_URL`.

## טבלת "צופים גדולים"
האתר קורא את הקובץ `public/data/watchtime.json` (נטען מאותו דומיין, מתעדכן בכל Deploy):

    { "updatedAt": "2026-12-06T10:00:00Z", "entries": [ { "username": "name", "minutes": 4510 } ] }

האתר ממיין לפי `minutes`, מציג 10 הראשונים בשעות ודקות, ומציג "הטבלה תתעדכן בקרוב" כשהקובץ ריק.
