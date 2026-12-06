/* ==========================================================================
   projects.html — שני חצאים שווים (כמו services.html) + גלגל קטגוריות מסתובב.
   שמאל: נגן הפרסומות (למעלה/למטה = גלולות "מידע לאזרח ולבונה" / "שירות לקוחות", לא חוצה את מרכז העמוד).
   ימין: כותרת, גלולות המגזר, וגלגל של קטגוריות הפרויקטים סביב הלוגו. העיגולים והתוויות נשארים זקופים (סיבוב נגדי).
   לחיצה על קטגוריה פותחת חלון זכוכית עם הפרויקטים שלה (מסונן לפי המגזר) → project.html?client=<slug>.
   הנתונים: window.PROJECTS_DATA (שדה category) + window.PROJECT_CATEGORIES — js/projects-data.js.
   ========================================================================== */
(function () {
  'use strict';
  var stage = document.querySelector('.pj-stage');
  var right = stage && stage.querySelector('.pj-right');
  var wheel = stage && stage.querySelector('.pj-wheel');
  var box = stage && stage.querySelector('.pj-wheel-box');
  var ads = stage && stage.querySelector('.pj-ads');
  var panel = stage && stage.querySelector('.pj-panel');
  var tabsEl = stage && stage.querySelector('.sector-tabs');
  var DATA = window.PROJECTS_DATA || {}, CATS = window.PROJECT_CATEGORIES || [], CAT_OF = window.PROJECT_CATEGORY_OF || {};
  if (!stage || !right || !wheel || !box || !CATS.length) { return; }

  var N = CATS.length;
  var wide = window.matchMedia('(min-width: 1024px)');
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var SIDE = 24, MID = 16;
  var sector = 'all', openCat = null, lastFocus = null, hovering = false, visible = true, hoverBlock = false, lastMouse = null, skipFocus = false;

  var lang = function () { return document.documentElement.getAttribute('lang') || 'he'; };
  var catName = function (c) { return c[lang()] || c.he; };
  function projName(slug) {
    var d = DATA[slug] || {}, tr = lang() !== 'he' && d.i18n && d.i18n[lang()];
    return (tr && tr.name) || d.name || slug;
  }
  function slugsOf(id, sec) {
    return Object.keys(DATA).filter(function (k) { return (DATA[k].category || CAT_OF[k]) === id && (sec === 'all' || DATA[k].sector === sec); });
  }
  function photoOf(slug) {                                   // תמונה אמיתית של הפרויקט; בלי תמונה — הלוגו של הלקוח
    var d = DATA[slug] || {}, im = d.images && d.images[0];
    if (im) { return { src: im.src || im, logo: false }; }
    return { src: 'images/clients/' + (d.logo || slug) + '.png', logo: true };
  }
  function catPhoto(id) {
    var all = slugsOf(id, 'all'), i;
    for (i = 0; i < all.length; i++) { if (!photoOf(all[i]).logo) { return photoOf(all[i]); } }
    return photoOf(all[0]);
  }
  var el = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (txt != null) { e.textContent = txt; } return e; };

  /* ---------- בניית הגלגל ---------- */
  var hub = el('span', 'pj-hub gm-circle');
  var hubImg = document.createElement('img');
  hubImg.src = 'images/gad_mivnim_logo.svg'; hubImg.alt = 'GAD MIVNIM'; hubImg.decoding = 'async';
  hub.appendChild(hubImg);
  var orbit = el('div', 'pj-orbit');
  var nodes = CATS.map(function (c, i) {
    var b = el('button', 'pj-node'); b.type = 'button'; b.setAttribute('data-cat', c.id);
    b.style.setProperty('--a', (360 / N * i) + 'deg');
    var inn = el('span', 'pj-in'), circ = el('span', 'gm-circle'), ph = catPhoto(c.id);
    if (ph.logo) { circ.classList.add('gm-logo'); }
    var img = document.createElement('img'); img.src = ph.src; img.alt = ''; img.decoding = 'async'; img.loading = 'lazy';
    circ.appendChild(img);
    inn.appendChild(circ); inn.appendChild(el('span', 'pj-name'));
    b.appendChild(inn); orbit.appendChild(b);
    return b;
  });
  wheel.appendChild(hub); wheel.appendChild(orbit);

  function labels() {
    nodes.forEach(function (b, i) {
      var c = CATS[i], nm = catName(c);
      b.querySelector('.pj-name').textContent = nm;
      b.setAttribute('aria-label', nm);
    });
  }
  function applySector() {
    nodes.forEach(function (b, i) {
      var n = slugsOf(CATS[i].id, sector).length, off = n === 0;
      b.classList.toggle('is-off', off);
      b.disabled = off;
      b.setAttribute('aria-disabled', off ? 'true' : 'false');
      b.title = off ? '' : catName(CATS[i]) + ' (' + n + ')';
    });
  }

  // המרחק המינימלי בין מרכזי שני צמתים סמוכים (עיגול + תווית מתחתיו) כך שבשום כיוון הם לא נוגעים — הגלגל מסתובב, אז הכיוון בין השכנים משתנה
  function chordNeeded(d, gap, lw, lh, pad) {
    var p = pad / 2, rects = [[-d / 2 - p, -d / 2 - p, d / 2 + p, d / 2 + p], [-lw / 2 - p, d / 2 + gap - p, lw / 2 + p, d / 2 + gap + lh + p]];
    var hit = function (x, y) {
      for (var i = 0; i < 2; i++) { for (var k = 0; k < 2; k++) {
        var a = rects[i], b = rects[k];
        if (a[0] < b[2] + x && b[0] + x < a[2] && a[1] < b[3] + y && b[1] + y < a[3]) { return true; }
      } }
      return false;
    };
    var need = 0, top = Math.hypot(Math.max(d, lw), d + gap + lh) + pad + 2;
    for (var deg = 0; deg < 360; deg += 2) {
      var cx = Math.cos(deg * Math.PI / 180), cy = Math.sin(deg * Math.PI / 180);
      for (var c = Math.ceil(top); c > need; c--) { if (hit(cx * c, cy * c)) { need = c; break; } }
    }
    return need + 1;
  }

  /* ---------- גודל הגלגל: הכי גדול שנכנס, בלי חפיפה בין עיגולים / תוויות / הלוגו בכל זווית ---------- */
  function fitWheel(availW, availH) {
    var side = Math.min(availW, isFinite(availH) ? availH : availW);
    var maxLabel = function (p) { return Math.max.apply(null, nodes.map(function (b) { return b.querySelector('.pj-name')[p]; })); };
    var g = { d: 0, R: 0, ww: 0, wh: 0, cy: 0, hub: 0 };
    for (var it = 0; it < 14; it++) {
      var d = side * 0.145, fs = Math.max(9.5, Math.min(15, side * 0.031)), gap = Math.max(3, side * 0.012);
      wheel.style.setProperty('--d', d + 'px');
      wheel.style.setProperty('--fs', fs + 'px');
      wheel.style.setProperty('--tg', gap + 'px');
      var lw = maxLabel('offsetWidth'), lh = maxLabel('offsetHeight');
      var bw = Math.max(d, lw), bh = d + gap + lh, pad = 8;
      var R = chordNeeded(d, gap, lw, lh, pad) / (2 * Math.sin(Math.PI / N));
      var below = d / 2 + gap + lh;
      var ww = 2 * R + bw, wh = 2 * R + d / 2 + below;
      g = { d: d, R: R, ww: ww, wh: wh, cy: R + d / 2, corner: Math.sqrt(bw * bw / 4 + below * below), bw: bw };
      var k = Math.min(availW / ww, isFinite(availH) ? availH / wh : 1);
      if (k >= 0.995 && k <= 1.03) { break; }
      side *= k >= 1 ? Math.min(k, 1.2) * 0.995 : k * 0.985;
    }
    var hubD = Math.max(g.d * 1.25, 2 * (g.R - g.corner - 10));
    wheel.style.setProperty('--R', g.R + 'px');
    wheel.style.setProperty('--ww', g.ww + 'px');
    wheel.style.setProperty('--wh', g.wh + 'px');
    wheel.style.setProperty('--cy', g.cy + 'px');
    wheel.style.setProperty('--hub', hubD + 'px');
  }

  /* ---------- פריסה: מובייל = אחד מתחת לשני; דסקטופ = שני חצאים סביב מרכז העמוד ---------- */
  function fitTitle(title, w) {
    title.style.removeProperty('font-size');
    var fs = parseFloat(getComputedStyle(title).fontSize);
    for (var i = 0; i < 80 && title.scrollWidth > w + 0.5 && fs > 9; i++) { fs -= 0.5; title.style.setProperty('font-size', fs + 'px', 'important'); }
  }
  function reset() {
    stage.classList.remove('pj-abs');
    [ads, right].forEach(function (e) { if (e) { ['left', 'top', 'width', 'height'].forEach(function (p) { e.style.removeProperty(p); }); } });
    box.style.removeProperty('height');
    var t = right.querySelector('.section-title');
    if (t) { t.style.removeProperty('font-size'); t.style.removeProperty('width'); }
  }
  function layout() {
    reset();
    var title = right.querySelector('.section-title');
    var gapY = 10;
    if (!wide.matches || !ads || ads.hidden) {
      fitWheel(Math.min(right.clientWidth || window.innerWidth - 32, 560), Infinity);
      box.style.setProperty('height', wheel.style.getPropertyValue('--wh'));
      return;
    }
    var a = document.querySelector('nav a[href="info.html"]');
    var b = document.querySelector('nav a[href="contact.html"]');
    var h = document.querySelector('nav a[href="index.html"]');
    var eb = document.querySelector('#projects .page-eyebrow');
    if (!a || !b || !h) { fitWheel(right.clientWidth, 400); return; }
    var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), rh = h.getBoundingClientRect();
    if (!ra.height || !rb.height || ra.left > window.innerWidth / 2 || rh.left < window.innerWidth / 2) { return; }
    var re = eb && eb.getBoundingClientRect();
    var C = re && re.width ? (re.left + re.right) / 2 : window.innerWidth / 2;            // מרכז הגלולה "הפרויקטים שלנו"
    var L = Math.max(ra.right, rb.right), Rg = rh.left;
    var top = Math.min(ra.top, rb.top), H = Math.max(ra.bottom, rb.bottom) - top;
    var sr = stage.getBoundingClientRect();
    stage.classList.add('pj-abs');
    ads.style.setProperty('left', (L + SIDE - sr.left) + 'px');
    ads.style.setProperty('width', (C - MID - (L + SIDE)) + 'px');
    ads.style.setProperty('top', (top - sr.top) + 'px');
    ads.style.setProperty('height', H + 'px');
    var W = Rg - SIDE - (C + MID);
    right.style.setProperty('left', (C + MID - sr.left) + 'px');
    right.style.setProperty('width', W + 'px');
    right.style.setProperty('top', (top - sr.top) + 'px');
    right.style.setProperty('height', H + 'px');
    if (title) { title.style.setProperty('width', W + 'px'); fitTitle(title, W); }
    tabsEl.style.setProperty('max-width', W + 'px');
    var used = (title ? title.getBoundingClientRect().height : 0) + tabsEl.getBoundingClientRect().height + 2 * gapY;
    var availH = H - used;
    fitWheel(W, availH);
  }

  /* ---------- חלון הפרויקטים של קטגוריה ---------- */
  var pTitle = panel.querySelector('.pj-panel__title'), pGrid = panel.querySelector('.pj-panel__grid'), pClose = panel.querySelector('.pj-panel__close');
  function fillPanel() {
    var cat = CATS.filter(function (c) { return c.id === openCat; })[0];
    if (!cat) { return; }
    pTitle.textContent = catName(cat);
    pGrid.textContent = '';
    slugsOf(openCat, sector).forEach(function (slug) {
      var d = DATA[slug], ph = photoOf(slug);
      var a = el('a', 'pj-card'); a.href = 'project.html?client=' + encodeURIComponent(slug);
      var im = el('span', 'pj-card__img' + (ph.logo ? ' is-logo' : ''));
      var img = document.createElement('img'); img.src = ph.src; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      im.appendChild(img); a.appendChild(im);
      a.appendChild(el('span', 'pj-card__name', projName(slug)));
      a.appendChild(el('span', 'pj-card__city', d.city || ''));
      pGrid.appendChild(a);
    });
  }
  function openPanel(id, from) {
    if (!slugsOf(id, sector).length) { return; }
    openCat = id; lastFocus = from || null; hovering = false;
    fillPanel();
    panel.hidden = false;
    requestAnimationFrame(function () { panel.classList.add('is-open'); });
    syncPaused();
    pClose.focus({ preventScroll: true });
  }
  function closePanel() {
    if (openCat === null) { return; }
    openCat = null; hovering = false;
    hoverBlock = true;                                                // המצביע עדיין מעל העיגול — הגלגל ממשיך להסתובב עד שהעכבר באמת זז
    panel.classList.remove('is-open');
    setTimeout(function () { if (openCat === null) { panel.hidden = true; } }, 220);
    syncPaused();
    if (lastFocus && document.body.contains(lastFocus)) { skipFocus = true; lastFocus.focus({ preventScroll: true }); skipFocus = false; }
    lastFocus = null;
  }
  pClose.addEventListener('click', closePanel);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openCat !== null) { e.stopPropagation(); closePanel(); } }, true);

  /* ---------- השהיה: ריחוף / חלון פתוח / מחוץ למסך / טאב מוסתר ---------- */
  function syncPaused() {
    wheel.classList.toggle('is-paused', hovering || openCat !== null || !visible || document.hidden);
  }
  nodes.forEach(function (b) {
    b.addEventListener('mouseenter', function () { if (hoverBlock) { return; } hovering = true; syncPaused(); });
    b.addEventListener('mouseleave', function () { hovering = false; syncPaused(); });
    b.addEventListener('focus', function () { if (skipFocus) { return; } hovering = true; syncPaused(); });
    b.addEventListener('blur', function () { hovering = false; syncPaused(); });
    b.addEventListener('click', function () { openPanel(b.getAttribute('data-cat'), b); });
  });
  document.addEventListener('mousemove', function (e) {
    if (hoverBlock && lastMouse && (Math.abs(e.clientX - lastMouse[0]) + Math.abs(e.clientY - lastMouse[1])) > 3) { hoverBlock = false; var t = document.elementFromPoint(e.clientX, e.clientY); if (t && t.closest && t.closest('.pj-node')) { hovering = true; syncPaused(); } }
    if (!hoverBlock || !lastMouse) { lastMouse = [e.clientX, e.clientY]; }
  }, true);
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; syncPaused(); }, { threshold: 0.05 }).observe(wheel);
  }
  document.addEventListener('visibilitychange', syncPaused);

  /* ---------- מגזר: הגלולות הקיימות (js/script.js מנהל את הבחירה; כאן רק קוראים אותה) ---------- */
  function readSector() {
    var act = tabsEl.querySelector('.sector-tab.is-active');
    var s = (act && act.getAttribute('data-sector')) || 'all';
    if (s === sector) { return; }
    sector = s;
    applySector();
    if (openCat !== null) { if (slugsOf(openCat, sector).length) { fillPanel(); } else { closePanel(); } }
  }
  if (window.MutationObserver) {
    new MutationObserver(readSector).observe(tabsEl, { attributes: true, attributeFilter: ['class'], subtree: true });
    new MutationObserver(function () { labels(); if (openCat !== null) { fillPanel(); } queue(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  /* תוכן ממערכת התוכן (cms-data.js) מחליף את window.PROJECTS_DATA אחרי הטעינה — מרעננים תמונות / ספירות / חלון */
  function refreshData() {
    if (window.PROJECTS_DATA === DATA || !window.PROJECTS_DATA) { return; }
    DATA = window.PROJECTS_DATA;
    nodes.forEach(function (b, i) {
      var ph = catPhoto(CATS[i].id), circ = b.querySelector('.gm-circle');
      circ.classList.toggle('gm-logo', ph.logo);
      b.querySelector('img').src = ph.src;
    });
    applySector();
    if (openCat !== null) { if (slugsOf(openCat, sector).length) { fillPanel(); } else { closePanel(); } }
  }
  var dataTimer = setInterval(refreshData, 700);
  setTimeout(function () { clearInterval(dataTimer); }, 15000);

  /* ---------- הרצה ---------- */
  var raf = 0, lastKey = '';
  function run() { raf = 0; layout(); }
  function queue() { if (!raf) { raf = requestAnimationFrame(run); } }
  function watch(until) {
    var pa = document.querySelector('nav a[href="info.html"]'), pb = document.querySelector('nav a[href="contact.html"]');
    var key = [stage.getBoundingClientRect().top, pa && pa.getBoundingClientRect().top, pb && pb.getBoundingClientRect().bottom].map(function (n) { return Math.round((n || 0) * 10); }).join('|');
    if (key !== lastKey) { lastKey = key; queue(); }
    if (performance.now() < until) { requestAnimationFrame(function () { watch(until); }); }
  }
  labels();
  applySector();
  window.addEventListener('resize', queue);
  window.addEventListener('load', function () { queue(); watch(performance.now() + 4000); });
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(queue); }
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(queue);
    ro.observe(stage);
    var left = document.querySelector('nav a[href="info.html"]');
    if (left) { ro.observe(left); }
  }
  if (ads && window.MutationObserver) {
    new MutationObserver(queue).observe(ads, { attributes: true, attributeFilter: ['hidden'], childList: true });
  }
  watch(performance.now() + 6000);
  queue();
})();
