/* ==========================================================================
   GAD MIVNIM — soft-nav.js: ניווט "רך" בין עמודי הפריסה המשותפת (בלי טעינת עמוד מחדש).
   נטען סינכרונית ב-<head> של כל עמוד ציבורי (tools/build-pages.js), לפני סקריפטי העמוד.

   מה נשאר קבוע בין עמודים: ההדר והעמודות, נגן הפרסומות השמאלי (אלמנט אחד שעובר ל-body ולא נוצר מחדש — הווידאו לא נעצר),
   נגן המוזיקה, כפתור/תפריט הנגישות, ה-lightbox. מה מוחלף: תוכן #main (הצד הימני + כותרת העמוד), <title>/meta, הפוטר.

   איך מנקים את העמוד הקודם בלי לשכתב כל סקריפט: לפני סקריפטי העמוד אנחנו עוטפים addEventListener / setTimeout / setInterval /
   requestAnimationFrame / Observers / הוספת צמתים ל-body ו-head / classList של html ו-body. כל רישום שנעשה ע"י קוד של העמוד
   (לפי קובץ ה-.js ב-stack) נרשם; בניווט — destroy אחד: מסירים הכל, ואז מריצים מחדש את סקריפטי העמוד של היעד (init). קבצים קבועים
   (ads-media, promo-window, a11y, bg-music, soft-nav) לא נרשמים ולא נמחקים.
   רק במסך רחב (≥1280px, שם הנגן הוא עמודה קבועה). אחרת, בכל שגיאה, בקישור עם מקש/טאב חדש — טעינה רגילה של העמוד.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__gmSoft) { return; }
  var SOFT = ['services', 'planning', 'construction', 'real-estate', 'special', 'projects', 'in-progress', 'partners', 'teams', 'info', 'podcast', 'gallery', 'careers', 'tenders', 'app', 'contact'];
  var PERSIST = /\/(ads-media|promo-window|a11y|bg-music|soft-nav)(\.min)?\.js/;
  var WIDE = '(min-width: 1280px)';
  function pageOf(u) { try { var x = new URL(u, location.href); if (x.origin !== location.origin) { return ''; } var m = /\/([a-z-]+)\.html$/.exec(x.pathname); return m && SOFT.indexOf(m[1]) >= 0 ? m[1] : ''; } catch (e) { return ''; } }
  if (!pageOf(location.href) || !window.history || !window.fetch || !window.DOMParser || !window.Promise) { return; }
  window.__gmSoft = { active: false };

  /* ---------------- רישום (instrumentation) ---------------- */
  var rec = { listeners: [], timers: [], observers: [], nodes: [], cls: [], props: [] };
  var gen = 0, reinit = false, pendingDCL = [], pendingLoad = [];
  var ael = EventTarget.prototype.addEventListener, rel = EventTarget.prototype.removeEventListener;
  var st = window.setTimeout, si = window.setInterval, ct = window.clearTimeout, ci = window.clearInterval, raf = window.requestAnimationFrame;

  function fromPage() {
    var lines = (new Error().stack || '').split('\n');
    for (var i = 1; i < lines.length; i++) {
      var m = /(https?:\/\/[^\s)]+?\.js)\b/.exec(lines[i]);
      if (!m) { continue; }
      if (/soft-nav(\.min)?\.js/.test(m[1])) { continue; }
      return !PERSIST.test(m[1]);
    }
    return false;
  }
  function inMain(t) { var m = document.getElementById('main'); return !!(m && t && t.nodeType === 1 && m.contains(t) && !(t.closest && t.closest('.gm-ads-persist'))); }

  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    if (fn && !inMain(this) && fromPage()) {
      if (reinit && this === document && type === 'DOMContentLoaded') { pendingDCL.push(fn); return; }
      if (reinit && this === window && type === 'load') { pendingLoad.push(fn); return; }
      rec.listeners.push([this, type, fn, opts]);
    }
    return ael.call(this, type, fn, opts);
  };
  window.setTimeout = function (fn, ms) {
    if (typeof fn === 'function' && fromPage()) {
      var g = gen, args = Array.prototype.slice.call(arguments, 2), id;
      id = st(function () { if (g === gen) { fn.apply(this, args); } }, ms);
      rec.timers.push(['t', id]); return id;
    }
    return st.apply(window, arguments);
  };
  window.setInterval = function (fn, ms) {
    if (typeof fn === 'function' && fromPage()) {
      var g = gen, args = Array.prototype.slice.call(arguments, 2), id;
      id = si(function () { if (g === gen) { fn.apply(this, args); } }, ms);
      rec.timers.push(['i', id]); return id;
    }
    return si.apply(window, arguments);
  };
  window.requestAnimationFrame = function (fn) {
    if (typeof fn === 'function' && fromPage()) { var g = gen; return raf.call(window, function (t) { if (g === gen) { fn(t); } }); }
    return raf.call(window, fn);
  };
  ['MutationObserver', 'ResizeObserver', 'IntersectionObserver'].forEach(function (n) {
    var Orig = window[n]; if (!Orig) { return; }
    var W = function () { var o = new (Function.prototype.bind.apply(Orig, [null].concat(Array.prototype.slice.call(arguments))))(); if (fromPage()) { rec.observers.push(o); } return o; };
    W.prototype = Orig.prototype; window[n] = W;
  });
  function wrapAppend(name) {
    var o = Node.prototype[name];
    Node.prototype[name] = function () {
      if ((this === document.body || this === document.head) && fromPage()) {
        var self = this; Array.prototype.forEach.call(arguments, function (a) { if (a && a.nodeType === 1) { rec.nodes.push(a); } });
      }
      return o.apply(this, arguments);
    };
  }
  ['appendChild', 'insertBefore'].forEach(wrapAppend);
  (function () { var o = Element.prototype.append; Element.prototype.append = function () { if ((this === document.body || this === document.head) && fromPage()) { Array.prototype.forEach.call(arguments, function (a) { if (a && a.nodeType === 1) { rec.nodes.push(a); } }); } return o.apply(this, arguments); }; })();
  (function () {
    var oa = DOMTokenList.prototype.add, ot = DOMTokenList.prototype.toggle;
    function which(l) { return l === document.documentElement.classList ? document.documentElement : (document.body && l === document.body.classList ? document.body : null); }
    DOMTokenList.prototype.add = function () { var el = which(this); if (el && fromPage()) { Array.prototype.forEach.call(arguments, function (c) { if (!el.classList.contains(c)) { rec.cls.push([el, c]); } }); } return oa.apply(this, arguments); };
    DOMTokenList.prototype.toggle = function (c, force) { var el = which(this), had = this.contains(c), r = ot.apply(this, arguments); if (el && r && !had && fromPage()) { rec.cls.push([el, c]); } return r; };
    var op = CSSStyleDeclaration.prototype.setProperty;
    CSSStyleDeclaration.prototype.setProperty = function (p) { if ((this === document.documentElement.style || (document.body && this === document.body.style)) && fromPage()) { rec.props.push([this, p]); } return op.apply(this, arguments); };
  })();

  function teardown() {
    gen++;
    rec.listeners.forEach(function (l) { try { rel.call(l[0], l[1], l[2], l[3]); } catch (e) { /* ignore */ } });
    rec.timers.forEach(function (t) { try { if (t[0] === 't') { ct(t[1]); } else { ci(t[1]); } } catch (e) { /* ignore */ } });
    rec.observers.forEach(function (o) { try { o.disconnect(); } catch (e) { /* ignore */ } });
    rec.nodes.forEach(function (n) { try { if (n.parentNode) { n.parentNode.removeChild(n); } } catch (e) { /* ignore */ } });
    rec.cls.forEach(function (c) { try { if (c[1] !== 'gm-ready') { c[0].classList.remove(c[1]); } } catch (e) { /* ignore */ } });
    rec.props.forEach(function (p) { try { p[0].removeProperty(p[1]); } catch (e) { /* ignore */ } });
    Object.keys(window).forEach(function (k) {   // נתוני עמוד שדלפו מהעמוד הקודם (למשל GM_CMS_PARTNERS הסתיר את כרטיסי הגלריה)
      if (/^(GM_CMS_|PROJECT_|GALLERY_ITEMS$|GM_GALLERY$|GAD_PAGE_TITLE$|[A-Z][A-Z_]*_DATA$)/.test(k)) { try { delete window[k]; } catch (e) { /* ignore */ } }
    });
    rec.listeners = []; rec.timers = []; rec.observers = []; rec.nodes = []; rec.cls = []; rec.props = [];
  }

  /* ---------------- אזור חי ו-CSS ---------------- */
  var live, cache = {}, busy = 0, persistEl = null;
  function ensureLive() {
    if (live) { return; }
    live = document.createElement('div'); live.id = 'gmLive'; live.setAttribute('aria-live', 'polite'); live.setAttribute('role', 'status');
    live.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0';
    document.body.appendChild(live);
  }
  var css = document.createElement('style');
  css.textContent = 'html body > .gm-ads-persist{position:fixed!important;z-index:3;left:var(--gm-ads-left)!important;top:var(--gm-ads-top)!important;width:var(--gm-ads-w)!important;height:var(--gm-ads-h)!important;margin:0!important;aspect-ratio:auto!important}' +
    'html.gm-leaving #main{opacity:0;transition:opacity .1s ease}html.gm-leaving #main .gm-ads-persist{opacity:1}.gm-focus-title:focus{outline:none}';
  document.head.appendChild(css);

  /* ---------------- הבאת עמוד ---------------- */
  function fetchPage(url) {
    var key = new URL(url, location.href).href.split('#')[0];
    if (cache[key]) { return cache[key]; }
    var p = fetch(key, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) { throw new Error('http ' + r.status); } return r.text(); });
    cache[key] = p; p.catch(function () { delete cache[key]; }); st(function () { delete cache[key]; }, 30000);
    return p;
  }
  function loadScript(src) {
    return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.async = false; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('script ' + src)); }; document.body.appendChild(s); s._gmSoft = true; rec.nodes.push(s); });
  }

  /* ---------------- ניווט ---------------- */
  function persistSlot() {
    if (persistEl) { return; }
    var slot = document.querySelector('#main .svc-ads, #main .pj-ads, #main .sd-ads, #main .contact-ads');
    if (slot && slot.querySelector('.gmpr-card')) { slot.classList.add('gm-ads-persist'); document.body.appendChild(slot); persistEl = slot; }
  }
  function fixPlaceholders() {
    if (!persistEl) { return; }
    document.querySelectorAll('#main .svc-ads, #main .pj-ads, #main .sd-ads, #main .contact-ads').forEach(function (p) { p.hidden = false; p.classList.add('has-ads'); });
  }
  function sync(doc) {
    var h = document.documentElement, nh = doc.documentElement;     // data-* של <html> (למשל data-title-key שממנו i18n בונה את הכותרת)
    Array.prototype.slice.call(h.attributes).forEach(function (at) { if (/^data-/.test(at.name) && !nh.hasAttribute(at.name)) { h.removeAttribute(at.name); } });
    Array.prototype.slice.call(nh.attributes).forEach(function (at) { if (/^data-/.test(at.name)) { h.setAttribute(at.name, at.value); } });
    document.title = doc.title;
    ['meta[name="description"]', 'link[rel="canonical"]', 'meta[property^="og:"]', 'meta[name^="twitter:"]'].forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (e) { e.remove(); });
      doc.head.querySelectorAll(sel).forEach(function (e) { document.head.appendChild(e.cloneNode(true)); });
    });
    doc.head.querySelectorAll('link[rel="stylesheet"]').forEach(function (l) {
      var base = (l.getAttribute('href') || '').split('?')[0];
      var have = Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (x) { return (x.getAttribute('href') || '').split('?')[0] === base; });
      if (!have) { document.head.appendChild(l.cloneNode(true)); }
    });
    document.body.className = doc.body.className; ['data-page'].forEach(function (a) { if (doc.body.hasAttribute(a)) { document.body.setAttribute(a, doc.body.getAttribute(a)); } });
    var cur = pageOf(location.href);
    document.querySelectorAll('#mainNav a').forEach(function (a) {
      var is = pageOf(a.getAttribute('href')) === cur || (a.getAttribute('href') || '').replace(/^.*\//, '') === location.pathname.replace(/^.*\//, '');
      a.classList.toggle('is-current', is); if (is) { a.setAttribute('aria-current', 'page'); } else { a.removeAttribute('aria-current'); }
    });
    var f = document.querySelector('footer.site-footer'), nf = doc.querySelector('footer.site-footer');
    if (f) { f.remove(); }
    if (nf) { document.getElementById('main').insertAdjacentElement('afterend', document.importNode(nf, true)); }
  }
  function go(url, push) {
    var token = ++busy, target = new URL(url, location.href);
    var root = document.documentElement;
    return fetchPage(target.href).then(function (html) {
      if (token !== busy) { throw new Error('superseded'); }
      var doc = new DOMParser().parseFromString(html, 'text/html');
      if (!doc.getElementById('main') || !doc.querySelector('#main > section') || !pageOf(target.href)) { throw new Error('layout'); }
      root.classList.add('gm-leaving');
      persistSlot();
      return new Promise(function (r) { st(r, 110); }).then(function () {
        if (token !== busy) { throw new Error('superseded'); }
        teardown();
        root.classList.remove('gm-ready', 'gm-leaving');
        if (push) { history.pushState({ gm: 1 }, '', target.href); }
        var main = document.getElementById('main'), nm = doc.getElementById('main');
        while (main.firstChild) { main.removeChild(main.firstChild); }
        Array.prototype.slice.call(document.importNode(nm, true).childNodes).forEach(function (n) { main.appendChild(n); });
        sync(doc); fixPlaceholders();
        var scripts = Array.prototype.filter.call(doc.querySelectorAll('script[src]'), function (s) { return !PERSIST.test(s.getAttribute('src')) && !s.hasAttribute('defer'); });
        reinit = true; pendingDCL = []; pendingLoad = [];
        return scripts.reduce(function (p, s) { return p.then(function () { return loadScript(new URL(s.getAttribute('src'), target.href).href); }); }, Promise.resolve());
      }).then(function () {
        var ev = new Event('DOMContentLoaded'), lv = new Event('load');
        pendingDCL.forEach(function (f) { try { f.call(document, ev); } catch (e) { if (window.console) { console.error(e); } } });
        reinit = false;
        var L = pendingLoad, g0 = gen;                      // כמו בטעינה רגילה: 'load' נורה אחרי שהפריסה הראשונה כבר התיישבה
        var fireLoad = function () { if (g0 === gen) { L.forEach(function (f) { try { f.call(window, lv); } catch (e) { if (window.console) { console.error(e); } } }); } };
        pendingDCL = []; pendingLoad = [];
        var relayout = function () { window.dispatchEvent(new Event('resize')); };
        relayout(); st(relayout, 250); st(relayout, 900);
        var g1 = gen, quiet = function (n) {              // אחרי שכל אנימציות הכניסה/המעבר הסתיימו — פריסה אחרונה על מצב סטטי (כמו בטעינה רגילה אחרי שהכול התיישב)
          if (g1 !== gen) { return; }
          var run = document.getAnimations ? document.getAnimations().filter(function (a) { return a.playState === 'running' && a.effect && a.effect.getTiming().iterations !== Infinity && !(a.effect.target && a.effect.target.closest && a.effect.target.closest('.gm-ads-persist, .gmpr-card')); }).length : 0;
          if (run && n < 40) { st(function () { quiet(n + 1); }, 100); } else { relayout(); st(relayout, 120); }
        };
        st(function () { quiet(0); }, 300);   // פריסות JS של העמוד מחשבות מחדש אחרי שהכול במקומו
        var done = function () { fireLoad(); relayout(); window.scrollTo(0, 0); announce(); };
        if (window.GMGate && window.GMGate.restart) { window.GMGate.restart().then(done); } else { root.classList.add('gm-ready'); done(); }
      });
    });
  }
  function announce() {
    ensureLive();
    var t = document.querySelector('#main .page-eyebrow') || document.querySelector('#main h1');
    live.textContent = document.title;
    if (t) { t.setAttribute('tabindex', '-1'); t.classList.add('gm-focus-title'); try { t.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  function hard(url) { window.__gmSoft.active = false; location.assign(url); }
  function nav(url, push) {
    if (!window.matchMedia(WIDE).matches) { return false; }
    go(url, push).catch(function (e) { if (e && e.message === 'superseded') { return; } if (window.console) { console.warn('soft-nav → full load', e && e.message); } hard(url); });
    return true;
  }

  /* ---------------- האזנות ---------------- */
  ael.call(document, 'click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) { return; }
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || !pageOf(u.href) || (u.pathname === location.pathname && u.hash)) { return; }
    if (u.pathname === location.pathname && !u.hash) { e.preventDefault(); return; }
    if (nav(u.href, true)) { e.preventDefault(); }
  }, false);
  ael.call(window, 'popstate', function () {
    if (pageOf(location.href) && window.matchMedia(WIDE).matches) { nav(location.href, false); } else { location.reload(); }
  });
  function prefetch(e) { var a = e.target.closest && e.target.closest('a[href]'); if (a && pageOf(a.href) && a.href !== location.href && window.matchMedia(WIDE).matches) { fetchPage(a.href).catch(function () {}); } }
  ael.call(document, 'pointerover', prefetch, { passive: true }); ael.call(document, 'touchstart', prefetch, { passive: true });
  ael.call(window, 'resize', function () { if (persistEl && !window.matchMedia(WIDE).matches) { location.reload(); } });
  try { history.replaceState({ gm: 1 }, '', location.href); } catch (e) { /* ignore */ }
  window.__gmSoft.active = true;
})();
