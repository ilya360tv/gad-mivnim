/* ==========================================================================
   עמודי עמודת הניווט השמאלית (info / podcast / gallery / careers / tenders / app) — נגן הפרסומות מימין (מראה של services.html)
   דסקטופ (≥1280px): שני חצאים סביב מרכז העמוד.
   ימין — נגן הפרסומות (.sd-ads[data-ads-slot], אותו נגן inline של js/promo-window.js): הקצה העליון = ראש הגלולה "מידע לאזרח ולבונה",
          התחתון = תחתית "שירות לקוחות"; קצה שמאלי = מרכז העמוד + 16, קצה ימני = הקצה הפנימי של גלולות הימין − 24. הנגן קבוע (fixed) ולא זז.
   שמאל — תוכן העמוד כמו שהוא, ברוחב החצי השמאלי (padding של .container); אם הוא גבוה — נגלל בתוך קופסת הגלילה (js/page-scroll.js).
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
  var SIDE = 24, MID = 16;

  function reset() {
    slot.classList.remove('sd-fixed');
    ['left', 'top', 'width', 'height'].forEach(function (p) { slot.style.removeProperty(p); });
    container.classList.remove('sd-on');
    ['max-width', 'width', 'margin-left', 'margin-right', 'padding-left', 'padding-right'].forEach(function (p) { container.style.removeProperty(p); });
    if (eyebrow) { eyebrow.style.removeProperty('translate'); }
  }
  function layout() {
    reset();
    if (!wide.matches || slot.hidden) { return refit(); }
    var a = document.querySelector('nav a[href="info.html"]'), b = document.querySelector('nav a[href="contact.html"]'), h = document.querySelector('nav a[href="index.html"]');
    if (!a || !b || !h || !eyebrow) { return; }
    var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), rh = h.getBoundingClientRect(), re = eyebrow.getBoundingClientRect();
    if (!ra.height || !rb.height || !re.width || ra.left > window.innerWidth / 2 || rh.left < window.innerWidth / 2) { return; }
    var C = (re.left + re.right) / 2, L = Math.max(ra.right, rb.right), Rg = rh.left;
    var top = Math.min(ra.top, rb.top), H = Math.max(ra.bottom, rb.bottom) - top;
    // ימין: הנגן
    slot.classList.add('sd-fixed');
    slot.style.setProperty('left', (C + MID) + 'px');
    slot.style.setProperty('width', (Rg - SIDE - (C + MID)) + 'px');
    slot.style.setProperty('top', top + 'px');
    slot.style.setProperty('height', H + 'px');
    // שמאל: התוכן — החצי השמאלי בין גלולות השמאל למרכז
    container.classList.add('sd-on');
    container.style.setProperty('max-width', 'none', 'important'); container.style.setProperty('width', 'auto', 'important');
    container.style.setProperty('margin-left', '0', 'important'); container.style.setProperty('margin-right', '0', 'important');
    var cr = container.getBoundingClientRect();
    container.style.setProperty('padding-left', (L + SIDE - cr.left) + 'px', 'important');
    container.style.setProperty('padding-right', (cr.right - (C - MID)) + 'px', 'important');
    var er = eyebrow.getBoundingClientRect();                  // הגלולה נשארת במרכז העמוד
    eyebrow.style.setProperty('translate', (C - (er.left + er.right) / 2) + 'px 0');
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
