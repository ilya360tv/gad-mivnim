/* ==========================================================================
   GAD MIVNIM — תוסף נגישות (a11y.js)
   עומד בדרישות ת"י 5568 / WCAG 2.0 AA. ללא שירותים חיצוניים.
   כל בחירה נשמרת ב-localStorage ומיושמת מחדש בטעינת העמוד.
   ========================================================================== */

(function () {
  'use strict';

  var STORE_KEY = 'gad-a11y';
  var MIN_STEP = -3, MAX_STEP = 3;   // 3 צעדים לכל כיוון
  var STEP_PCT = 10;                 // כל צעד = 10%

  /* מצב ברירת מחדל */
  var state = {
    text: 0,          // צעד גודל טקסט (-3..3)
    contrast: false,  // ניגודיות גבוהה
    grayscale: false, // גווני אפור
    links: false,     // הדגשת קישורים
    readable: false,  // פונט קריא
    motion: false,    // עצירת אנימציות
    cursor: false     // סמן גדול
  };

  /* מיפוי מפתח-הגדרה -> class על <html> */
  var CLASS_MAP = {
    contrast:  'a11y-contrast',
    grayscale: 'a11y-grayscale',
    links:     'a11y-links',
    readable:  'a11y-readable',
    motion:    'a11y-no-motion',
    cursor:    'a11y-big-cursor'
  };

  var root = document.documentElement;

  /* ---------- שמירה / טעינה ---------- */
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        for (var k in state) {
          if (saved.hasOwnProperty(k)) { state[k] = saved[k]; }
        }
      }
    } catch (e) { /* אחסון חסום — ממשיכים עם ברירת מחדל */ }
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
    catch (e) { /* מתעלמים */ }
  }

  /* ---------- החלת המצב על העמוד ---------- */
  function apply() {
    // גודל טקסט — משנה את font-size של <html> (כל היחידות rem מתכווצות/גדלות)
    root.style.fontSize = (100 + state.text * STEP_PCT) + '%';

    // מחלקות המצב
    for (var key in CLASS_MAP) {
      root.classList.toggle(CLASS_MAP[key], !!state[key]);
    }

    // עצירת/הפעלת סרטון ה-Hero
    var video = document.querySelector('.hero-video');
    if (video) {
      if (state.motion) {
        try { video.pause(); } catch (e) {}
      } else {
        video.muted = true;
        video.playsInline = true;
        var pr = video.play();
        if (pr && pr.catch) { pr.catch(function () {}); }
      }
    }

    syncControls();
  }

  /* ---------- סנכרון ה-UI של הפאנל למצב ---------- */
  function syncControls() {
    var val = document.getElementById('a11yTextVal');
    if (val) { val.textContent = (100 + state.text * STEP_PCT) + '%'; }

    var minus = document.getElementById('a11yTextMinus');
    var plus  = document.getElementById('a11yTextPlus');
    if (minus) { minus.disabled = (state.text <= MIN_STEP); }
    if (plus)  { plus.disabled  = (state.text >= MAX_STEP); }

    document.querySelectorAll('.a11y-toggle[data-a11y]').forEach(function (btn) {
      var k = btn.getAttribute('data-a11y');
      btn.setAttribute('aria-pressed', state[k] ? 'true' : 'false');
    });

    var undoBtn = document.getElementById('a11yUndo');
    if (undoBtn) { undoBtn.disabled = (stateHistory.length === 0); }
  }

  /* ---------- היסטוריה: "חזרה לשלב הקודם" ---------- */
  var stateHistory = [];
  var HISTORY_MAX = 30;

  function pushHistory() {
    stateHistory.push(JSON.stringify(state));
    if (stateHistory.length > HISTORY_MAX) { stateHistory.shift(); }
  }

  function undo() {
    if (!stateHistory.length) { return; }
    try { state = JSON.parse(stateHistory.pop()); } catch (e) { return; }
    save(); apply();
  }

  /* ---------- פעולות ---------- */
  function setText(delta) {
    var next = Math.max(MIN_STEP, Math.min(MAX_STEP, state.text + delta));
    if (next === state.text) { return; }
    pushHistory();
    state.text = next;
    save(); apply();
  }

  function toggle(key) {
    pushHistory();
    state[key] = !state[key];
    save(); apply();
  }

  function reset() {
    var before = JSON.stringify(state);
    var fresh = { text: 0, contrast: false, grayscale: false, links: false,
                  readable: false, motion: false, cursor: false };
    if (before === JSON.stringify(fresh)) { return; }
    pushHistory();
    state = fresh;
    save(); apply();
  }

  /* ---------- ניהול פאנל (פתיחה/סגירה + לכידת פוקוס) ---------- */
  var fab, panel, lastFocus = null;

  function getFocusable(container) {
    return Array.prototype.slice.call(container.querySelectorAll(
      'button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])'
    )).filter(function (el) { return el.offsetParent !== null; });
  }

  function openPanel() {
    lastFocus = document.activeElement;
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    fab.setAttribute('aria-expanded', 'true');
    var closeBtn = document.getElementById('a11yClose');
    requestAnimationFrame(function () { closeBtn.focus(); });
    document.addEventListener('keydown', onPanelKey, true);
  }

  function closePanel() {
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
    fab.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', onPanelKey, true);
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); } else { fab.focus(); }
  }

  function onPanelKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); closePanel(); return; }
    if (e.key === 'Tab') {
      var f = getFocusable(panel);
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  }

  /* ---------- מודאל הצהרת נגישות ---------- */
  var modal, modalLastFocus = null;

  function openModal() {
    modalLastFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    var stmtClose = document.getElementById('a11yStmtClose');
    requestAnimationFrame(function () { stmtClose.focus(); });
    document.addEventListener('keydown', onModalKey, true);
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.removeEventListener('keydown', onModalKey, true);
    if (modalLastFocus && modalLastFocus.focus) { modalLastFocus.focus(); }
  }

  function onModalKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
    if (e.key === 'Tab') {
      var f = getFocusable(modal);
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  }

  /* ---------- חיווט ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    fab   = document.getElementById('a11yFab');
    panel = document.getElementById('a11yPanel');
    modal = document.getElementById('a11yStatementModal');
    if (!fab || !panel) { return; }

    fab.addEventListener('click', function () {
      panel.classList.contains('is-open') ? closePanel() : openPanel();
    });
    document.getElementById('a11yClose').addEventListener('click', closePanel);

    // צעדי גודל טקסט
    document.getElementById('a11yTextPlus').addEventListener('click', function () { setText(+1); });
    document.getElementById('a11yTextMinus').addEventListener('click', function () { setText(-1); });

    // כפתורי טוגל
    document.querySelectorAll('.a11y-toggle[data-a11y]').forEach(function (btn) {
      btn.addEventListener('click', function () { toggle(btn.getAttribute('data-a11y')); });
    });

    // חזרה לשלב הקודם + איפוס
    var undoBtn = document.getElementById('a11yUndo');
    if (undoBtn) { undoBtn.addEventListener('click', undo); }
    document.getElementById('a11yReset').addEventListener('click', reset);

    // הצהרת נגישות
    var stmtLinks = document.querySelectorAll('.js-a11y-statement');
    stmtLinks.forEach(function (lnk) {
      lnk.addEventListener('click', function (e) { e.preventDefault(); openModal(); });
    });
    if (modal) {
      document.getElementById('a11yStmtClose').addEventListener('click', closeModal);
      modal.addEventListener('click', function (e) {
        if (e.target === modal) { closeModal(); }
      });
      // קישור "טופס יצירת הקשר" בתוך ההצהרה — סוגר את המודאל וגם את הפאנל
      var toContact = modal.querySelector('.js-a11y-close-to-contact');
      if (toContact) {
        toContact.addEventListener('click', function () {
          closeModal();
          if (panel.classList.contains('is-open')) { closePanel(); }
        });
      }
    }

    // דסקטופ (≥1024): הכפתור תמיד ממורכז על ציר העמודה השמאלית, 16px מתחת ל"שירות לקוחות" (css/style.css).
    // "חזרה למעלה" מתחתיו — רק אם יש מקום לשניהם עד תחתית המסך (24+54+12+56+32 = 178px מתחת לגלולה).
    // אם אין — html.a11y-short: "חזרה למעלה" עובר לתחתית העמודה הימנית (ממורכז על הציר שלה) ולא עולה על הגלולות.
    var deskMq = window.matchMedia('(min-width: 1024px)');
    var fitShort = function () {
      var short = false;
      if (deskMq.matches) {
        var last = document.querySelector('.site-header .main-nav a[href*="contact"]');
        var r = last && last.getBoundingClientRect();
        if (r && r.height) { short = window.innerHeight - r.bottom < 178; }
      }
      root.classList.toggle('a11y-short', short);
    };
    fitShort();
    window.addEventListener('load', fitShort);
    window.addEventListener('resize', fitShort);
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(fitShort); }
    if ('MutationObserver' in window) {                         // החלפת שפה משנה את גובה הגלולות
      new MutationObserver(function () { setTimeout(fitShort, 30); }).observe(root, { attributes: true, attributeFilter: ['lang', 'dir'] });
    }

    // החלת המצב השמור
    apply();
  });

  // החלה מוקדמת ככל האפשר של גודל טקסט + מחלקות (למניעת "הבהוב")
  load();
  root.style.fontSize = (100 + state.text * STEP_PCT) + '%';
  for (var key in CLASS_MAP) { root.classList.toggle(CLASS_MAP[key], !!state[key]); }

})();

/* מוזיקת רקע (opt-in) — js/bg-music.js */
;(function(){if(/(admin|manage|studio)/i.test(location.pathname)){return;}var s=document.createElement("script");s.src="js/bg-music.js?v=20261213m";s.defer=true;document.head.appendChild(s);})();

/* שער טעינה (ראו css/style.css "שער טעינה"): מגלה את העמוד אחרי שהגופנים נטענו, כל הסקריפטים סיימו למקם, והמיקום התייצב */
;(function () {
  var root = document.documentElement, done = false;
  var onReveal = null;
  function reveal() { if (done) { return; } done = true; root.classList.add('gm-ready'); if (onReveal) { var f = onReveal; onReveal = null; f(); } }
  function settle() {
    // ממתינים עד שהמיקום התייצב: אותו מדד (גובה/רוחב של אזור התוכן והכותרת) בשתי בדיקות רצופות
    var last = '', same = 0, n = 0;
    (function tick() {
      var m = document.getElementById('main'), h = null;
      var sig = [m ? m.scrollHeight : 0, m ? m.scrollWidth : 0, h ? h.getBoundingClientRect().height : 0, document.querySelectorAll('.pj-wheel-box svg,.page-scroll').length, (function () { var e = document.querySelector('.svc-ads,.pj-ads,.sd-ads,.contact-ads,.contact-grid,.hero-content .gmpr-card'); if (!e) { return 0; } var r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(','); })()].join('|');
      same = sig === last ? same + 1 : 0; last = sig; n++;
      if (same >= 2 || n > 24) { requestAnimationFrame(function () { requestAnimationFrame(reveal); }); } else { setTimeout(tick, 50); }
    })();
  }
  var fonts = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  var loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(function (r) { window.addEventListener('load', r, { once: true }); setTimeout(r, 900); });   // לא מחכים לתמונות כבדות — מקסימום 900ms
  Promise.all([fonts, loaded]).then(settle, reveal);
  setTimeout(reveal, 1500);
  /* ניווט רך (js/soft-nav.js): מפעיל מחדש את השער אחרי החלפת התוכן ומחזיר Promise שמסתיים כשהתוכן נחשף */
  window.GMGate = { restart: function () {
    done = false; root.classList.remove('gm-ready');
    return new Promise(function (res) { onReveal = res; var g = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(); g.then(settle, reveal); setTimeout(reveal, 1500); });
  } };
})();

/* טעינה מראש (Speculation Rules): עמודי האתר הפנימיים נטענים ברקע כשהמבקר מרחף / לוחץ על קישור. בלי עמודי ניהול. */
;(function () {
  try {
    if (!HTMLScriptElement.supports || !HTMLScriptElement.supports('speculationrules')) { return; }
    if (/(admin|manage|quotes|inquiries|content|visit|resubmit|consultant-pricing)/i.test(location.pathname)) { return; }
    var t = document.createElement('script'); t.type = 'speculationrules';
    t.textContent = JSON.stringify({ prerender: [{ eagerness: 'moderate', where: { and: [
      { href_matches: '/*.html' },
      { not: { href_matches: ['/admin.html', '/manage.html', '/quotes.html', '/inquiries.html', '/content.html', '/visit.html', '/resubmit.html', '/consultant-pricing.html'] } },
      { not: { selector_matches: '[target=_blank], [download], [rel~=nofollow]' } }
    ] } }] });
    document.head.appendChild(t);
  } catch (e) { /* ignore */ }
})();

/* מעבר בין עמודים (View Transition): מונע שגיאת "InvalidStateError ... already revealed" כשהעמוד הספיק להיצבע לפני שהמעבר התחיל (עמוד איטי) */
;(function () {
  function quiet(e) { var vt = e && e.viewTransition; if (!vt) { return; } ['ready', 'finished', 'updateCallbackDone'].forEach(function (k) { if (vt[k] && vt[k].catch) { vt[k].catch(function () {}); } }); }
  window.addEventListener('pagereveal', quiet); window.addEventListener('pageswap', quiet);
})();
