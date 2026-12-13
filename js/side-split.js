/* ==========================================================================
   עמודי עמודת הניווט השמאלית (info / podcast / gallery / careers / tenders / app) — נגן הפרסומות מימין (כמו projects.html / services.html)
   דסקטופ (≥1280px): שני חצאים סביב מרכז העמוד.
   שמאל — נגן הפרסומות (.sd-ads[data-ads-slot], אותו נגן inline של js/promo-window.js): הקצה העליון = ראש הגלולה "מידע לאזרח ולבונה",
          התחתון = תחתית "שירות לקוחות"; קצה שמאלי = הקצה הפנימי של גלולות השמאל + 24, קצה ימני = מרכז העמוד − 16. הנגן קבוע (fixed) ולא זז.
   ימין — תוכן העמוד כמו שהוא, ברוחב החצי הימני (padding של .container); אם הוא גבוה — נגלל בתוך קופסת הגלילה (js/page-scroll.js).
   מדידה אחרי טעינת הגופנים ובכל שינוי גודל. עד 1279px: הנגן ברוחב מלא מתחת לכותרת, אחריו התוכן (פריסה רגילה).
   ========================================================================== */
(function () {
  'use strict';
  var slot = document.querySelector('.sd-ads');
  var section = document.querySelector('#main > section');
  var container = section && section.querySelector(':scope > .container');
  if (!slot || !container) { return; }
  var eyebrow = container.querySelector(':scope > .page-eyebrow');
  var wide = window.matchMedia('(min-width: 1280px)');
  /* מיקום הגלולה לפי הפריסה (offset*), לא לפי getBoundingClientRect: אנימציית הכניסה של הגלולות (translate/scale) לא משנה את החישוב — הנגן נולד במקומו הסופי */
  function lrect(el) {
    var l = 0, t = 0, n = el, top = el;
    while (n) { l += n.offsetLeft; t += n.offsetTop; top = n; n = n.offsetParent; }
    if (getComputedStyle(top).position !== 'fixed') { l -= window.pageXOffset; t -= window.pageYOffset; }
    var w = el.offsetWidth, h = el.offsetHeight;
    return { left: l, top: t, width: w, height: h, right: l + w, bottom: t + h };
  }
  var SIDE = 24, MID = 16;

  function reset() {
    slot.classList.remove('sd-fixed');
    ['left', 'top', 'width', 'height'].forEach(function (p) { slot.style.removeProperty(p); });
    container.classList.remove('sd-on'); document.documentElement.classList.remove('sd-split');
    var t0 = container.querySelector('.info-title'); if (t0) { t0.style.removeProperty('font-size'); }
    ['max-width', 'width', 'margin-left', 'margin-right', 'padding-left', 'padding-right'].forEach(function (p) { container.style.removeProperty(p); });
    if (eyebrow) { eyebrow.style.removeProperty('translate'); }
    var tn = document.querySelector('.tn-layout'); if (tn) { tn.style.removeProperty('margin-top'); }
  }
  function layout() {
    reset();
    if (!wide.matches || slot.hidden) {
      var tn2 = document.querySelector('.tn-layout');          // טאבלט: ההסבר/הכניסה מתחת לנגן (במקום להימשך אל שורת הגלולה)
      if (tn2 && !slot.hidden && window.innerWidth >= 1024) { tn2.style.setProperty('margin-top', '24px', 'important'); }
      return refit();
    }
    var a = document.querySelector('nav a[href="info.html"]'), b = document.querySelector('nav a[href="contact.html"]'), h = document.querySelector('nav a[href="index.html"]');
    if (!a || !b || !h || !eyebrow) { return; }
    var ra = lrect(a), rb = lrect(b), rh = lrect(h), re = eyebrow.getBoundingClientRect();
    if (!ra.height || !rb.height || !re.width || ra.left > window.innerWidth / 2 || rh.left < window.innerWidth / 2) { return; }
    var C = (re.left + re.right) / 2, L = Math.max(ra.right, rb.right), Rg = rh.left;
    var top = Math.min(ra.top, rb.top), H = Math.max(ra.bottom, rb.bottom) - top;
    // שמאל: הנגן (בין גלולות השמאל למרכז)
    slot.classList.add('sd-fixed');
    slot.style.setProperty('left', (L + SIDE) + 'px');
    slot.style.setProperty('width', (C - MID - (L + SIDE)) + 'px');
    slot.style.setProperty('top', top + 'px');
    slot.style.setProperty('height', H + 'px');
    // ימין: התוכן — החצי הימני בין המרכז לגלולות הימין
    container.classList.add('sd-on');
    container.style.setProperty('max-width', 'none', 'important'); container.style.setProperty('width', 'auto', 'important');
    container.style.setProperty('margin-left', '0', 'important'); container.style.setProperty('margin-right', '0', 'important');
    var cr = container.getBoundingClientRect();
    container.style.setProperty('padding-left', (C + MID - cr.left) + 'px', 'important');
    container.style.setProperty('padding-right', (cr.right - (Rg - SIDE)) + 'px', 'important');
    var er = eyebrow.getBoundingClientRect();                  // הגלולה נשארת במרכז העמוד
    eyebrow.style.setProperty('translate', (C - (er.left + er.right) / 2) + 'px 0');
    document.documentElement.classList.add('sd-split');
    var t = container.querySelector('.info-title');            // כותרת בשורה אחת — מקטינים רק את הגופן עד שהיא נכנסת במלואה
    if (t) {
      var fs = parseFloat(getComputedStyle(t).fontSize);
      var src = t.querySelector('.info-mq__src') || t;          // scrollWidth לא סופר גלישה שמאלה ב-RTL — מודדים את רוחב הטקסט עצמו
      while (src.getBoundingClientRect().width > t.clientWidth - 2 && fs > 10) { fs -= 0.5; t.style.setProperty('font-size', fs + 'px', 'important'); }
    }
    refit();
  }
  function refit() { if (window.gmPageScroll && window.gmPageScroll.size) { window.gmPageScroll.size(); } }

  var raf = 0;
  function queue() { if (!raf) { raf = requestAnimationFrame(function () { raf = 0; layout(); }); } }
  window.addEventListener('resize', queue);
  window.addEventListener('load', function () { queue(); watch(performance.now() + 4000); });
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(queue); }
  document.addEventListener('gm:lang', queue);
  if (window.MutationObserver) {
    new MutationObserver(queue).observe(slot, { attributes: true, attributeFilter: ['hidden'] });
    new MutationObserver(queue).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] });
  }
  // בשניות הראשונות הגלולות עוד זזות (אנימציית הכניסה) — עוקבים אחרי המיקום ומחשבים מחדש כשהוא משתנה
  var last = '';
  function watch(until) {
    var a = document.querySelector('nav a[href="info.html"]'), b = document.querySelector('nav a[href="contact.html"]'), h = document.querySelector('nav a[href="index.html"]');
    var key = [a, b, h].map(function (e) { var r = e ? e.getBoundingClientRect() : null; return r ? Math.round(r.top * 10) + ':' + Math.round(r.left * 10) + ':' + Math.round(r.bottom * 10) : 0; }).join('|');
    if (key !== last) { last = key; queue(); }
    if (performance.now() < until) { requestAnimationFrame(function () { watch(until); }); }
  }
  watch(performance.now() + 6000);
  queue();
})();
