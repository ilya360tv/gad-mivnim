/* ==========================================================================
   GAD MIVNIM — "שירות לקוחות" במחשב רחב (js/contact-layout.js)
   מ-1280px ומעלה: שתי קופסאות זו לצד זו בין עמודות גלולות הניווט — הנגן משמאל, טופס הפנייה מימין,
   באותו רוחב, 24px ביניהן. שתיהן באותו גובה: הקצה העליון = ראש הגלולה "מידע לאזרח ולבונה",
   הקצה התחתון = תחתית הגלולה "שירות לקוחות". המיקום נמדד מהגלולות עצמן (getBoundingClientRect) — לא מספרים קבועים —
   ומחושב מחדש בשינוי גודל, בטעינת הגופנים ובסוף אנימציות הכניסה.
   העמוד לא נגלל: הקופסאות קבועות (position: fixed), והטופס נגלל בתוך הקופסה שלו (גם הודעות שגיאה ומיקוד).
   הנגן לא זז לעולם. הטלפון, המפה והפוטר עוברים לסוף קופסת הטופס, כדי שיישארו נגישים.
   הכותרת הגדולה (h2) עולה לרווח שבין גלולת הכותרת לראש הקופסאות.
   מתחת ל-1280: אין שינוי — נגן ברוחב מלא, טופס מתחתיו, גלילת עמוד רגילה (css/contact-services.css).
   ========================================================================== */
(function () {
  'use strict';
  var root = document.documentElement;
  var grid = document.querySelector('#contact .contact-grid');
  var ads = grid && grid.querySelector('.contact-ads');
  var card = grid && grid.querySelector('.contact-card');
  var info = grid && grid.querySelector('.contact-info');
  var title = document.querySelector('#contact .contact-title');
  var eyebrow = document.querySelector('#contact .page-eyebrow');
  var footer = document.querySelector('body > .site-footer');
  if (!grid || !ads || !card) { return; }

  var MQ = window.matchMedia('(min-width: 1280px)');
  var GAP = 24;          // בין הקופסאות, ובין הקופסאות לעמודות הגלולות
  var footerHome = footer && { parent: footer.parentNode, next: footer.nextSibling };
  var on = false;

  function pill(href) { return document.querySelector('#mainNav a[href="' + href + '"]'); }

  function enter() {
    if (on) { return; }
    on = true;
    root.classList.add('ct-split');
    if (info) { card.appendChild(info); }
    if (footer) { card.appendChild(footer); }
  }
  function leave() {
    if (!on) { return; }
    on = false;
    root.classList.remove('ct-split');
    ['top', 'left', 'width', 'height', '--ct-w'].forEach(function (p) { grid.style.removeProperty(p); });
    if (title) { title.style.removeProperty('top'); }
    if (info) { grid.appendChild(info); }
    if (footer && footerHome) { footerHome.parent.insertBefore(footer, footerHome.next); }
  }

  /* מיקום הגלולה לפי הפריסה (offset*), לא לפי getBoundingClientRect: אנימציית הכניסה של הגלולות (translate/scale) לא משנה את החישוב — הנגן נולד במקומו הסופי */
  function lrect(el) {
    var l = 0, t = 0, n = el, top = el;
    while (n) { l += n.offsetLeft; t += n.offsetTop; top = n; n = n.offsetParent; }
    if (getComputedStyle(top).position !== 'fixed') { l -= window.pageXOffset; t -= window.pageYOffset; }
    var w = el.offsetWidth, h = el.offsetHeight;
    return { left: l, top: t, width: w, height: h, right: l + w, bottom: t + h };
  }
  function place() {
    var a = pill('info.html');
    var b = pill('contact.html');
    if (!MQ.matches || !a || !b || !a.offsetWidth || !b.offsetWidth) { leave(); return; }
    enter();
    var ra = lrect(a);
    var rb = lrect(b);
    // עמודות הגלולות: הקצה הפנימי של כל עמודה
    var mid = window.innerWidth / 2, inL = 0, inR = window.innerWidth;
    Array.prototype.forEach.call(document.querySelectorAll('#mainNav a'), function (p) {
      var r = lrect(p);
      if (!r.width) { return; }
      if (r.right <= mid) { inL = Math.max(inL, r.right); } else if (r.left >= mid) { inR = Math.min(inR, r.left); }
    });
    var top = ra.top, height = rb.bottom - ra.top;
    var width = inR - inL - 2 * GAP;
    grid.style.setProperty('top', top + 'px');
    grid.style.setProperty('left', (inL + GAP) + 'px');
    grid.style.setProperty('width', width + 'px');
    grid.style.setProperty('height', height + 'px');
    grid.style.setProperty('--ct-w', ((width - GAP) / 2) + 'px');

    // הכותרת הגדולה: באמצע הרווח שבין מסגרת גלולת הכותרת לראש הקופסאות
    if (title) {
      title.style.removeProperty('top');
      var t = title.getBoundingClientRect();
      var from = 0;
      if (eyebrow) {
        var probe = document.createElement('span');
        probe.style.cssText = 'position:absolute;visibility:hidden;height:var(--pe-frame-y,0px);width:0';
        eyebrow.appendChild(probe);
        from = eyebrow.getBoundingClientRect().bottom + probe.offsetHeight;
        eyebrow.removeChild(probe);
      }
      var want = (from + top) / 2 - t.height / 2;
      title.style.setProperty('top', Math.round(want - t.top) + 'px');
    }
    if (window.scrollY) { window.scrollTo(0, 0); }
  }

  var tm;
  function refit() { clearTimeout(tm); tm = setTimeout(place, 40); }
  place();
  window.addEventListener('resize', refit);
  window.addEventListener('load', function () { place(); setTimeout(place, 700); setTimeout(place, 1800); setTimeout(place, 3500); });
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(place); }
  document.addEventListener('animationend', refit, true);
  document.addEventListener('transitionend', function (e) { if (e.target.closest && e.target.closest('#mainNav, .page-eyebrow, .contact-title')) { refit(); } }, true);
  if ('MutationObserver' in window) {     // שפה אחרת — הגלולות והכותרת משנות גודל
    new MutationObserver(refit).observe(root, { attributes: true, attributeFilter: ['lang', 'dir'] });
  }
  // העמוד לא נגלל במצב הזה (גם לא מגלילה תוכנתית)
  window.addEventListener('scroll', function () { if (on && window.scrollY) { window.scrollTo(0, 0); } }, { passive: true });
  window.gmContactLayout = { place: place };
})();
