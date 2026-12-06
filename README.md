# FizZon site
אתר סטטי (`index.html`) + Cloudflare Pages Functions (`functions/api`).

## פריסה ב-Cloudflare Pages
1. Workers & Pages → Create → Pages → Connect to Git → המאגר הזה.
2. Framework preset: None. Build command: ריק. Build output directory: `/`.
3. Settings → Variables and Secrets: `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET`, `YOUTUBE_API_KEY`.
4. אחרי שינוי משתנים צריך Deploy חדש.

פירוט ה-API וטבלת הצפייה: `KICK-API.md`. בדיקות: `node --test test/status.test.mjs`.
