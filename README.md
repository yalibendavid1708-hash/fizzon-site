# FizZon site
Cloudflare Worker אחד: אתר סטטי (`public/`) + API (`src/worker.js`, הלוגיקה ב-`functions/`).

## פריסה (Workers Builds, כמו שהפרויקט מוגדר היום)
- Build command: ריק. Deploy command: `npx wrangler deploy` (ההגדרות ב-`wrangler.jsonc`, שם ה-Worker חייב להישאר `fizzon-site`).
- משתנים: Settings → Variables and Secrets: `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET`, `YOUTUBE_API_KEY`. אחרי שינוי משתנים צריך Deploy חדש.

פירוט ה-API וטבלת הצפייה: `KICK-API.md`. בדיקות: `node --test test/status.test.mjs`.
