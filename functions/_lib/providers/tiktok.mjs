// TikTok provider — שלד לשלב הבא. כרגע כבוי (enabled: false), ולכן לא מופעל מהאתר.
//
// כדי להפעיל בהמשך:
//   1. לממש fetchLatest כך שיחזיר Item[] באותו מבנה כמו ב-youtube.mjs:
//        { id, platform: 'tiktok', title, url, thumbnail, publishedAt }
//   2. לשנות enabled ל-true.
//   3. באתר (index.html): להוסיף 'tiktok' למערך PLATFORMS בקוד הגלריה.
// שום דבר אחר לא צריך להשתנות: המיון, המטמון והתצוגה כבר מטפלים בכמה פלטפורמות.
//
// הערה: ל-TikTok אין API ציבורי פשוט כמו ליוטיוב. האפשרויות הן TikTok Display API
// (דורש אפליקציה מאושרת ו-OAuth של בעל החשבון) או רשימה שמתוחזקת ידנית.

import { ProviderError } from './youtube.mjs';

export const tiktok = {
  id: 'tiktok',
  enabled: false,
  async fetchLatest() {
    throw new ProviderError('tiktok provider is not implemented yet');
  },
};
