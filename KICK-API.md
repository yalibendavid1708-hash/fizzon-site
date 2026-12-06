# חיבור נתוני Kick לאתר FizZon

האתר (`fizzon-site.html`) רק מציג נתונים. הוא לא מכיל מפתחות, Client ID או Client Secret. כל הגישה ל-Kick נעשית בשרת הנפרד (Cloudflare Pages Functions) והאתר קורא רק ל-JSON ציבורי.

## הגדרה (שורה אחת)
בראש ה-HTML:

    <meta name="fizzon-api-base" content="/api">

כל עוד השדה ריק, האתר מציג "הנתונים יופיעו כאן ברגע שהשרת יתחבר" ולא מציג שום מספר.

## Endpoint 1: `GET {base}/kick-status` (האתר מרענן כל 30 שניות)
    { "online": true, "viewers": 1234, "title": "כותרת הלייב", "category": "EA FC 26",
      "thumbnail": "https://...", "startedAt": "2026-12-06T08:00:00Z" }
- `online=false` → כרטיס "בשידור עכשיו" מוסתר לגמרי. כשיש שידור הוא מציג תמונה, צופים, כותרת, קטגוריה וזמן שידור.
- `thumbnail`: כתובת https של התמונה האחרונה מהלייב (אופציונלי). `startedAt`: זמן תחילת השידור, והאתר סופר ממנו את משך השידור.
- `title`/`category` מועתקים כטקסט בלבד (אין הזרקת HTML).

## Endpoint 2: `GET {base}/kick-leaderboards` (האתר מרענן כל 5 דקות)
    {
      "kicks": { "weekly": [ {"rank":1,"username":"name","amount":1200} ], "monthly": [...], "all": [...] },
      "gifts": { "weekly": [...], "monthly": [...], "all": [...] }
    }
- מוצגים עד 10 שורות לכל טבלה. `allTime` מתקבל גם כחלופה ל-`all`. אם `rank` חסר, נקבע לפי הסדר.

## בצד השרת
- המפתחות ב-Variables and Secrets של Cloudflare בלבד.
- להחזיר `Access-Control-Allow-Origin: <כתובת האתר>` ו-`Content-Type: application/json`.
- מומלץ cache קצר (`Cache-Control: public, max-age=15` לסטטוס, `max-age=120` לטבלאות).
- קוד הצד-לקוח נמצא בבלוק `KickAPI` (רשת בלבד) ו-`KickUI` (תצוגה בלבד) בתוך ה-HTML.

## ב-Cloudflare Pages
- קבצי הפונקציות יושבים בתיקיית `functions/api/` (למשל `functions/api/kick-status.js` נגיש בכתובת `/api/kick-status`).
- כשהפונקציות באותו פרויקט עם האתר אין צורך ב-CORS, ובמטא מכניסים `content="/api"`.
