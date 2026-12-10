/* ==========================================================================
   gallery.html — מקור הנתונים לגלגל הגלריה (js/projects-wheel.js, מצב data-pt + data-gal).
   קטגוריה = הפרויקט שהתמונות שייכות אליו. התמונות: טבלת gallery_items (js/cms-data.js) כשנערכה, אחרת js/projects-data.js —
   אותם כללים כמו קודם: בלי כפולות ובלי תמונות קטנות מ-500px. בונה כרטיסים מוסתרים (שם + תמונה) ב-.gal-src.
   ========================================================================== */
(function () {
  'use strict';
  var src = document.querySelector('#gallery .gal-src');
  var P = window.PROJECTS_DATA;
  if (!src || !P) { return; }
  var MIN = 500, seen = {}, groups = {}, order = [];
  var add = function (slug, im, alt) {
    var url = typeof im === 'string' ? im : im.src;
    if (!url || seen[url]) { return; }
    if (im.width && im.height && Math.min(im.width, im.height) < MIN) { return; }
    seen[url] = true;
    if (!groups[slug]) { groups[slug] = []; order.push(slug); }
    groups[slug].push({ src: url, alt: alt });
  };
  if (window.GALLERY_ITEMS && window.GALLERY_ITEMS.length) {
    window.GALLERY_ITEMS.forEach(function (g) { add(g.slug || '_', g, g.alt); });
  } else {
    Object.keys(P).forEach(function (slug) {
      (P[slug].images || []).forEach(function (im, i) { add(slug, im, im.alt || (P[slug].name + ' - תמונה ' + (i + 1))); });
    });
  }
  var lang = function () { return document.documentElement.getAttribute('lang') || 'he'; };
  var nameOf = function (slug) {
    var c = P[slug] || {}, tr = c.i18n && c.i18n[lang()];
    var t = window.GAD_T && window.GAD_T.gal_title;
    return (tr && tr.name) || c.name || (t && t[lang()]) || 'גלריה / השראות';
  };
  var altOf = function (p, name) { return window.gmPhotoCaption ? window.gmPhotoCaption(p.alt, name) : (p.alt || name); };

  order.forEach(function (slug) {
    var card = document.createElement('div'), img = document.createElement('img'), t = document.createElement('strong');
    card.className = 'pt-item';
    card.setAttribute('data-slug', slug);
    img.setAttribute('src', groups[slug][0].src); img.alt = ''; img.loading = 'lazy';
    t.textContent = nameOf(slug);
    card.appendChild(img); card.appendChild(t);
    src.appendChild(card);
  });

  window.GM_GALLERY = {
    images: function (slug) {
      var name = nameOf(slug);
      return (groups[slug] || []).map(function (p) { return { src: p.src, alt: altOf(p, name), caption: name }; });
    }
  };

  if (window.MutationObserver) {                                 // החלפת שפה — שמות הקטגוריות
    new MutationObserver(function () {
      Array.prototype.forEach.call(src.children, function (c) { c.querySelector('strong').textContent = nameOf(c.getAttribute('data-slug')); });
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
})();
