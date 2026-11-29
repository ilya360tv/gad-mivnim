/* ==========================================================================
   GAD MIVNIM — form-errors.js: הודעות שגיאה ליד השדה + קפיצה לשדה הראשון (כל הטפסים באתר).
   window.GMFormErrors:
     set(el, msg)          — מסגרת אדומה + הודעה בעברית מתחת לשדה (aria-invalid + aria-describedby)
     clear(el)             — מסיר (גם אוטומטית כשהשדה הופך לתקין — ראו watch)
     summary(box, n, msg)  — "יש לתקן 2 שדות" בראש הטופס / השלב (aria-live)
     jump(el)              — גלילה חלקה לשדה (גלוי במלואו מתחת להדר), פוקוס והדגשה קצרה
     watch(el, check)      — בדיקה ביציאה מהשדה (blur) ומחיקת ההודעה ברגע שהשדה תקין
     run(form, rules, box) — בודק רשימת כללים [{ el, check() → הודעה | '' }], מציג, וקופץ לראשון. מחזיר true אם תקין
   ההדגשה (רעידה קלה) כבויה כשמופעל "עצירת אנימציות" בתפריט הנגישות או prefers-reduced-motion.
   ========================================================================== */
(function () {
  'use strict';
  var uid = 0;

  // השדה "המארח" של ההודעה: .form-field / .cwz-field, או האלמנט עצמו
  function hostOf(el) { return (el && el.closest && el.closest('[data-fe-host], .form-field, .cwz-field')) || el; }
  function focusTarget(el) {
    if (!el) { return null; }
    if (el.matches && el.matches('input, select, textarea, button, [tabindex]')) { return el; }
    return el.querySelector('input:not([type="hidden"]):not([disabled]), select, textarea, button, [tabindex]') || el;
  }
  function msgEl(el, create) {
    var host = hostOf(el);
    var m = host.querySelector(':scope > .fe-msg');
    if (!m && create) {
      m = document.createElement('p');
      m.className = 'fe-msg';
      m.id = 'fe-' + (++uid);
      host.appendChild(m);
    }
    return m;
  }
  function describe(target, id, on) {
    if (!target || !target.setAttribute) { return; }
    var ids = (target.getAttribute('aria-describedby') || '').split(/\s+/).filter(function (x) { return x && x !== id; });
    if (on) { ids.push(id); }
    if (ids.length) { target.setAttribute('aria-describedby', ids.join(' ')); } else { target.removeAttribute('aria-describedby'); }
  }

  function set(el, msg) {
    if (!el) { return; }
    var host = hostOf(el), m = msgEl(el, true), t = focusTarget(el);
    m.textContent = msg;
    m.hidden = false;
    host.classList.add('fe-invalid');
    if (t) { t.setAttribute('aria-invalid', 'true'); describe(t, m.id, true); }
  }
  var boxes = [];                                   // סיכומים פעילים — מתעדכנים כשמתקנים שדה
  function clear(el) {
    if (!el) { return; }
    var host = hostOf(el), m = msgEl(el, false), t = focusTarget(el);
    var was = host.classList.contains('fe-invalid');
    host.classList.remove('fe-invalid');
    if (t) { t.removeAttribute('aria-invalid'); }
    if (m) { m.hidden = true; m.textContent = ''; describe(t, m.id, false); }
    if (was) { refresh(); }
  }
  function refresh() {
    boxes = boxes.filter(function (b) { return document.contains(b.box) && !b.box.hidden; });
    boxes.forEach(function (b) {
      var n = b.rules.filter(function (r) { return document.contains(r.el) && hostOf(r.el).classList.contains('fe-invalid'); }).length;
      summary(b.box, n);
    });
  }
  function summary(box, n, text) {
    if (!box) { return; }
    box.setAttribute('aria-live', 'polite');
    box.setAttribute('role', 'status');
    if (!n && !text) { box.hidden = true; box.textContent = ''; return; }
    var langMsg = function (key, fb, map) {
      var g = window.gmFill || window.gmT;
      if (!g) { return fb; }
      return window.gmFill ? window.gmFill(key, map || {}, fb) : window.gmT(key, fb);
    };
    box.textContent = text || (n === 1 ? langMsg('fe_fix_one', 'יש לתקן שדה אחד') : langMsg('fe_fix_n', 'יש לתקן {n} שדות', { n: n }));
    box.hidden = false;
  }
  function calm() {
    return document.documentElement.classList.contains('a11y-no-motion') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function jump(el) {
    if (!el) { return; }
    var host = hostOf(el), t = focusTarget(el);
    host.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' });
    if (t && t.focus) { t.focus({ preventScroll: true }); }
    host.classList.remove('fe-flash');
    void host.offsetWidth;
    if (!calm()) { host.classList.add('fe-flash'); setTimeout(function () { host.classList.remove('fe-flash'); }, 900); }
  }
  // check() מחזיר הודעה (לא תקין) או '' (תקין)
  function watch(el, check) {
    if (!el || el.__feWatch) { return; }
    el.__feWatch = true;
    var t = focusTarget(el) || el;
    var touched = false;
    t.addEventListener('blur', function () {
      if (!touched && !String(t.value || '').trim()) { return; }      // לא מציגים שגיאה על שדה ריק שרק עברו בו
      var m = check(); if (m) { set(el, m); } else { clear(el); }
    });
    ['input', 'change'].forEach(function (ev) {
      t.addEventListener(ev, function () {
        touched = true;
        if (!hostOf(el).classList.contains('fe-invalid')) { return; }
        if (!check()) { clear(el); }
      });
    });
  }
  // שדה עם הודעה משלו (קיימת בטופס, למשל תיבת הקובץ): מסמנים בלבד ומקשרים את ההודעה הקיימת
  function mark(el, msgId) {
    var host = hostOf(el), t = focusTarget(el);
    host.classList.add('fe-invalid');
    if (t) { t.setAttribute('aria-invalid', 'true'); if (msgId) { describe(t, msgId, true); } }
  }
  function run(rules, box) {
    var bad = [];
    rules.forEach(function (r) {
      if (!r.el || !document.contains(r.el)) { return; }
      var m = r.check();
      if (m && r.own) { mark(r.el, r.own); bad.push(r.el); }
      else if (m) { set(r.el, m); bad.push(r.el); }
      else { clear(r.el); }
    });
    summary(box, bad.length);
    boxes = boxes.filter(function (b) { return b.box !== box; });
    if (box && bad.length) { boxes.push({ box: box, rules: rules }); }
    if (bad.length) { jump(bad[0]); }
    return !bad.length;
  }

  // חיבור טופס: סיכום בראש הטופס + בדיקה ביציאה משדה. מחזיר { check() → true אם תקין, reset(), box }
  // rules: [{ el, check() → הודעה | '', own: id של הודעה קיימת (לא נוצרת הודעה חדשה) }]
  function attach(form, rules, opts) {
    opts = opts || {};
    var box = form.querySelector('.fe-summary');
    if (!box) {
      box = document.createElement('p');
      box.className = 'fe-summary';
      box.hidden = true;
      var at = opts.before || form.firstElementChild;
      while (at && at.matches && at.matches('input[type="hidden"], [hidden].role-form__hp')) { at = at.nextElementSibling; }
      form.insertBefore(box, at || null);
    }
    rules.forEach(function (r) {
      if (!r.own && r.el && r.el.matches && r.el.matches('input, textarea, select')) { watch(r.el, r.check); }
    });
    return {
      box: box,
      check: function () { return run(rules, box); },
      reset: function () { rules.forEach(function (r) { clear(r.el); }); summary(box, 0); }
    };
  }

  // כללי בדיקה משותפים
  function feT(key, fb, map) {
    if (window.gmFill) { return window.gmFill(key, map || {}, fb); }
    return fb;
  }
  var V = {
    phone: function (v) {
      var s = String(v || '').replace(/[\s\-().]/g, '').replace(/^\+972/, '0');
      return /^0(5\d{8}|7\d{8}|[2-489]\d{7})$/.test(s) ? '' : feT('fe_phone', 'מספר טלפון לא תקין – יש להזין 10 ספרות (⁦05X-XXXXXXX⁩)');
    },
    email: function (v) {
      var s = String(v || '').trim();
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 200 && s.toLowerCase().indexOf('@users.gad-mivnim.app') === -1 ? '' : feT('fe_email', 'כתובת דוא"ל לא תקינה');
    },
    required: function (v, label) { return String(v || '').trim() ? '' : (label ? feT('fe_fill', 'יש למלא {x}', { x: label }) : feT('fe_required', 'שדה חובה')); }
  };

  window.GMFormErrors = { set: set, clear: clear, mark: mark, summary: summary, jump: jump, watch: watch, run: run, attach: attach, V: V };
})();
