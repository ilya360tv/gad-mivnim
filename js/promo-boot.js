/* ==========================================================================
   GAD MIVNIM — promo-boot.js: השלב המוקדם של חלון הפרסומות (מקור יחיד).
   tools/build-pages.js משבץ את הקובץ הזה כסקריפט inline ב-<head> של כל עמוד ציבורי (כדי שהבקשה תצא מיד, לפני שאר הדף),
   ו-js/promo-window.js (defer) משתמש בתוצאה דרך window.GMAds. אין בו מעקב, עוגיות או סטטיסטיקה.
   - רשימת הפרסומות הפעילות נשמרת ב-sessionStorage (gm:ads-list) לביקור: בקשה אחת לביקור, ורענון אחרי 10 דקות.
   - קובצי הפרסומות לא נטענים מכאן: הנגן מביא אותם מ-Vercel (media/ads/ — ראו js/ads-media.js, tools/optimize-ads.js),
     ופרסומת חדשה שעוד לא כווצה — דרך /media/sb/ (vercel.json). כך כמעט אין תעבורה מ-Supabase Storage.
   - פרטי החיבור כאן הם הפרטים הציבוריים (כמו ב-js/supabase-config.js) — ההגנה על הנתונים היא ב-RLS.
   ========================================================================== */
(function () {
  var U = 'https://sihttuieondsukpjdsvv.supabase.co', K = 'sb_publishable_LHWYdDvkw_uK83ZE8RyxPQ_1G5vClXN';
  var TTL = 10 * 60 * 1000;
  var G = window.GMAds = { url: U, key: K, bucket: '/media/sb/', list: null };
  function ss(k, v) {
    try { if (v === undefined) { return sessionStorage.getItem(k); } sessionStorage.setItem(k, v); } catch (e) { /* ignore */ }
    return null;
  }
  try { sessionStorage.removeItem('gm:ads-closed'); localStorage.removeItem('gm:ads-closed'); } catch (e) { /* ignore */ }   // סימון 'נסגר' ישן — מנוקה
  if (!window.fetch) { G.list = Promise.resolve([]); return; }
  // פרסומת חדשה נכנסת בסוף הסדר, ולכן מבקר היה מגיע אליה רק אחרי כל הסבב. מה שהועלה ב-48 השעות האחרונות מוצג ראשון
  // (החדש ביותר קודם); אחר כך שאר הפרסומות בסדר שנקבע בניהול
  var NEW_MS = 48 * 60 * 60 * 1000;
  function newestFirst(rows) {
    var at = function (r) { return Date.parse(r.created_at) || 0; };
    var isNew = function (r) { return Date.now() - at(r) < NEW_MS; };
    return rows.filter(isNew).sort(function (a, b) { return at(b) - at(a); }).concat(rows.filter(function (r) { return !isNew(r); }));
  }
  var cached = null;
  try {
    var c = JSON.parse(ss('gm:ads-list') || 'null');
    if (c && Array.isArray(c.rows) && c.t <= Date.now() && Date.now() - c.t < TTL) { cached = c.rows; }
  } catch (e) { /* ignore */ }
  if (cached) { cached = newestFirst(cached); G.list = Promise.resolve(cached); return; }
  G.list = fetch(U + '/rest/v1/ads?select=id,title,media_path,media_type,poster_path,alt_text,link_url,created_at&order=sort_order.asc,created_at.asc&limit=100',
    { headers: { apikey: K, Authorization: 'Bearer ' + K } })
    .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http_' + r.status)); })
    .then(function (rows) {
      rows = Array.isArray(rows) ? rows : [];
      ss('gm:ads-list', JSON.stringify({ t: Date.now(), rows: rows }));
      rows = newestFirst(rows);
      return rows;
    });
  G.list.catch(function () { /* בלי פרסומות — האתר ממשיך כרגיל */ });
})();
