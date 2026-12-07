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
  var tabsEl = stage && stage.querySelector('.sector-tabs');   // ב-in-progress אין גלולות מגזר
  var IP = !!(stage && stage.hasAttribute('data-ip'));        // in-progress.html: כל עיגול = פרויקט בביצוע (אותו גלגל, אותם גדלים)
  var MAXN = 9, moreBtn = stage && stage.querySelector('.pj-more');
  var DATA = window.PROJECTS_DATA || {}, CATS = window.PROJECT_CATEGORIES || [], CAT_OF = window.PROJECT_CATEGORY_OF || {};
  if (IP) { DATA = window.IN_PROGRESS_DATA || {}; CATS = ipList(); }
  if (!stage || !right || !wheel || !box || !CATS.length) { return; }

  function ipList() { return Object.keys(window.IN_PROGRESS_DATA || {}).map(function (k) { return { id: k }; }); }
  var ALLN = CATS.length;
  if (IP) { CATS = CATS.slice(0, MAXN); }
  var N = CATS.length;
  var wide = window.matchMedia('(min-width: 1024px)');
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var SIDE = 24, MID = 16;
  var sector = 'all', openCat = null, lastFocus = null, hovering = false, visible = true, hoverBlock = false, lastMouse = null, skipFocus = false;

  var lang = function () { return document.documentElement.getAttribute('lang') || 'he'; };
  var catName = function (c) { return IP ? projName(c.id) : (c[lang()] || c.he); };
  function projName(slug) {
    var d = DATA[slug] || {}, tr = lang() !== 'he' && d.i18n && d.i18n[lang()];
    var nm = (tr && tr.name) || d.name || slug;
    if (IP && nm === 'שם הפרויקט') { var t = window.GAD_T && window.GAD_T.ip_name; nm = (t && t[lang()]) || nm; }   // מציין-מקום מתורגם כמו בכרטיס הישן
    return nm;
  }
  function slugsOf(id, sec) {
    if (IP) { return DATA[id] ? [id] : []; }
    return Object.keys(DATA).filter(function (k) { return (DATA[k].category || CAT_OF[k]) === id && (sec === 'all' || DATA[k].sector === sec); });
  }
  function photoOf(slug) {                                   // תמונה אמיתית של הפרויקט; בלי תמונה — הלוגו של הלקוח
    var d = DATA[slug] || {}, im = d.images && d.images[0];
    if (IP) { return { src: d.photo || (im && (im.src || im)) || 'images/gad_mivnim_logo.svg', logo: !(d.photo || im) }; }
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
    var b = el('button', 'pj-node' + (IP ? ' ip-node' : '')); b.type = 'button'; b.setAttribute(IP ? 'data-client' : 'data-cat', c.id);
    if (IP) { b.setAttribute('aria-haspopup', 'dialog'); }
    b.style.setProperty('--a', (360 / N * i) + 'deg');
    var inn = el('span', 'pj-in'), circ = el('span', 'gm-circle'), ph = IP ? photoOf(c.id) : catPhoto(c.id);
    if (ph.logo) { circ.classList.add('gm-logo'); }
    var img = document.createElement('img'); img.src = ph.src; img.alt = ''; img.decoding = 'async'; img.loading = 'lazy';
    circ.appendChild(img);
    inn.appendChild(circ); inn.appendChild(el('span', 'pj-name'));
    b.appendChild(inn); orbit.appendChild(b);
    return b;
  });
  var ell = el('div', 'pj-ell');                                // מותח את הטבעת לאליפסה (scaleY); התוכן מקבל סקייל הפוך
  ell.appendChild(orbit);
  wheel.appendChild(hub); wheel.appendChild(ell);

  /* in-progress: מודדים גם את תוויות הקטגוריות של projects.html (עותקים מוסתרים) — כך שהגלגל יוצא באותו גודל בדיוק (עיגול / תווית / לוגו) */
  var ghosts = [];
  function ghostLabels() {
    if (!IP) { return; }
    var cats = window.PROJECT_CATEGORIES || [];
    ghosts.forEach(function (g) { g.remove(); });
    ghosts = cats.map(function (c) {
      var g = el('span', 'pj-name', c[lang()] || c.he);
      g.setAttribute('aria-hidden', 'true'); g.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;left:0;top:0';
      wheel.appendChild(g); return g;
    });
  }
  function labels() {
    ghostLabels();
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
  /* גודל העיגולים = גודל עיגולי החטיבות ב-services.html באותו מסך (dSvc; התווית fsSvc). אם 9 עיגולים עם תוויות לא נכנסים בשטח שנשאר
     בלי חפיפה (בשום זווית סיבוב) — מקטינים רק את העיגול (בחיפוש בינארי); הלוגו = 1.6 × עיגול; כל 9 מרווחים בדיוק 40° על טבעת אחת. */
  var NM = 9;            // הגיאומטריה תמיד של 9 מקומות (גם כשיש פחות פרויקטים) — כך העיגולים, התוויות והטבעת זהים ל-projects.html
  var HUBK = 112 / 66;   // לוגו = 1.77 × עיגול קטגוריה (אותו יחס כמו services.html: 168px / 95px)
  /* גודל הבסיס = גודל עיגולי החטיבות / הלוגו ב-services.html (dSvc). אם הגלגל (עיגולים + תוויות, בכל זווית סיבוב) לא נכנס בקופסה —
     מקטינים את הכל ביחד (עיגול, לוגו, תווית, רדיוס) ביחס אחיד k עד שנכנס. 9 עיגולים במרווחי 40° בדיוק על טבעת אחת. */
  function measureAt(k, base) {
    var d = base.d * k, fs = base.fs * k, gap = base.gap * k;
    wheel.style.setProperty('--d', d + 'px'); wheel.style.setProperty('--fs', fs + 'px'); wheel.style.setProperty('--tg', gap + 'px'); wheel.style.setProperty('--lwem', base.em);
    var mx = function (p) { return Math.max.apply(null, nodes.map(function (b) { return b.querySelector('.pj-name'); }).concat(ghosts).map(function (n) { return n[p]; })); };
    var lw = mx('offsetWidth'), lh = mx('offsetHeight'), pad = 6 * k, hub = d * HUBK;
    var below = d / 2 + gap + lh, corner = Math.sqrt(Math.max(d, lw) * Math.max(d, lw) / 4 + below * below);
    var R = Math.max(chordNeeded(d, gap, lw, lh, pad) / (2 * Math.sin(Math.PI / NM)), hub / 2 + corner + 8 * k);
    var x0 = 0, x1 = 0, y0 = 0, y1 = 0;   // גבולות כל העיגולים והתוויות על פני סיבוב שלם
    for (var phi = 0; phi < 360; phi += 2) {
      for (var i = 0; i < NM; i++) {
        var an = (phi + 360 / NM * i) * Math.PI / 180, x = R * Math.sin(an), y = -R * Math.cos(an);
        x0 = Math.min(x0, x - d / 2, x - lw / 2); x1 = Math.max(x1, x + d / 2, x + lw / 2);
        y0 = Math.min(y0, y - d / 2); y1 = Math.max(y1, y + d / 2 + gap + lh);
      }
    }
    var hw = Math.max(-x0, x1);
    return { d: d, R: R, hub: hub, ww: 2 * hw + 2, wh: y1 - y0 + 2, cy: -y0 + 1 };
  }
  function fitWheel(availW, availH, dSvc, fsSvc) {
    var desk = window.innerWidth >= 1280 && isFinite(availH);   /* דסקטופ: 66px / 14px / לוגו 112px, ומקטינים ביחס רק אם לא נכנס */
    var d0 = desk ? 66 : dSvc, f0 = desk ? 14 : fsSvc, g;
    var fits = function (x) { return x.ww <= availW && (!isFinite(availH) || x.wh <= availH); };
    var best = null;
    [5, 7, 9].forEach(function (em) {
      var base = { d: d0, fs: f0, gap: Math.max(3, d0 * 0.075), em: em }, lo = 0.3, hi = 1;
      if (fits(measureAt(1, base))) { lo = 1; } else { for (var i = 0; i < 14; i++) { var mid = (lo + hi) / 2; if (fits(measureAt(mid, base))) { lo = mid; } else { hi = mid; } } }
      if (!best || lo > best.lo + 0.002) { best = { lo: lo, base: base }; }
    });
    var lo = best.lo;
    g = measureAt(lo, best.base);
    wheel.style.setProperty('--ratio', 1);
    wheel.style.setProperty('--R', g.R + 'px');
    wheel.style.setProperty('--ww', g.ww + 'px');
    wheel.style.setProperty('--wh', g.wh + 'px');
    wheel.style.setProperty('--cy', g.cy + 'px');
    wheel.style.setProperty('--hub', g.hub + 'px');
    wheel.setAttribute('data-k', lo.toFixed(3));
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
    var gapY = 6;
    if (!wide.matches || !ads || ads.hidden) {
      var sSvc = Math.min(window.innerWidth - 32, 560);   // כמו .svc-ring במובייל
      fitWheel(Math.min(right.clientWidth || window.innerWidth - 32, 560), Infinity, sSvc * 0.177 * 0.9638 , Math.max(11, Math.min(22, sSvc * 0.027)));
      box.style.setProperty('height', wheel.style.getPropertyValue('--wh'));
      return;
    }
    var a = document.querySelector('nav a[href="info.html"]');
    var b = document.querySelector('nav a[href="contact.html"]');
    var h = document.querySelector('nav a[href="index.html"]');
    var eb = (stage.closest('section') || document).querySelector('.page-eyebrow');
    if (!a || !b || !h) { fitWheel(right.clientWidth, 400, 60, 12); return; }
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
    if (tabsEl) { tabsEl.style.setProperty('max-width', W + 'px'); }
    var moreH = moreBtn && !moreBtn.hidden ? moreBtn.getBoundingClientRect().height + gapY : 0;
    var used = (title ? title.getBoundingClientRect().height : 0) + (tabsEl ? tabsEl.getBoundingClientRect().height : IP ? 30 : 0) + (tabsEl || IP ? 2 : 1) * gapY + moreH;   // in-progress: 30px = גובה גלולות המגזר ב-projects.html (אותו שטח → אותו גודל גלגל)
    var availH = H - used - 14;   // 6 (רווח) + 14 = 20px מתחת לגלולות המגזר
    var dSvc = 0.177 * (H - (title ? title.getBoundingClientRect().height : 0) - 12);   // = עיגול החטיבה ב-services.html במסך הזה
    fitWheel(W, availH, dSvc, Math.max(11, Math.min(22, dSvc * 0.1583)));
  }

  /* ---------- חלון הפרויקטים של קטגוריה ---------- */
  var pTitle = panel.querySelector('.pj-panel__title'), pGrid = panel.querySelector('.pj-panel__grid'), pClose = panel.querySelector('.pj-panel__close');
  function fillPanel() {
    var cat = IP ? { id: openCat } : CATS.filter(function (c) { return c.id === openCat; })[0];
    if (!cat) { return; }
    pTitle.textContent = IP ? moreBtn.textContent : catName(cat);
    pGrid.textContent = '';
    (IP ? Object.keys(DATA) : slugsOf(openCat, sector)).forEach(function (slug) {
      var d = DATA[slug], ph = photoOf(slug);
      var a;
      if (IP) { a = el('button', 'pj-card ip-node'); a.type = 'button'; a.setAttribute('data-client', slug); a.setAttribute('aria-haspopup', 'dialog'); }
      else { a = el('a', 'pj-card'); a.href = 'project.html?client=' + encodeURIComponent(slug); }
      var im = el('span', 'pj-card__img' + (ph.logo ? ' is-logo' : ''));
      var img = document.createElement('img'); img.src = ph.src; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      im.appendChild(img); a.appendChild(im);
      a.appendChild(el('span', 'pj-card__name', projName(slug)));
      a.appendChild(el('span', 'pj-card__city', d.city || ''));
      pGrid.appendChild(a);
    });
  }
  function openPanel(id, from) {
    if (!IP && !slugsOf(id, sector).length) { return; }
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
    wheel.classList.toggle('is-paused', hovering || openCat !== null || !visible || document.hidden || document.documentElement.classList.contains('modal-open'));
  }
  nodes.forEach(function (b) {
    b.addEventListener('mouseenter', function () { if (hoverBlock) { return; } hovering = true; syncPaused(); });
    b.addEventListener('mouseleave', function () { hovering = false; syncPaused(); });
    b.addEventListener('focus', function () { if (skipFocus) { return; } if (IP) { var fv = false; try { fv = b.matches(':focus-visible'); } catch (e) {} if (!fv) { return; } } hovering = true; syncPaused(); });
    b.addEventListener('blur', function () { hovering = false; syncPaused(); });
    if (!IP) { b.addEventListener('click', function () { openPanel(b.getAttribute('data-cat'), b); }); }   // ב-in-progress הלחיצה נתפסת ב-js/script.js (חלון הפרויקט)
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
    var act = tabsEl && tabsEl.querySelector('.sector-tab.is-active');
    var s = (act && act.getAttribute('data-sector')) || 'all';
    if (s === sector) { return; }
    sector = s;
    applySector();
    if (openCat !== null) { if (slugsOf(openCat, sector).length) { fillPanel(); } else { closePanel(); } }
  }
  if (window.MutationObserver) {
    if (tabsEl) { new MutationObserver(readSector).observe(tabsEl, { attributes: true, attributeFilter: ['class'], subtree: true }); }
    new MutationObserver(function () { labels(); if (openCat !== null) { fillPanel(); } queue(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  /* תוכן ממערכת התוכן (cms-data.js) מחליף את window.PROJECTS_DATA אחרי הטעינה — מרעננים תמונות / ספירות / חלון */
  function refreshData() {
    var src = IP ? window.IN_PROGRESS_DATA : window.PROJECTS_DATA;
    if (src === DATA || !src) { return; }
    DATA = src;
    nodes.forEach(function (b, i) {
      var ph = IP ? photoOf(CATS[i].id) : catPhoto(CATS[i].id), circ = b.querySelector('.gm-circle');
      circ.classList.toggle('gm-logo', ph.logo);
      b.querySelector('img').src = ph.src;
    });
    labels(); applySector();
    if (openCat !== null) { if (IP || slugsOf(openCat, sector).length) { fillPanel(); } else { closePanel(); } }
    queue();
  }
  var dataTimer = setInterval(refreshData, 700);
  setTimeout(function () { clearInterval(dataTimer); }, 15000);

  /* ---------- in-progress: "עוד פרויקטים" (רק כשיש יותר מ-9) + איפוס ריחוף אחרי סגירת חלון הפרויקט ---------- */
  if (IP) {
    if (moreBtn) {
      moreBtn.hidden = ALLN <= MAXN;
      moreBtn.addEventListener('click', function () { openPanel('all', moreBtn); });
    }
    if (window.MutationObserver) {
      new MutationObserver(function () { if (!document.documentElement.classList.contains('modal-open')) { hovering = false; hoverBlock = true; } syncPaused(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }
  }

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
