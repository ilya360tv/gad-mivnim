/* ==========================================================================
   GAD MIVNIM — נגן הפרסומות בכל העמודים הציבוריים (קובץ משותף יחיד; הקבצים נקראים promo כדי שחוסמי פרסומות לא יחסמו אותם).
   נטען ב-defer (לא חוסם רינדור). הרשימה והטעינה המוקדמת — js/promo-boot.js (משובץ ב-<head> ע"י tools/build-pages.js).
   אותו נגן בסגנון YouTube (class gmpr-yt) בכל מקום: הפרסומת במלואה מעל עותק מטושטש שלה, תג "פרסומת", פס התקדמות אדום ופקדים.
   דף הבית (index.html): הנגן במקום תמונת האולם (.hero-showroom-frame, מצב inline), ברוחב של שורת "לרשותכם…" בדיוק.
   בשום עמוד אין טקסט מתחת לנגן: כותרת הפרסומת היא רק השם הנגיש שלה (aria-label), והקישור — לחיצה על הפרסומת.
   בלי פרסומות פעילות — תמונת האולם המקורית נשארת.
   "שירות לקוחות" (contact.html): אותו נגן inline בתוך [data-ads-slot], בין הכותרת לטופס וברוחב תיבת הטופס.
   אין שם כרטיס צף ואין לשונית. בלי פרסומות פעילות המשבצת מוסתרת.
   בשאר העמודים: כרטיס קבוע בפינה התחתונה השמאלית של אזור התוכן (מצב float, 28% מהאזור, 300–420px, לא נגרר),
   עם כפתור "–" שמכווץ ללשונית "פרסומות ▲". מתחיל ממוזער: בעמודי טפסים/משפטיים (careers / tenders / privacy), במובייל (≤768px,
   ושם נפתח ברוחב מלא בתחתית), כשהמשתמש מזער, וכשהיה מכסה תוכן של העמוד בטעינה. באזור החברים של tenders אחרי כניסה — לא מוצג.
   'מסך מלא' פותח את הפרסומת על כל המסך; Esc / ✕ / הקטנה חוזרים.
   פרסומות של החברה ושל שותפיה בלבד. בלי רשתות פרסום, בלי מעקב, בלי עוגיות, בלי סטטיסטיקה (גרסה 1).
   תעבורה: הקבצים מוגשים מ-Vercel (media/ads/, המפה ב-js/ads-media.js; פרסומת שעוד לא כווצה — דרך /media/sb/).
   שום קובץ לא נטען מראש: תמונת פתיחה / תמונה — רק של הפרסומת שעל המסך (ושל הבאה בתור, קטנה); סרטון — רק כשתורו הגיע והנגן
   נראה בפועל (לשונית פעילה, הנגן בתוך המסך). כשהנגן לא נראה — עוצר, ואחרי 3 שניות גם מפסיק להוריד (וממשיך מאותה שנייה).
   אחסון: sessionStorage gm:ads-state (אותה פרסומת ואותה שנייה במעבר בין עמודים, ובחירת מזעור) / gm:ads-large-shown (העמוד
   הראשון בביקור — לטעינה מוקדמת) / gm:ads-list. הכול פונקציונלי — לא נשלח לשום מקום.
   ========================================================================== */
(function () {
  'use strict';
  var G = window.GMAds;                                            // נוצר ע"י js/promo-boot.js
  var OWN_SLOT = document.querySelector('[data-ads-slot]');        // משבצת בעמוד (contact.html)
  var noAds = function () { if (OWN_SLOT) { OWN_SLOT.hidden = true; } };   // אין מה להציג — לא משאירים מקום ריק
  if (!G || !G.list || !window.fetch) { noAds(); return; }
  if (window.__gmPromoStarted) { return; }                         // הגנה מהרצה כפולה
  window.__gmPromoStarted = true;

  var SESSION_KEY = 'gm:ads-large-shown';                          // "כבר נפתח עמוד בביקור הזה" (נקרא גם ב-js/promo-boot.js)
  var ROTATE_MS = 7000;
  var BUCKET_URL = G.bucket;                                       // '/media/sb/' (vercel.json → site-ads ב-Supabase)
  // קובץ הפרסומת: העותק המכווץ ב-Vercel (js/ads-media.js, נוצר ע"י tools/optimize-ads.js) — ואם עוד אין — דרך /media/sb/
  function fileUrl(p) { var m = window.GM_ADS_MEDIA || {}; return p ? (m[p] ? '/' + m[p] : BUCKET_URL + p) : ''; }
  var STATE_KEY = 'gm:ads-state';
  var FORM_PAGE = /\/(careers|tenders|privacy)(\.html)?$/.test(location.pathname);   // עמודי טפסים / משפטיים — מתחילים ממוזער
  var HOME = document.body && document.body.getAttribute('data-page') === 'hero' ? document.querySelector('.hero-showroom-frame') : null;   // דף הבית: משבצת במקום תמונת האולם
  var SLOT = HOME || OWN_SLOT;
  var INLINE = !!SLOT;
  var LINE = HOME ? document.querySelector('.hero .hero-showroom') : null;     // השורה שלפיה נקבע רוחב הנגן (בדף הבית בלבד)

  // מצב הכרטיס לאורך הביקור (בין עמודים): { mode, adId, t, paused }
  function readState() { try { var o = JSON.parse(sessionStorage.getItem(STATE_KEY) || 'null'); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
  function saveState(patch) {
    try { var o = readState() || {}; Object.keys(patch).forEach(function (k) { o[k] = patch[k]; }); sessionStorage.setItem(STATE_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ }
  }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } }

  try { ['gm:ads-pos', 'gm:ads-geo', 'gm:ads-large-at'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* ignore */ }   // מפתחות ישנים — נמחקים

  var isMobile = function () { return window.matchMedia('(max-width: 768px)').matches; };
  var calmNow = function () {
    return document.documentElement.classList.contains('a11y-no-motion') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };
  var safeHref = function (u) {
    if (typeof u !== 'string') { return ''; }
    u = u.trim();
    if (/^https:\/\/[^\s]+$/i.test(u)) { return u; }
    if (/^\/[^\s\/\\][^\s]*$/.test(u)) { return u; }                // עמוד פנימי באתר שלנו
    return '';
  };
  var isExternal = function (u) { return /^https:\/\//i.test(u); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- טעינת הפרסומות (מפתח ציבורי; ה-RLS מחזיר רק פעילות בטווח התאריכים) ---------- */
  G.list
    .then(function (rows) {
      var ads = (Array.isArray(rows) ? rows : []).filter(function (a) { return a && a.media_path && (a.media_type === 'image' || a.media_type === 'video'); });
      if (!ads.length) { noAds(); return; }                         // אין פרסומות פעילות — לא מופיע כלום
      if (document.prerendering) { document.addEventListener('prerenderingchange', function () { start(ads); }, { once: true }); } else { start(ads); }   // עמוד שנטען מראש: מתחילים רק בהפעלה — כך הנגן ממשיך מהשנייה העדכנית
    })
    .catch(function (e) { noAds(); if (window.console) { console.warn('promo window: לא נטענו פרסומות', e && e.message); } });

  // נפתח מיד (בלי השהיה). הסקריפט נטען ב-defer, אז ה-DOM כבר קיים; למקרה אחר — מחכים ל-DOMContentLoaded
  function start(ads) {
    var go = function () { cssReady(function () { init(ads); }); };
    if (document.body) { go(); } else { document.addEventListener('DOMContentLoaded', go); }
  }
  // קובץ העיצוב נטען בלי לחסום רינדור (media=print → all); לא פותחים את החלון לפני שהוא מוכן, כדי שלא יהיה הבהוב לא מעוצב
  function cssReady(cb) {
    var done = false, fire = function () { if (!done) { done = true; cb(); } };
    var l = document.querySelector('link[href*="promo.css"]');
    if (!l || l.media === 'all' || l.media === '') { fire(); return; }
    l.addEventListener('load', function () { setTimeout(fire, 0); });
    setTimeout(fire, 2500);
  }

  function init(ads) {

    var multi = ads.length > 1;
    var saved0 = readState() || {};
    var state = 'min', idx = 0, paused = calmNow() || !!saved0.paused, timer = null, root, card, backdrop, tab, media, btnPause, btnNext;
    var lastFocus = null, inertEls = [], firstVisit = false, resumeT = 0, pendingT = 0, gated = false, touched = false;

    /* ---------- בניית ה-DOM ---------- */
    root = document.createElement('div');
    root.className = 'gmpr-root';
    function adT(key, fb) { return window.gmT ? window.gmT(key, fb) : fb; }
    function adName(raw) {
      var s = raw || '';
      if ((document.documentElement.getAttribute('lang') || 'he') !== 'he' && /[\u0590-\u05FF]/.test(s)) return adT('ad_badge', 'Ad');
      return s || adT('ad_badge', 'Ad');
    }
    root.innerHTML =
      '<div class="gmpr-backdrop" hidden></div>' +
      '<div class="gmpr-card" data-state="min" tabindex="-1" hidden>' +
        '<div class="gmpr-bar">' +
          '<span class="gmpr-spacer"></span>' +
          '<span class="gmpr-label"></span>' +
          '<button type="button" class="gmpr-btn gmpr-pause">⏸</button>' +
          (multi ? '<button type="button" class="gmpr-btn gmpr-next">›</button>' : '') +
          '<button type="button" class="gmpr-btn gmpr-shrink"></button>' +
          '<button type="button" class="gmpr-btn gmpr-close">✕</button>' +
        '</div>' +
        '<div class="gmpr-media"></div>' +
      '</div>' +
      '<button type="button" class="gmpr-tab" hidden></button>';
    document.body.appendChild(root);
    backdrop = root.querySelector('.gmpr-backdrop');
    card = root.querySelector('.gmpr-card');
    tab = root.querySelector('.gmpr-tab');
    media = root.querySelector('.gmpr-media');
    btnPause = root.querySelector('.gmpr-pause');
    btnNext = root.querySelector('.gmpr-next');

    // שקופיות: תמונה/סרטון, עטופות בקישור אם יש link_url
    var slides = ads.map(function (a, i) {
      var el = document.createElement('div');
      el.className = 'gmpr-slide';
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', adName(a.title));             // השם הנגיש של הפרסומת (הכותרת לא מוצגת באתר)
      el.setAttribute('aria-hidden', 'true');
      var href = safeHref(a.link_url);
      var inner;
      if (a.media_type === 'video') {
        inner = '<video muted playsinline preload="none" aria-label="' + esc(adName(a.alt_text || a.title)) + '"' + (multi ? '' : ' loop') + '></video>';
      } else {
        inner = '<img alt="' + esc(adName(a.alt_text || a.title)) + '" decoding="async"' + (i === 0 ? ' fetchpriority="high"' : '') + ' draggable="false">';
      }
      // רקע: עותק מטושטש ומוחשך של אותה מדיה (לסרטון — תמונת הפתיחה), כדי שבמסך מלא לא יהיו פסים שחורים ושום דבר לא ייחתך
      inner = '<img class="gmpr-bg" alt="" aria-hidden="true" decoding="async" draggable="false">' + inner;
      if (href) {
        var ext = isExternal(href);
        el.innerHTML = '<a href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener sponsored"' : ' rel="sponsored"') + ' tabindex="-1">' + inner + '</a>';
      } else {
        el.innerHTML = '<div>' + inner + '</div>';
      }
      media.appendChild(el);
      var v = el.querySelector('video');
      if (v) {
        v.muted = true; v.defaultMuted = true; v.playsInline = true;
        v.addEventListener('ended', function () { if (idx === i && multi) { next(); } });
        v.addEventListener('error', function () { if (idx === i && multi) { clearTimeout(timer); timer = setTimeout(next, 1200); } });
      }
      return el;
    });

    /* ---------- הנגן בסגנון YouTube (אותו נגן בכל העמודים) ---------- */
    var yt = null;
    var shownIdx = -1, elapsed = 0, runStart = 0, stillMode = false;     // כמה זמן הפרסומת הנוכחית כבר נוגנה (תמונה)
    var icon = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
    var ICON = {
      play: icon('M7 4.5v15l12.5-7.5z'),
      pause: icon('M6 5h4.2v14H6zM13.8 5H18v14h-4.2z'),
      next: icon('M5 5.5l10 6.5-10 6.5zM16.2 5.5H19v13h-2.8z'),
      full: icon('M4 4h6v2.6H6.6V10H4zM14 4h6v6h-2.6V6.6H14zM4 14h2.6v3.4H10V20H4zM17.4 14H20v6h-6v-2.6h3.4z')
    };
    var fmt = function (s) { s = Math.max(0, s | 0); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
    function make(tag, cls, html) { var n = document.createElement(tag); n.className = cls; if (html) { n.innerHTML = html; } return n; }
    function togglePlay() { paused = !paused; updatePauseBtn(); schedule(); }
    function buildPlayer() {
      card.classList.add('gmpr-yt');
      var btn = function (cls, label, glyph, tip) { return '<button type="button" class="gmpr-ib ' + cls + '" aria-label="' + label + '" title="' + (tip || label) + '">' + glyph + '</button>'; };
      var player = make('div', 'gmpr-player');
      player.tabIndex = 0;
      player.setAttribute('role', 'group');
      player.setAttribute('aria-label', adT('ad_player', 'נגן הפרסומות'));
      player.appendChild(media);
      player.appendChild(make('span', 'gmpr-badge', adT('ad_badge', 'פרסומת')));
      if (!INLINE) { player.insertAdjacentHTML('beforeend', btn('gmpr-fmin', adT('ad_min', 'מזעור הפרסומות'), '<span aria-hidden="true">–</span>', adT('ad_min_tip', 'מזעור'))); }
      player.appendChild(make('div', 'gmpr-ctrl',
        '<div class="gmpr-prog" aria-hidden="true"><i></i><b></b></div><div class="gmpr-row">' +
          btn('gmpr-yplay', adT('ad_pause', 'עצירה'), ICON.pause) + (multi ? btn('gmpr-ynext', adT('ad_next', 'פרסומת הבאה'), ICON.next) : '') +
          '<bdi class="gmpr-time" dir="ltr"></bdi><span class="gmpr-gap"></span><bdi class="gmpr-count" dir="ltr"></bdi>' +
          btn('gmpr-yfull', adT('ad_full', 'מסך מלא'), ICON.full, adT('ad_full_tip', 'הגדלה')) + '</div>'));
      card.insertBefore(player, card.firstChild);
      var q = function (sel) { return card.querySelector(sel); };
      yt = { player: player, play: q('.gmpr-yplay'), full: q('.gmpr-yfull'), time: q('.gmpr-time'), count: q('.gmpr-count'), fill: q('.gmpr-prog i'), dot: q('.gmpr-prog b') };

      yt.play.addEventListener('click', togglePlay);
      yt.full.addEventListener('click', function () { toLarge(true); });
      if (multi) { q('.gmpr-ynext').addEventListener('click', function () { resumeT = 0; showAd(idx + 1); }); }
      // מקלדת (כשהנגן בפוקוס): רווח = הפעלה/עצירה, חץ ימינה = הבאה, חץ שמאלה = הקודמת
      player.addEventListener('keydown', function (e) {
        if (state === 'large') { return; }
        if (e.key === ' ' && e.target === player) { e.preventDefault(); togglePlay(); }
        else if (multi && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); resumeT = 0; showAd(idx + (e.key === 'ArrowRight' ? 1 : -1)); }
      });
      // מחשב: הפקדים נעלמים אחרי 2.5 שניות בלי תנועת עכבר וחוזרים בריחוף. מגע / "עצירת אנימציות": תמיד מוצגים
      var idleT = 0, fine = window.matchMedia('(hover: hover) and (pointer: fine)');
      yt.wake = function () {
        clearTimeout(idleT);
        player.classList.remove('is-idle');
        if (fine.matches && !calmNow()) { idleT = setTimeout(function () { if (!calmNow()) { player.classList.add('is-idle'); } }, 2500); }
      };
      ['pointerenter', 'pointermove', 'pointerdown', 'focusin', 'keydown'].forEach(function (ev) { player.addEventListener(ev, yt.wake); });
      yt.wake();
      var loop = function () { if ((state === 'inline' || state === 'float') && !document.hidden) { paint(); } window.requestAnimationFrame(loop); };
      window.requestAnimationFrame(loop);
    }
    // פס ההתקדמות והשעון: תמונה — 7 שניות; סרטון — האורך האמיתי
    function paint() {
      var v = slides[idx].querySelector('video'), cur, total;
      if (v && !stillMode) { total = isFinite(v.duration) ? v.duration : 0; cur = v.currentTime || 0; }
      else { total = ROTATE_MS / 1000; cur = Math.min(total, (elapsed + (runStart ? Date.now() - runStart : 0)) / 1000); }
      var pct = (total > 0 ? Math.min(100, cur / total * 100) : 0).toFixed(2) + '%';
      if (yt.fill.style.width !== pct) { yt.fill.style.width = pct; yt.dot.style.right = pct; }
      var all = Math.round(total), text = fmt(Math.min(cur, all)) + ' / ' + fmt(all);
      if (yt.time.textContent !== text) { yt.time.textContent = text; }
    }
    function updateCount() {
      yt.count.textContent = (idx + 1) + ' / ' + ads.length;
      paint();
    }
    // דף הבית: רוחב הנגן = רוחב הכתב עצמו של "לרשותכם … ועיצובים" (Range על הטקסט, לא תיבת האלמנט), וקצותיו על קצות השורה.
    // הגובה — 16:9 מהרוחב. מידות הנגן נקבעות רק מהשורה; הגובה הפנוי במסך לא מקטין את הרוחב.
    function applyPlayer() {
      if (!yt || !LINE || card.parentNode !== SLOT) { return; }
      var range = document.createRange();
      range.selectNodeContents(LINE);
      var ink = range.getBoundingClientRect();
      if (ink.width < 1) { return; }
      var origin = SLOT.getBoundingClientRect().left + (parseFloat(getComputedStyle(SLOT).borderLeftWidth) || 0);
      card.style.setProperty('--yt-w', ink.width.toFixed(2) + 'px');
      card.style.setProperty('--yt-x', (ink.left - origin).toFixed(2) + 'px');
    }
    buildPlayer();
    applyAdLabels();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        var now = en[en.length - 1].isIntersecting;
        if (now !== onScreen) { onScreen = now; schedule(); }
      }, { threshold: 0.15 }).observe(card);
    }
    if ('MutationObserver' in window) {
      new MutationObserver(applyAdLabels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    function mediaSrcOf(i) { return fileUrl(ads[i].media_path); }
    // התמונות של פרסומת (תמונת הפתיחה של סרטון / התמונה עצמה). הסרטון עצמו — רק ב-wantVideo(), כשתורו הגיע והנגן נראה
    function ensureLoaded(i) {
      var a = ads[i], el = slides[i];
      var bg = el.querySelector('.gmpr-bg');
      if (a.media_type === 'video') {
        var v = el.querySelector('video');
        if (a.poster_path) {
          var poster = fileUrl(a.poster_path);
          if (v && !v.getAttribute('poster')) { v.setAttribute('poster', poster); }
          if (bg && !bg.getAttribute('src')) { bg.src = poster; }
        }
      } else {
        var im = el.querySelector('img:not(.gmpr-bg)');
        if (im && !im.getAttribute('src')) { im.src = mediaSrcOf(i); }
        if (bg && !bg.getAttribute('src')) { bg.src = mediaSrcOf(i); }
      }
    }

    /* ---------- הצגת פרסומת + סיבוב ---------- */
    var onScreen = true;                                             // הנגן בתוך המסך (IntersectionObserver); מסך מלא — תמיד
    function visibleNow() { return (state === 'large' || state === 'float' || state === 'inline') && !document.hidden && !gated && (onScreen || state === 'large'); }
    function applyAdLabels() {
      // בדף הבית toInline() מעביר את הכרטיס אל .hero-showroom-frame (מחוץ ל-root).
      // חיפוש רק ב-root היה מפספס את התג והתוויות — הן נשארו בעברית עד רענון.
      var find = function (sel) { return (card && card.querySelector(sel)) || root.querySelector(sel); };
      var label = find('.gmpr-label');
      if (label) { label.textContent = adT('ad_badge', 'פרסומת'); }
      var badge = find('.gmpr-badge');
      if (badge) { badge.textContent = adT('ad_badge', 'פרסומת'); }
      if (tab) {
        tab.textContent = adT('ad_tab', 'פרסומות ▲');
        tab.setAttribute('aria-label', adT('ad_open', 'פתיחת הפרסומות'));
      }
      var shrink = find('.gmpr-shrink');
      if (shrink) {
        shrink.textContent = adT('ad_shrink_btn', 'הקטנה ⤡');
        shrink.setAttribute('aria-label', adT('ad_shrink', 'הקטנת החלון'));
      }
      var x = find('.gmpr-close');
      if (x) { x.setAttribute('aria-label', adT('lb_close', 'סגירה')); }
      var nxt = find('.gmpr-next');
      if (nxt) { nxt.setAttribute('aria-label', adT('ad_next', 'פרסומת הבאה')); }
      var fmin = find('.gmpr-fmin');
      if (fmin) { fmin.setAttribute('aria-label', adT('ad_min', 'מזעור הפרסומות')); fmin.title = adT('ad_min_tip', 'מזעור'); }
      var ynext = find('.gmpr-ynext');
      if (ynext) { ynext.setAttribute('aria-label', adT('ad_next', 'פרסומת הבאה')); ynext.title = adT('ad_next', 'פרסומת הבאה'); }
      var yfull = find('.gmpr-yfull');
      if (yfull) { yfull.setAttribute('aria-label', adT('ad_full', 'מסך מלא')); yfull.title = adT('ad_full_tip', 'הגדלה'); }
      if (yt && yt.player) { yt.player.setAttribute('aria-label', adT('ad_player', 'נגן הפרסומות')); }
      setRole();
      updatePauseBtn();
      slides.forEach(function (el, i) {
        var a = ads[i];
        el.setAttribute('aria-label', adName(a.title));
        var mediaEl = el.querySelector('img:not(.gmpr-bg), video');
        if (mediaEl) {
          if (mediaEl.tagName === 'IMG') mediaEl.alt = adName(a.alt_text || a.title);
          else mediaEl.setAttribute('aria-label', adName(a.alt_text || a.title));
        }
      });
    }
    function updatePauseBtn() {
      btnPause.textContent = paused ? '▶' : '⏸';
      btnPause.setAttribute('aria-label', adT(paused ? 'ad_play_rot' : 'ad_pause_rot', paused ? 'הפעלת החלפת הפרסומות' : 'השהיית החלפת הפרסומות'));
      btnPause.setAttribute('aria-pressed', paused ? 'true' : 'false');
      if (yt) {
        yt.play.innerHTML = paused ? ICON.play : ICON.pause;
        yt.play.setAttribute('aria-label', adT(paused ? 'ad_play' : 'ad_pause', paused ? 'הפעלה' : 'עצירה'));
        yt.play.title = adT(paused ? 'ad_play' : 'ad_pause', paused ? 'הפעלה' : 'עצירה');
      }
    }
    function showAd(i) {
      idx = (i + ads.length) % ads.length;
      if (idx !== shownIdx) { shownIdx = idx; elapsed = 0; runStart = 0; stillMode = false; pendingT = 0; }
      slides.forEach(function (el, k) {
        var on = k === idx;
        el.classList.toggle('is-on', on);
        el.setAttribute('aria-hidden', on ? 'false' : 'true');
        var link = el.querySelector('a');
        if (link) { link.tabIndex = on ? 0 : -1; }
        var v = el.querySelector('video');
        if (v && !on) { unload(v, false); }                                    // סרטון שירד מהמסך — מפסיק להוריד
      });
      ensureLoaded(idx);
      if (multi) { ensureLoaded((idx + 1) % ads.length); }                    // רק התמונה של הבאה בתור (קטנה) — לא הסרטון
      if (resumeT > 0 && ads[idx].media_type === 'video') {                   // המשך מאותה שנייה אחרי מעבר עמוד
        var rv = slides[idx].querySelector('video'), rt = resumeT, ri = idx;
        resumeT = 0;
        pendingT = rt;
        var applyT = function () { if (shownIdx !== ri) { return; } pendingT = 0; try { rv.currentTime = Math.max(0, Math.min(rt, (rv.duration || rt + 1) - 0.5)); } catch (e) { /* ignore */ } };
        if (rv.getAttribute('src') && rv.readyState > 0) { applyT(); } else { rv.addEventListener('loadedmetadata', applyT, { once: true }); }
      } else if (resumeT > 0) {                                                // תמונה: ממשיכים את אותן 7 שניות
        elapsed = Math.max(0, Math.min(ROTATE_MS - 500, resumeT * 1000));
        resumeT = 0;
      }
      schedule();
      updateCount();
    }
    function next() { showAd(idx + 1); }
    // תמונה: 7 שניות. עצירה והמשך ממשיכים מאותה נקודה (כמו בנגן וידאו)
    function runStill() {
      var wait = Math.max(0, ROTATE_MS - elapsed);
      runStart = Date.now();
      timer = setTimeout(function () {
        if (multi) { next(); } else { elapsed = 0; runStart = 0; schedule(); }
      }, wait);
    }
    // סרטון: מורידים רק עכשיו (תורו הגיע והנגן נראה). אחרי unload — ממשיכים מאותה שנייה
    function wantVideo(v) {
      if (v.getAttribute('src')) { return; }
      var at = +v.getAttribute('data-at') || 0;
      v.removeAttribute('data-at');
      v.preload = 'auto';
      v.src = mediaSrcOf(idx);
      if (at > 0) {
        var seek = function () { try { if (v.currentTime < at - 0.5) { v.currentTime = Math.min(at, (v.duration || at + 1) - 0.3); } } catch (e) { /* ignore */ } };
        v.addEventListener('loadedmetadata', seek, { once: true });
        v.addEventListener('canplaythrough', seek, { once: true });        // שרת בלי Range: אפשר לקפוץ רק אחרי שהקובץ ירד
      }
    }
    // עצירה + הפסקת ההורדה (keep = לזכור את השנייה, כדי להמשיך ממנה)
    function unload(v, keep) {
      try { v.pause(); } catch (e) { /* ignore */ }
      if (!v.getAttribute('src')) { if (!keep) { v.removeAttribute('data-at'); } return; }
      if (keep && v.currentTime > 0) { v.setAttribute('data-at', String(v.currentTime)); } else { v.removeAttribute('data-at'); }
      v.removeAttribute('src');
      try { v.load(); } catch (e) { /* ignore */ }
    }
    var parkTimer = 0;
    function schedule() {
      clearTimeout(timer);
      clearTimeout(parkTimer);
      if (runStart) { elapsed = Math.min(ROTATE_MS, elapsed + Date.now() - runStart); runStart = 0; }
      var v = slides[idx].querySelector('video');
      if (!visibleNow()) {
        if (v) {
          v.pause();
          parkTimer = setTimeout(function () { if (!visibleNow() && slides[idx].querySelector('video') === v) { unload(v, true); } }, 3000);
        }
        return;
      }
      if (v) {
        if (paused) { v.pause(); return; }
        wantVideo(v);
        var p = v.play();
        var mine = idx;
        if (p && p.catch) { p.catch(function () { if (multi && !paused && idx === mine) { clearTimeout(timer); stillMode = true; runStill(); } }); }
        return;                                                      // סרטון: עובר הלאה ב-ended
      }
      if (!paused) { runStill(); }
    }
    btnPause.addEventListener('click', function () { paused = !paused; updatePauseBtn(); schedule(); });
    if (btnNext) { btnNext.addEventListener('click', function () { showAd(idx + 1); }); }
    document.addEventListener('visibilitychange', schedule);

    /* ---------- מיקום ---------- */
    function applyGeo() { applyPlayer(); }
    function vis(el) {
      if (!el || el.hidden) { return null; }
      var cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) { return null; }
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) { return null; }
      if (r.right <= 0 || r.bottom <= 0 || r.left >= window.innerWidth || r.top >= window.innerHeight) { return null; }
      return { l: r.left, t: r.top, r: r.right, b: r.bottom };
    }
    function rectsOf(selectors) {
      var out = [];
      selectors.forEach(function (sel) {
        document.querySelectorAll(sel).forEach(function (el) { if (root.contains(el)) { return; } var r = vis(el); if (r) { out.push(r); } });
      });
      return out;
    }
    // אלמנטים שאסור לכסות: גלולות הניווט, כפתור הנגישות, "חזרה למעלה", סרגלים תחתונים
    var AVOID = ['.main-nav a', '.logo', '.nav-toggle', '#langBtn', '#a11yFab', '.back-top.is-visible', '.cookie-bar', '.cookie-banner', '#cookieBar', '#cookie-banner', '.info-bar', '[data-ads-avoid]'];
    function overlap(a, b, pad) { return a.left < b.r + pad && a.right > b.l - pad && a.top < b.b + pad && a.bottom > b.t - pad; }
    // המקום עצמו מוגדר ב-CSS (פינה תחתונה שמאלית של אזור התוכן; במובייל — רוחב מלא); כאן רק מתרחקים ממה שאסור לכסות:
    // הכרטיס עולה מעליו, והלשונית הקטנה זזה הצידה
    function lift(el) {
      el.style.removeProperty('--gm-bottom');
      el.style.removeProperty('--gm-left');
      if (el.hidden) { return; }
      var list = rectsOf(AVOID);
      for (var n = 0; n < 6; n++) {
        var r = el.getBoundingClientRect(), o = null;
        for (var i = 0; i < list.length; i++) { if (overlap(r, list[i], 6)) { o = list[i]; break; } }
        if (!o) { return; }
        if (el === tab && o.r + 10 + r.width < window.innerWidth / 2) { el.style.setProperty('--gm-left', Math.ceil(o.r + 10) + 'px'); }
        else { el.style.setProperty('--gm-bottom', Math.ceil(window.innerHeight - o.t + 8) + 'px'); }
      }
    }
    function placeFloat() { if (state === 'float') { lift(card); } else if (state === 'min') { lift(tab); } }

    /* ---------- מעברי מצב ---------- */
    function setInert(on) {
      if (on) {
        inertEls = [];
        Array.prototype.forEach.call(document.body.children, function (el) {
          if (el === root || el.tagName === 'SCRIPT' || el.hasAttribute('inert')) { return; }
          el.setAttribute('inert', ''); inertEls.push(el);
        });
      } else { inertEls.forEach(function (el) { el.removeAttribute('inert'); }); inertEls = []; }
    }
    function flip(fromRect, toRect) {
      if (calmNow() || !card.animate) { return; }
      var dx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
      var dy = (fromRect.top + fromRect.height / 2) - (toRect.top + toRect.height / 2);
      var sx = fromRect.width / toRect.width;
      card.animate([
        { transformOrigin: '50% 50%', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ')' },
        { transformOrigin: '50% 50%', transform: 'none' }
      ], { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    function setRole() {
      if (state === 'large') {
        card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', adT('ad_badge', 'פרסומת'));
      } else {
        card.setAttribute('role', 'region'); card.removeAttribute('aria-modal'); card.setAttribute('aria-label', adT('ad_tab', 'פרסומות').replace(' ▲', ''));
      }
    }
    function toLarge(animate) {
      var before = !card.hidden ? card.getBoundingClientRect() : null;
      if (card.parentNode !== root) { root.appendChild(card); }
      lastFocus = document.activeElement;
      state = 'large';
      tab.hidden = true;
      card.hidden = false;
      card.dataset.state = 'large';
      setRole();
      backdrop.hidden = false;
      void backdrop.offsetWidth;
      backdrop.classList.add('is-on');
      setInert(true);
      var after = card.getBoundingClientRect();
      if (animate && !calmNow() && card.animate) {
        if (before) { flip(before, after); }
        else { card.animate([{ opacity: 0, transform: 'scale(.88)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
      }
      showAd(idx);
      card.querySelector('.gmpr-shrink').focus();
    }
    // שאר העמודים: הכרטיס הקבוע בפינה
    function toFloat(animate, focusIt) {
      var before = state === 'large' ? card.getBoundingClientRect() : null;
      state = 'float';
      backdrop.classList.remove('is-on');
      backdrop.hidden = true;
      setInert(false);
      tab.hidden = true;
      card.hidden = false;
      card.dataset.state = 'float';
      setRole();
      placeFloat();
      if (before && animate) { flip(before, card.getBoundingClientRect()); }
      showAd(idx);
      if (focusIt) { (before ? yt.full : yt.player).focus({ preventScroll: true }); }
    }
    // חזרה למשבצת (בדף הבית: במקום תמונת האולם)
    function toInline(animate, focusIt) {
      var before = state === 'large' ? card.getBoundingClientRect() : null;
      state = 'inline';
      backdrop.classList.remove('is-on');
      backdrop.hidden = true;
      setInert(false);
      tab.hidden = true;
      SLOT.appendChild(card);
      SLOT.classList.add('has-ads');
      card.hidden = false;
      card.dataset.state = 'inline';
      setRole();
      applyPlayer();
      if (before && animate) { flip(before, card.getBoundingClientRect()); }
      showAd(idx);
      if (focusIt) { yt.full.focus(); }
    }
    // יציאה ממסך מלא: בדף הבית — חזרה למסגרת; בשאר העמודים — חזרה לכרטיס בפינה
    function leaveLarge() {
      if (INLINE) { toInline(true, true); } else { toFloat(true, true); }
    }
    // החלק הנראה בפועל של מלבן: נחתך לפי כל תיבות הגלילה / החיתוך שמעל האלמנט; מוסתר → null
    function clipped(el, r) {
      var l = r.left, t = r.top, rr = r.right, b = r.bottom;
      for (var n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
        var cs = getComputedStyle(n);
        if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) { return null; }
        if (n !== el && (cs.overflowX !== 'visible' || cs.overflowY !== 'visible')) {
          var c = n.getBoundingClientRect();
          l = Math.max(l, c.left); t = Math.max(t, c.top); rr = Math.min(rr, c.right); b = Math.min(b, c.bottom);
        }
      }
      return rr > l && b > t ? { left: l, top: t, right: rr, bottom: b } : null;
    }
    function covers(box, el, r) {
      var big = function (x) { return Math.min(box.right, x.right) - Math.max(box.left, x.left) > 8 && Math.min(box.bottom, x.bottom) - Math.max(box.top, x.top) > 8; };
      if (!big(r)) { return false; }
      var c = clipped(el, r);
      return !!c && big(c);
    }
    // האם הכרטיס היה מכסה תוכן של העמוד (טקסט, תמונות, שדות, כפתורים, כרטיסים)? — אם כן, מתחילים ממוזער
    function coversContent() {
      var main = document.querySelector('main');
      if (!main) { return false; }
      var wasHidden = card.hidden, wasState = card.dataset.state;
      card.hidden = false; card.dataset.state = 'float';
      lift(card);
      var box = card.getBoundingClientRect();
      if (wasHidden) { card.hidden = true; card.dataset.state = wasState; }
      var els = main.querySelectorAll('img, video, iframe, canvas, input, textarea, select, button, article, [class*="card"]');
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (!/^(IMG|VIDEO|IFRAME|CANVAS|INPUT|TEXTAREA|SELECT|BUTTON|ARTICLE)$/.test(el.tagName)) {   // "card" שלא מצייר כלום (עטיפה) — לא נחשב
          var cs = getComputedStyle(el);
          if (cs.backgroundColor === 'rgba(0, 0, 0, 0)' && cs.backgroundImage === 'none' && cs.boxShadow === 'none' && parseFloat(cs.borderTopWidth) === 0) { continue; }
        }
        if (covers(box, el, el.getBoundingClientRect())) { return true; }
      }
      var walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), range = document.createRange(), node;
      while ((node = walker.nextNode())) {
        if (!node.nodeValue.trim()) { continue; }
        range.selectNodeContents(node);
        var rects = range.getClientRects();
        for (var k = 0; k < rects.length; k++) { if (covers(box, node.parentElement, rects[k])) { return true; } }
      }
      return false;
    }
    function toMin(quiet) {
      state = 'min';
      card.hidden = true;
      card.dataset.state = 'min';
      backdrop.hidden = true;
      setInert(false);
      tab.hidden = false;
      placeFloat();
      schedule();
      if (quiet !== true) { tab.focus({ preventScroll: true }); }
    }

    card.querySelector('.gmpr-shrink').addEventListener('click', leaveLarge);
    card.querySelector('.gmpr-close').addEventListener('click', leaveLarge);     // הפס העליון (וה-✕) קיים רק במסך מלא
    if (!INLINE) {
      card.querySelector('.gmpr-fmin').addEventListener('click', function () { touched = true; toMin(); saveState({ mode: 'min' }); });
      tab.addEventListener('click', function () { touched = true; toFloat(false, true); saveState({ mode: 'small' }); });
      ['pointerdown', 'keydown'].forEach(function (ev) { card.addEventListener(ev, function () { touched = true; }); });
    }
    backdrop.addEventListener('click', function () { if (state === 'large') { leaveLarge(); } });

    function onKey(e) {
      if (state !== 'large') { return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); leaveLarge(); return; }
      if (e.key !== 'Tab') { return; }
      var f = Array.prototype.filter.call(card.querySelectorAll('button, a[href]'), function (el) { return el.offsetParent !== null && !el.disabled && el.tabIndex !== -1; });
      if (!f.length) { return; }
      var first = f[0], last = f[f.length - 1], act = document.activeElement;
      if (!card.contains(act)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && act === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && act === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);

    /* ---------- שינוי גודל / סיבוב מסך / "עצירת אנימציות" ---------- */
    var resizeTimer = null;
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { applyGeo(); placeFloat(); }, 120);
    }
    window.addEventListener('resize', onResize);
    new MutationObserver(function () {
      if (calmNow() && !paused) { paused = true; updatePauseBtn(); schedule(); }
      yt.wake();
      setTimeout(function () { applyGeo(); placeFloat(); }, 250);    // שפה / הגדלת טקסט וכו' — השורה, כפתור הנגישות והגלולות משתנים
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'lang', 'dir'] });
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      var onMq = function () { if (calmNow() && !paused) { paused = true; updatePauseBtn(); schedule(); } };
      if (mq.addEventListener) { mq.addEventListener('change', onMq); }
    }

    /* ---------- שמירת המצב בין עמודים + שער אזור החברים ---------- */
    function saveNow() {
      if (shownIdx < 0) { return; }                                 // עוד לא הוצגה פרסומת בעמוד — לא דורסים את המצב
      var v = slides[idx] && slides[idx].querySelector('video');
      var sec = v ? (pendingT || v.currentTime) : (elapsed + (runStart ? Date.now() - runStart : 0)) / 1000;
      var patch = { adId: ads[idx].id, t: Math.round(sec * 10) / 10 };
      if (!calmNow()) { patch.paused = paused; }
      saveState(patch);
    }
    window.addEventListener('pagehide', saveNow);
    document.addEventListener('visibilitychange', function () { if (document.hidden) { saveNow(); } });
    // tenders.html: אחרי כניסה (אזור החברים) — לא מוצג בכלל
    var members = document.getElementById('tnMembers');
    function applyGate() {
      gated = !!members && !members.hidden;
      root.hidden = gated;
      if (gated) {
        if (state === 'large') { setInert(false); }
        clearTimeout(timer);
        slides.forEach(function (el) { var v = el.querySelector('video'); if (v) { unload(v, true); } });
      } else { schedule(); }
    }
    if (members && window.MutationObserver) { new MutationObserver(applyGate).observe(members, { attributes: true, attributeFilter: ['hidden'] }); }

    /* ---------- פתיחה ראשונה ---------- */
    firstVisit = ssGet(SESSION_KEY) !== '1';
    ssSet(SESSION_KEY, '1');
    // ממשיכים מאותה פרסומת ושנייה שהיו בעמוד הקודם
    if (saved0.adId) {
      for (var k = 0; k < ads.length; k++) { if (ads[k].id === saved0.adId) { idx = k; resumeT = +saved0.t || 0; break; } }
    }
    updatePauseBtn();
    ensureLoaded(idx);
    if (INLINE) {
      // המדידה מתעדכנת אחרי טעינת גופן המכחול, אחרי הטעינה (ושוב כעבור חצי שנייה), בכל שינוי של השורה ובשינוי גודל / שפה
      var loaded = function () { applyGeo(); setTimeout(applyGeo, 500); };
      if (document.readyState === 'complete') { loaded(); } else { window.addEventListener('load', loaded); }
      if (LINE && window.ResizeObserver) { new ResizeObserver(function () { applyGeo(); }).observe(LINE); }
      if (LINE && document.fonts && document.fonts.load) {
        document.fonts.load('1em "Guttman Yad-Brush"', LINE ? LINE.textContent : 'לרשותכם')
          .then(function () { return document.fonts.ready; }).then(applyGeo, applyGeo);
      }
      window.addEventListener('gm:herofit', function () { if (state === 'inline') { applyGeo(); } });          // script.js הזיז את קבוצת האולם — מודדים מחדש
      if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { applyGeo(); }); }
      setTimeout(applyGeo, 1200);
      toInline(false, false);
      applyGate();
      return;
    }
    // שאר העמודים: מחכים שהתוכן יהיה על המסך (טעינה, לכל היותר 2 שניות) ואז מחליטים — כרטיס פתוח או לשונית
    var opened = false;
    var open = function () {
      if (opened) { return; }
      opened = true;
      showAd(idx);                                                   // המצב עדיין 'min' — טוען וממשיך מאותה נקודה בלי לנגן
      if (isMobile() || FORM_PAGE || saved0.mode === 'min' || coversContent()) {
        toMin(true);                                                 // לא נשמר כבחירת משתמש
      } else {
        toFloat(false, false);
        if (!calmNow() && card.animate) { card.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' }); }
        setTimeout(function () { if (!touched && state === 'float' && coversContent()) { toMin(true); } }, 1600);   // תוכן שנטען באיחור
      }
      applyGate();
      window.addEventListener('load', placeFloat);
      setTimeout(placeFloat, 1200);                                  // כפתור הנגישות / פונטים
    };
    if (document.readyState === 'complete') { setTimeout(open, 250); }
    else { window.addEventListener('load', function () { setTimeout(open, 250); }); setTimeout(open, 2000); }
  }
})();
