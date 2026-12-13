/* ==========================================================================
   projects.html — שני חצאים שווים (כמו services.html) + גלגל קטגוריות מסתובב.
   שמאל: נגן הפרסומות (למעלה/למטה = גלולות "מידע לאזרח ולבונה" / "שירות לקוחות", לא חוצה את מרכז העמוד).
   ימין: כותרת וגלגל של קטגוריות הפרויקטים סביב הלוגו. העיגולים והתוויות נשארים זקופים (סיבוב נגדי).
   לחיצה על קטגוריה פותחת חלון זכוכית עם הפרויקטים שלה → project.html?client=<slug>.
   partners.html (data-pt): אותו גלגל; כל עיגול = קטגוריית שותפים, 2 קבוצות שוות (עד 10 בקבוצה), מתחלף כל 7 שניות; לחיצה פותחת את חלון השותף.
   עמודי חטיבה (data-div): אותו גלגל; כל עיגול = שירות (קישור אם יש עמוד), עד 10 בטבעת אחת, יותר — 2 קבוצות מתחלפות.
   בעמודי חטיבה הטבעת קבועה (לא מסתובבת) עם חצים מעוגלים ואנימציה שקטה כמו מעגל החטיבות ב-services.html.
   הנתונים: window.PROJECTS_DATA (שדה category) + window.PROJECT_CATEGORIES — js/projects-data.js.
   ========================================================================== */
(function () {
  'use strict';
  var stage = document.querySelector('.pj-stage');
  var right = stage && stage.querySelector('.pj-right');
  var wheel = stage && stage.querySelector('.pj-wheel');
  var box = stage && stage.querySelector('.pj-wheel-box');
  /* מיקום הגלולה לפי הפריסה (offset*), לא לפי getBoundingClientRect: אנימציית הכניסה של הגלולות (translate/scale) לא משנה את החישוב — הנגן נולד במקומו הסופי */
  function lrect(el) {
    var l = 0, t = 0, n = el, top = el;
    while (n) { l += n.offsetLeft; t += n.offsetTop; top = n; n = n.offsetParent; }
    if (getComputedStyle(top).position !== 'fixed') { l -= window.pageXOffset; t -= window.pageYOffset; }
    var w = el.offsetWidth, h = el.offsetHeight;
    return { left: l, top: t, width: w, height: h, right: l + w, bottom: t + h };
  }
  var ads = stage && stage.querySelector('.pj-ads');
  var panel = stage && stage.querySelector('.pj-panel');
  var IP = !!(stage && stage.hasAttribute('data-ip'));        // in-progress.html: כל עיגול = פרויקט בביצוע (אותו גלגל, אותם גדלים)
  var PT = !!(stage && stage.hasAttribute('data-pt'));        // partners.html: קטגוריות שותפים בקבוצות
  var DIV = !!(stage && stage.hasAttribute('data-div'));       // עמודי חטיבה: עיגולי השירותים
  var GAL = !!(stage && stage.hasAttribute('data-gal'));       // gallery.html: כמו partners (data-pt), אבל לחיצה פותחת חלון תמונות (js/gallery-wheel.js)
  var lbOpen = function () { return !!document.querySelector('#lightbox.is-open'); };
  var GRP = PT || DIV;                                         // המקור = כרטיסים מוסתרים בעמוד; קבוצות מתחלפות
  var SRC = GAL ? '#gallery .gal-src .pt-item' : PT ? '#partners .partners-grid .pt-item' : '#division .pj-legacy .gm-item';
  var MAXN = 9, moreBtn = stage && stage.querySelector('.pj-more');
  var DATA = window.PROJECTS_DATA || {}, CATS = window.PROJECT_CATEGORIES || [], CAT_OF = window.PROJECT_CATEGORY_OF || {};
  if (IP) { DATA = window.IN_PROGRESS_DATA || {}; CATS = ipList(); }
  if (GRP) { CATS = ptList(); }
  if (!stage || !right || !wheel || !box || !CATS.length) { return; }

  function ptList() {                                          // הכרטיסים המוסתרים בעמוד (שם / תמונה / תרגום / CMS)
    return Array.prototype.filter.call(document.querySelectorAll(SRC), function (c) { return !c.hidden; })
      .map(function (c) {
        var t = c.querySelector('[data-i18n]');
        return { id: c.getAttribute('data-slug') || (t && t.getAttribute('data-i18n')), card: c, href: c.getAttribute('href') };
      });
  }

  function ipList() { return Object.keys(window.IN_PROGRESS_DATA || {}).map(function (k) { return { id: k }; }); }
  var ALLN = CATS.length;
  if (IP) { CATS = CATS.slice(0, MAXN); }
  var N = CATS.length;
  // גלולות המגזר מתחת לגלגל — פעילות רק כשיש .pj-sectors על .pj-stage (projects.html)
  var secTabs = stage && stage.classList.contains('pj-sectors') ? stage.querySelector('.sector-tabs') : null, sector = 'all';
  var wide = window.matchMedia('(min-width: 1024px)');
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var SIDE = 24, MID = 16;
  var openCat = null, lastFocus = null, hovering = false, visible = true, hoverBlock = false, lastMouse = null, skipFocus = false;

  var lang = function () { return document.documentElement.getAttribute('lang') || 'he'; };
  var catName = function (c) {
    if (GRP) { var s = c.card.querySelector('strong, .gm-title'); return s ? s.textContent : c.id; }
    return IP ? projName(c.id) : (c[lang()] || c.he);
  };
  function projName(slug) {
    var d = DATA[slug] || {}, tr = lang() !== 'he' && d.i18n && d.i18n[lang()];
    var nm = (tr && tr.name) || d.name || slug;
    if (IP && nm === 'שם הפרויקט') { var t = window.GAD_T && window.GAD_T.ip_name; nm = (t && t[lang()]) || nm; }   // מציין-מקום מתורגם כמו בכרטיס הישן
    return nm;
  }
  function slugsOf(id, sec) {
    if (IP) { return DATA[id] ? [id] : []; }
    return Object.keys(DATA).filter(function (k) { return (DATA[k].category || CAT_OF[k]) === id && (!sec || sec === 'all' || DATA[k].sector === sec); });
  }
  function photoOf(slug) {                                   // תמונה אמיתית של הפרויקט; בלי תמונה — הלוגו של הלקוח
    var d = DATA[slug] || {}, im = d.images && d.images[0];
    if (IP) { return { src: d.photo || (im && (im.src || im)) || 'images/gad_mivnim_logo.svg', logo: !(d.photo || im) }; }
    if (im) { return { src: im.src || im, logo: false }; }
    return { src: 'images/clients/' + (d.logo || slug) + '.png', logo: true };
  }
  function ptPhoto(c) { var im = c.card.querySelector('img'); return { src: (im && im.getAttribute('src')) || 'images/gad_mivnim_logo.svg', logo: false }; }
  function catPhoto(id) {
    var all = slugsOf(id), i;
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
  /* partners: חלוקה שווה ל-2 קבוצות; קבוצה שלישית רק כשיש יותר מ-10 בקבוצה (17 → 9 + 8; 21 → 7 + 7 + 7). פחות מ-6 — קבוצה אחת */
  var ptMax = 10;                                             // partners: כמה עיגולים לכל היותר בטבעת; במסך נמוך יורד (fitShared) כדי שהגלגל ייכנס בלי להקטין עיגולים
  function groupCount(n) { return DIV ? Math.max(1, Math.ceil(n / 5)) : n < 6 ? 1 : Math.max(2, Math.ceil(n / ptMax)); }   // בעמודי חטיבה: עד 5 בטבעת (14 → 5 + 5 + 4)
  function slot(i, n) {                                        // לקטגוריה ה-i: באיזו קבוצה (g), מיקום בטבעת (pos) וגודל הקבוצה (size)
    var G = groupCount(n), base = Math.floor(n / G), extra = n % G, g = 0, start = 0, size = base + (extra ? 1 : 0);
    while (g < G - 1 && i >= start + size) { start += size; g++; size = base + (g < extra ? 1 : 0); }
    return { g: g, pos: i - start, size: size };
  }
  function makeNode(c, i) {
    // בעמוד חטיבה: שירות עם עמוד משלו = קישור; בלי — לא לחיץ (כמו הכרטיס שהיה)
    var tag = DIV ? (c.href ? 'a' : 'div') : 'button';
    var b = el(tag, 'pj-node' + (IP ? ' ip-node' : '')); b.setAttribute(IP ? 'data-client' : 'data-cat', c.id);
    if (tag === 'button') { b.type = 'button'; } else if (tag === 'a') { b.href = c.href; }
    if (IP || PT) { b.setAttribute('aria-haspopup', 'dialog'); }
    var at = GRP ? slot(i, CATS.length) : null;
    // עמוד חטיבה: טבעת קבועה, הסדר נגד כיוון השעון (כמו services.html); 2 עיגולים — ימין ושמאל
    var ang = DIV ? (at.size === 2 ? 90 : 0) - 360 / at.size * at.pos : GRP ? 360 / at.size * at.pos : 360 / N * i;
    b.style.setProperty('--a', ang + 'deg'); b.gmAng = ang;
    var inn = el('span', 'pj-in'), circ = el('span', 'gm-circle'), ph = GRP ? ptPhoto(c) : IP ? photoOf(c.id) : catPhoto(c.id);
    if (ph.logo) { circ.classList.add('gm-logo'); }
    var img = document.createElement('img'); img.src = ph.src; img.alt = ''; img.decoding = 'async'; img.loading = GRP ? 'eager' : 'lazy';
    circ.appendChild(img);
    var host = inn;
    if (GRP) { host = el('span', 'pj-pop'); host.style.setProperty('--i', at.pos); inn.appendChild(host); b.classList.add('is-away'); }
    host.appendChild(circ); host.appendChild(el('span', 'pj-name'));
    b.appendChild(inn); orbit.appendChild(b);
    return b;
  }
  var nodes = CATS.map(makeNode);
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
      if (PT) { b.title = nm; }
      if (DIV) {                                                  // כמו בכרטיס שהיה: ריחוף מציג את הסלוגן המלא
        b.title = Array.prototype.map.call(c.card.querySelectorAll('.gm-sub'), function (e) { return e.textContent.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join(' · ') || nm;
        if (b.tagName === 'DIV') { return; }
      }
      b.setAttribute('aria-label', nm);
    });
  }
  function tooltips() {
    if (GRP) { return; }
    nodes.forEach(function (b, i) {
      var n = slugsOf(CATS[i].id, sector).length, off = !!secTabs && n === 0;   // בלי פרויקטים במגזר שנבחר: 30% ולא לחיץ
      b.classList.toggle('is-off', off);
      b.disabled = off;
      b.title = off ? '' : catName(CATS[i]) + ' (' + n + ')';
    });
  }

  // המרחק המינימלי בין מרכזי שני צמתים סמוכים (עיגול + תווית מתחתיו) כך שבשום כיוון הם לא נוגעים — הגלגל מסתובב, אז הכיוון בין השכנים משתנה
  function chordNeeded(d, gap, lw, lh, pad) {
    if (!IP) { return chordRound(d, gap, lw, lh, pad); }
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

  // projects.html: אותו חישוב, אבל העיגול נמדד כעיגול אמיתי (לא כריבוע) — כך הטבעת הדוקה יותר והעיגולים יכולים להיות גדולים יותר
  function chordRound(d, gap, lw, lh, pad) {
    var top = d / 2 + gap + lh / 2, r = d / 2 + pad;
    var circleLabel = function (x, y) {                         // עיגול במרחק (x,y) מול התווית של השכן
      return Math.hypot(Math.max(Math.abs(x) - lw / 2, 0), Math.max(Math.abs(y - top) - lh / 2, 0)) < r;
    };
    var hit = function (x, y) {
      return Math.hypot(x, y) < d + pad || (Math.abs(x) < lw + pad && Math.abs(y) < lh + pad) || circleLabel(x, y) || circleLabel(-x, -y);
    };
    var need = 0, max = Math.ceil(Math.hypot(Math.max(d, lw), d + gap + lh) + pad + 2);
    for (var deg = 0; deg < 360; deg += 2) {
      var cx = Math.cos(deg * Math.PI / 180), cy = Math.sin(deg * Math.PI / 180);
      for (var c = max; c > need; c--) { if (hit(cx * c, cy * c)) { need = c; break; } }
    }
    return need + 1;
  }

  /* ---------- גודל הגלגל: הכי גדול שנכנס, בלי חפיפה בין עיגולים / תוויות / הלוגו בכל זווית ---------- */
  /* גודל העיגולים = גודל עיגולי החטיבות ב-services.html באותו מסך (dSvc; התווית fsSvc). אם 9 עיגולים עם תוויות לא נכנסים בשטח שנשאר
     בלי חפיפה (בשום זווית סיבוב) — מקטינים רק את העיגול (בחיפוש בינארי); הלוגו = 1.6 × עיגול; כל 9 מרווחים בדיוק 40° על טבעת אחת. */
  var NM = 9;            // הגיאומטריה תמיד של 9 מקומות (גם כשיש פחות פרויקטים) — כך העיגולים, התוויות והטבעת זהים ל-projects.html
  var FIXEDS = false;    // דסקטופ ≥1280: חצים זהים בסיבוב (GMUniformArrows), רווח 18px מקצה העיגול
  var HUBFIX = 0;        // עמודי חטיבה (דסקטופ): הלוגו קבוע (130px) — רק העיגולים והתוויות מתכווצים אם צריך
  var HUBK = 112 / 66;   // לוגו / עיגול קטגוריה (in-progress ומובייל); בדסקטופ של projects.html: 130 / 84
  /* גודל הבסיס = גודל עיגולי החטיבות / הלוגו ב-services.html (dSvc). אם הגלגל (עיגולים + תוויות, בכל זווית סיבוב) לא נכנס בקופסה —
     מקטינים את הכל ביחד (עיגול, לוגו, תווית, רדיוס) ביחס אחיד k עד שנכנס. 9 עיגולים במרווחי 40° בדיוק על טבעת אחת. */
  function allNames() { return nodes.map(function (b) { return b.querySelector('.pj-name').textContent.trim(); }); }
  function measureAt(k, base) {
    if (GRP) { NM = slot(0, CATS.length).size; }   // partners: הטבעת לפי הקבוצה הגדולה — אותו גודל לכל הקבוצות
    var d = base.d * k, fs = base.fs * k, gap = FIXEDS ? base.gap : base.gap * k;
    wheel.style.setProperty('--d', d + 'px'); wheel.style.setProperty('--fs', fs + 'px'); wheel.style.setProperty('--tg', gap + 'px'); wheel.style.setProperty('--lwem', base.em);
    nodes.forEach(function (b) {                                 // דסקטופ: תווית מעוגלת על קשת מעל העיגול; מובייל: תווית רגילה
      var nm = b.querySelector('.pj-name');
      if (FIXEDS && window.GMArcLabel) {
        b.gmArc = window.GMArcLabel(nm.parentNode, nm.textContent.trim(), d, 16, 'gm-lbl', allNames());
        nm.style.setProperty('width', b.gmArc.w + 'px', 'important'); nm.style.setProperty('height', b.gmArc.h + 'px', 'important');
      } else { b.gmArc = null; nm.style.removeProperty('width'); nm.style.removeProperty('height'); }
    });
    var mx = function (p) { return Math.max.apply(null, nodes.map(function (b) { return b.querySelector('.pj-name'); }).concat(ghosts).map(function (n) { return n[p]; })); };
    var lw = mx('offsetWidth'), lh = mx('offsetHeight'), pad = 6 * k, hub = HUBFIX ? HUBFIX * k : d * HUBK;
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
  /* עמוד חטיבה: הרדיוס הקטן ביותר (בקפיצות של 2px) שבו אף עיגול / תווית לא נוגע בלוגו או בשכנים (רווח SEP), ושהגלגל נכנס ב-availW × availH; null = לא נכנס */
  function dRect(x, y, r) { return Math.hypot(Math.max(r.l - x, 0, x - r.r), Math.max(r.t - y, 0, y - r.b)); }
  /* תווית רדיאלית (דסקטופ ≥1280, FIXEDS): התווית מחוץ לטבעת, על הקו מהלוגו דרך מרכז העיגול (למעלה / למטה / הצד / באלכסון) — רחוק מהחצים שצמודים לטבעת.
     a = זווית מסך (מעלות מלמעלה, נגד כיוון השעון), מחזיר את מרכז העיגול ואת קופסת התווית ביחס למרכז הלוגו. */
  function radialBox(a, R, d, gap, w, h) {   // התווית תמיד מעל העיגול, ממורכזת, gap (6px) מעל הקצה
    var t = a * Math.PI / 180, px = R * Math.sin(t), py = -R * Math.cos(t), cy = py - d / 2 - gap - h / 2;
    return { x: px, y: py, lx: 0, ly: cy - py, r: { l: px - w / 2, t: cy - h / 2, r: px + w / 2, b: cy + h / 2 } };
  }
  function staticMin(k, base, availW, availH, Rfix, firstOnly) {
    var m = measureAt(k, base), gap = FIXEDS ? base.gap : base.gap * k, d = m.d, hubR = m.hub / 2, rr = FIXEDS ? d / 2 : d / 2 * 1.06, lists = groupLists();
    var SEP = 10, LOGO = 10, ARW = 14, GAPA = FIXEDS ? 18 : 16;                // רווחים: בין עיגולים / מהלוגו / בין חץ לתווית / בין חץ לעיגול (כמו GAP ב-GMSvcArcs)
    var sz = lists.map(function (l) { return l.map(function (b) { var n = b.querySelector('.pj-name'); return { w: n.offsetWidth, h: n.offsetHeight }; }); });
    var validArc = function (R) {                                // דסקטופ: תוויות מעוגלות; מחזיר מערך E (אפסים) עם gapA או null
      var Es = [], gaMax = 30;
      for (var gi = 0; gi < lists.length; gi++) {
        var list = lists[gi], n = list.length, P = list.map(function (b, i) {
          var a = -2 * Math.PI / n * i, x = R * Math.sin(a), y = -R * Math.cos(a);
          return { x: x, y: y, L: b.gmArc.pts.map(function (q) { return [x + q[0], y + q[1]]; }) };
        });
        for (var i = 0; i < n; i++) {
          var p = P[i];
          if (Math.hypot(p.x, p.y) - hubR - d / 2 < LOGO) { return null; }
          for (var u = 0; u < p.L.length; u++) {
            if (Math.hypot(p.L[u][0], p.L[u][1]) - hubR < LOGO) { return null; }
            for (var j = 0; j < n; j++) {
              if (j === i) { continue; }
              if (Math.hypot(p.L[u][0] - P[j].x, p.L[u][1] - P[j].y) < d / 2 + SEP) { return null; }
              for (var v = 0; v < P[j].L.length; v++) { if (Math.hypot(p.L[u][0] - P[j].L[v][0], p.L[u][1] - P[j].L[v][1]) < 8) { return null; } }
            }
          }
          for (var j2 = i + 1; j2 < n; j2++) { if (Math.hypot(p.x - P[j2].x, p.y - P[j2].y) < d + SEP) { return null; } }
        }
        if (n >= 2) {                                            // חצים ארוכים על הטבעת, זהים בסיבוב; קצוות הרחק מהעיגול (≥30px) כדי לא לגעת בתוויות המעוגלות
          var angs = []; for (var q0 = 0; q0 < n; q0++) { angs.push(-90 - 360 / n * q0); }
          var okGA = 0;
          [30, 36, 44, 54].some(function (GA) {
            var ug = window.GMUniformArrows(null, 0, 0, R, angs, { r: d / 2, gap: GA });
            if (!(ug.endA < ug.start) || ug.len < MINARC) { return false; }
            for (var k2 = 0; k2 < n; k2++) {
              for (var t2 = 0; t2 <= 30; t2++) {
                var an = (ug.start + (ug.endA - ug.start) * t2 / 30 - 360 / n * k2) * Math.PI / 180, ax = R * Math.cos(an), ay = R * Math.sin(an);
                for (var j3 = 0; j3 < n; j3++) { for (var v3 = 0; v3 < P[j3].L.length; v3++) { if (Math.hypot(ax - P[j3].L[v3][0], ay - P[j3].L[v3][1]) < 8) { return false; } } }
              }
            }
            okGA = GA; return true;
          });
          if (!okGA) { return null; }
          gaMax = Math.max(gaMax, okGA);
        }
        Es.push(0);
      }
      Es.gapA = gaMax;
      return Es;
    };
    var valid = function (R) {                                   // מחזיר מערך E (הרחקת תחילת/סוף החץ מהעיגול, לכל קבוצה) או null
      if (FIXEDS) { return validArc(R); }
      var good = true, Es = [], gaUsed = 1;
      lists.forEach(function (list, gi) {
        var n = list.length, step = 2 * Math.PI / n, P = list.map(function (b, i) {
          if (FIXEDS) { var rb = radialBox(-360 / n * i, R, d, gap, sz[gi][i].w, sz[gi][i].h); return { x: rb.x, y: rb.y, r: rb.r }; }
          var a = -step * i, x = R * Math.sin(a), y = -R * Math.cos(a), t = y + d / 2 + gap, w = sz[gi][i].w;
          return { x: x, y: y, r: { l: x - w / 2, t: t, r: x + w / 2, b: t + sz[gi][i].h } };
        });
        P.forEach(function (p, i) {
          if (Math.hypot(p.x, p.y) - hubR - d / 2 < LOGO || dRect(0, 0, p.r) - hubR < LOGO) { good = false; }
          P.forEach(function (q, j) {
            if (i === j) { return; }
            if (Math.hypot(p.x - q.x, p.y - q.y) < d + SEP || dRect(q.x, q.y, p.r) < d / 2 + SEP) { good = false; }
            if (p.r.l < q.r.r + 4 && q.r.l < p.r.r + 4 && p.r.t < q.r.b + 4 && q.r.t < p.r.b + 4) { good = false; }
          });
        });
        if (!good) { return; }
        if (n < 2) { Es.push(0); return; }
        if (FIXEDS) {                                            // חץ אחד זהה בסיבוב: ≥ ARW מכל תווית (בכל n העותקים); אורך מינימלי MINARC
          var angs = []; for (var q0 = 0; q0 < n; q0++) { angs.push(-90 - 360 / n * q0); }
          var okGA = 0;                                          // התוויות מעל העיגולים: החץ מגיע לעיגול מלמעלה — מרחיקים את קצוות החצים (אותו רווח בכל החצים) עד שהם ≥ ARW מהתוויות
          for (var DL = 0; DL <= 100 && !okGA; DL += 4) {      // קשת ארוכה על טבעת קונצנטרית (R − δ): נכנסת לעיגול מהצד הפנימי, ≥ ARW מהתוויות; δ הקטן ביותר שמספיק
            var Ra = R - DL;
            if (Ra - hubR < 16) { break; }
            var ug = window.GMUniformArrows(null, 0, 0, R, angs, { r: d / 2, gap: 14, Ra: Ra });
            if (!(ug.endA < ug.start) || ug.len < MINARC) { continue; }
            var bad = false;
            for (var k2 = 0; k2 < n && !bad; k2++) {
              for (var t2 = 0; t2 <= 30 && !bad; t2++) {
                var an = (ug.start + (ug.endA - ug.start) * t2 / 30 - 360 / n * k2) * Math.PI / 180, ax = Ra * Math.cos(an), ay = Ra * Math.sin(an);
                for (var j2 = 0; j2 < n; j2++) { if (dRect(ax, ay, P[j2].r) < ARW) { bad = true; break; } }
              }
            }
            if (!bad) { okGA = DL + 1; }
          }
          if (!okGA) { good = false; return; }
          gaUsed = Math.max(gaUsed, okGA);
          Es.push(0); return;
        }
        for (var E = 0; E <= (FIXEDS ? 0 : 80); E += 2) {                       // הרחקה אחידה לכל החצים בקבוצה, עד שאף חץ לא נוגע בתווית
          var del = 2 * Math.asin(Math.min(1, (rr + E + GAPA) / (2 * R))), clear = (step - 2 * del) * R >= 40;
          for (var i = 0; clear && i < n; i++) {
            for (var t = 0; clear && t <= 24; t++) {
              var a = -step * i - del - (step - 2 * del) * t / 24, x = R * Math.sin(a), y = -R * Math.cos(a);
              for (var j = 0; j < n; j++) { if (dRect(x, y, P[j].r) < ARW) { clear = false; break; } }
            }
          }
          if (clear) { Es.push(E); return; }
        }
        good = false;
      });
      if (good) { Es.gapA = gaUsed; }
      return good ? Es : null;
    };
    var best = null;
    if (Rfix) {                                                  // רדיוס אחיד (--wheel-r): רק בודקים שהוא תקין — בלי חיפוש ובלי תלות בגודל הקופסה
      var Ef = valid(Rfix);
      return Ef ? { R: Rfix, E: Ef, gapA: Ef.gapA } : null;
    }
    for (var R = hubR + d / 2 + LOGO; R < 2000; R += 2) {
      var c = ringAt(d, gap, m.hub, R, R);
      if (c.ww > availW || c.wh > availH) { break; }
      var Es = valid(R);
      if (Es) { best = { R: R, E: Es, gapA: Es.gapA }; if (firstOnly) { break; } }
    }
    return best;
  }
  function staticBest(d0, f0, availW, availH) {
    var best = null;
    [8, 9, 11].forEach(function (em) {
      var base = { d: d0, fs: f0, gap: Math.max(3, d0 * 0.075), em: em }, lo = 0.3, hi = 1, r = staticMin(1, base, availW, availH);
      if (r) { lo = 1; } else {
        r = staticMin(lo, base, availW, availH);
        if (!r) { return; }
        for (var i = 0; i < 14; i++) { var mid = (lo + hi) / 2, rm = staticMin(mid, base, availW, availH); if (rm) { lo = mid; r = rm; } else { hi = mid; } }
      }
      if (!best || lo > best.lo + 0.002) { best = { lo: lo, base: base, R: r.R, E: r.E }; }
    });
    return best;
  }
  /* גדלים אחידים לכל הגלגלים (משתני CSS --wheel-circle / --wheel-logo / --wheel-label / --wheel-r ב-css/style.css; תלויים רק בגודל החלון) */
  function wheelVars() {
    var pr = document.createElement('div'), out = {};
    pr.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;height:0;overflow:hidden';
    ['circle', 'logo', 'label', 'r'].forEach(function (n) { var c = document.createElement('i'); c.style.cssText = 'display:block;width:var(--wheel-' + n + ')'; c.setAttribute('data-n', n); pr.appendChild(c); });
    document.body.appendChild(pr);
    [].forEach.call(pr.children, function (c) { out[c.getAttribute('data-n')] = c.getBoundingClientRect().width; });
    document.body.removeChild(pr);
    return out;
  }
  /* projects.html דסקטופ: עיגול / לוגו / תווית מהמשתנים המשותפים (--wheel-circle / --wheel-logo / --wheel-label); R = הקטן ביותר בלי חפיפה.
     רוחב התווית (em) נבחר כך שהשם לא נחתך והגלגל הכי נמוך שנכנס ברוחב. */
  /* תוויות מעוגלות (≥1280, אותו GMArcLabel כמו ב-services): R הקטן ביותר כך שבשום זווית סיבוב תווית / עיגול לא נוגעים בשכנים או בלוגו.
     כל עיגול והתווית שלו נשארים זקופים, ולכן בודקים את וקטור ההפרש בין שני שכנים בכל הזוויות. */
  function arcGeo(d, hub, fs, sep) {
    wheel.style.setProperty('--d', d + 'px'); wheel.style.setProperty('--fs', fs + 'px');
    var list = nodes.map(function (b) {
      var nm = b.querySelector('.pj-name'), A = window.GMArcLabel(nm.parentNode, nm.textContent.trim(), d, 16, 'gm-lbl', null, fs);
      b.gmArc = A;
      nm.style.setProperty('width', A.w + 'px', 'important'); nm.style.setProperty('height', A.h + 'px', 'important');
      b.style.setProperty('--lx', '0px'); b.style.setProperty('--ly', A.cyOff.toFixed(2) + 'px');
      return A.pts;
    });
    var hr = hub / 2, SEP = sep || 10;
    var sets = PT ? groupLists().map(function (g) { return g.map(function (b) { return list[nodes.indexOf(b)]; }); }) : [list];   // partners: כל קבוצה היא טבעת בפני עצמה
    var ok = function (R, list) {
      var n = list.length, M = IP || PT ? n : NM;                 // in-progress / partners: הפיזור לפי מספר העיגולים בפועל — מרווחים שווים
      if (R - hr - d / 2 < SEP || 2 * R * Math.sin(Math.PI / M) < d + SEP) { return false; }
      for (var phi = 0; phi < 360; phi += 3) {
        var P = list.map(function (q, i) { var a = (phi + 360 / M * i) * Math.PI / 180, x = R * Math.sin(a), y = -R * Math.cos(a); return { x: x, y: y, L: q.map(function (t) { return [x + t[0], y + t[1]]; }) }; });
        for (var i = 0; i < n; i++) {
          for (var u = 0; u < P[i].L.length; u++) {
            var p = P[i].L[u];
            if (Math.hypot(p[0], p[1]) - hr < SEP) { return false; }
            for (var j = 0; j < n; j++) {
              if (j === i || Math.abs(p[0] - P[j].x) > 2 * d || Math.abs(p[1] - P[j].y) > 2 * d) { continue; }
              if (Math.hypot(p[0] - P[j].x, p[1] - P[j].y) < d / 2 + SEP) { return false; }
              for (var v = 0; v < P[j].L.length; v++) { if (Math.abs(p[0] - P[j].L[v][0]) < 8 && Math.abs(p[1] - P[j].L[v][1]) < 8) { return false; } }
            }
          }
        }
      }
      return true;
    };
    var R = 0, ex = d / 2, up = d / 2;
    sets.forEach(function (set) {
      var lo = hr + d / 2 + SEP, hi = lo + 400;
      while (hi - lo > 1) { var mid = (lo + hi) / 2; if (ok(mid, set)) { hi = mid; } else { lo = mid; } }
      R = Math.max(R, Math.ceil(hi));
    });
    list.forEach(function (q) { q.forEach(function (t) { ex = Math.max(ex, Math.abs(t[0])); up = Math.max(up, -t[1]); }); });
    return { d: d, R: R, hub: hub, ww: 2 * (R + ex) + 2, wh: 2 * R + up + d / 2 + 2, cy: R + up + 1 };
  }
  var fitHosts = null;
  function svcScale(availW) {                                  // אותו --wheel-k ש-services.html מחשב באותו חלון (אותה פונקציה, js/services-layout.js)
    if (!window.GMSvcFit) { return; }
    var t = function (key, he) { return window.gmT ? window.gmT(key, he) : he; };
    var nav = document.querySelector('nav a[href="info.html"]').getBoundingClientRect().top;
    fitHosts = fitHosts || [0, 1, 2, 3].map(function () { return document.createElement('div'); });
    window.GMSvcFit({ hubgap: 22, cx: right.clientWidth / 2, top: nav, lim: window.innerHeight - 24 - (54 + 20), hosts: fitHosts,   // 54 = פס הגלולות של services
      texts: [['svc_nm1', 'תכנון והנדסה'], ['svc_nm2', 'בינוי ותשתיות'], ['svc_nm3', 'אחזקה וניהול מבנים'], ['svc_nm4', 'שותפויות נדל"ן']].map(function (n) { return t('svc_div', 'חטיבת') + ' ' + t(n[0], n[1]); }) });
  }
  function eyebrowBottom() {                                    // תחתית גלולת הכותרת, בלי טרנספורם של אנימציית ההופעה
    var e = (stage.closest('section') || document).querySelector('.page-eyebrow'), y = e.offsetHeight, o = e;
    while (o) { y += o.offsetTop; o = o.offsetParent; }
    return y - window.pageYOffset;
  }
  function regroup() {                                          // partners: מספר הקבוצות השתנה — זוויות, נקודות ומונה מחדש
    var n = groupCount(nodes.length);
    if ((wheel.gmGroups || 2) === n) { return; }
    wheel.gmGroups = n;
    nodes.forEach(function (b, i) {
      var at = slot(i, nodes.length), ang = 360 / at.size * at.pos;
      b.style.setProperty('--a', ang + 'deg'); b.gmAng = ang;
      b.querySelector('.pj-pop').style.setProperty('--i', at.pos);
    });
    group = Math.min(group, n - 1); buildDots(); mark(); enter(false);
  }
  function fitShared(availW) {
    svcScale(availW);
    var V = wheelVars(), best = null;
    FIXEDS = false; HUBFIX = V.logo;
    var rr = right.getBoundingClientRect(), cx = rr.left + rr.width / 2, nav = document.querySelector('nav a[href="index.html"]');
    var limit = 2 * Math.min(nav.getBoundingClientRect().left - cx, cx - ads.getBoundingClientRect().right) - 4;
    var mid = 0;                                                // partners: מרכז הגלגל זז מעט כשצריך — למרכז הרווח שבין הנגן לעמודת הניווט
    if (PT) { mid = (nav.getBoundingClientRect().left + ads.getBoundingClientRect().right) / 2 - cx; }
    var curved = !!window.GMArcLabel && !!window.GMSvcFit;      // כמו ב-services: תוויות מעוגלות בכל מסך דסקטופ
    var pick = function (d) {                                    // רוחב התווית (em): השם לא נחתך, נכנס ברוחב, והגלגל הכי נמוך
      if (curved) { return arcGeo(d, V.logo, 15); }                // התווית 15px כמו ב-services (GMArcLabel)
      best = null;
      [5, 6, 7, 8, 9, 11].forEach(function (em) {
        var base = { d: d, fs: V.label, gap: Math.max(3, V.circle * 0.075), em: em }, g = measureAt(1, base);
        var cut = nodes.some(function (b) { var n = b.querySelector('.pj-name'); return n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1; });
        var score = (cut ? 1e7 : 0) + (g.ww > availW ? 1e5 + g.ww * 10 : 0) + g.wh;
        if (!best || score < best.score) { best = { score: score, base: base }; }
      });
      return measureAt(1, best.base);
    };
    /* בדיוק הגדלים של services (בלי מכפיל). רק כשפיזית אין מקום בין הנגן לעמודת הניווט (מסך צר) — מקטינים, כדי שלא תהיה חפיפה */
    var g, k = 1, limit0 = limit;
    var solvePt = function () {                                  // partners (שמות ארוכים): קודם מהדקים את הטבעת, אחר כך את כל הרווח; במסך צר מדי — מקטינים הכול ביחד, כולל התווית
      var g = pick(V.circle), k = 1;
      wheel.gmDx = 0; limit = limit0;
      for (var sep = 9; g.ww > limit && sep >= 3; sep--) { g = arcGeo(V.circle, V.logo, 15, sep); }
      if (g.ww > limit) { wheel.gmDx = mid; limit += 2 * Math.abs(mid); }
      while (g.ww > limit && k > 0.5) { k -= 0.01; g = arcGeo(V.circle * k, V.logo * k, 15 * k, 3); }
      return { g: g, k: k };
    };
    wheel.gmDx = 0;
    if (PT && curved) {                                          // partners: הגלגל חייב להיכנס בין גלולת הכותרת (+16) לתחתית הגלולות שמתחת לנגן — אם לא, פחות עיגולים בטבעת (יותר קבוצות)
      var avail = ads.getBoundingClientRect().bottom + 16 + 25 - 16 - 34 - (eyebrowBottom() + 18), best2 = null;   // מתחת לעיגול התחתון: 16px + שורת הפקדים (34)
      [10, 6, 5, 4].some(function (cap) {
        ptMax = cap; var r = solvePt();
        if (r.g.wh > avail) { return false; }
        if (!best2 || r.k > best2.k) { best2 = { cap: cap, k: r.k }; }
        return r.k === 1;
      });
      ptMax = best2 ? best2.cap : 6;
      var res = solvePt(); g = res.g; k = res.k;
      if (g.wh > avail && k === 1) { g = arcGeo(V.circle, V.logo, 15, 3); }   // מסך נמוך מאוד: טבעת מהודקת (התוויות 3px מהלוגו / מהשכנים)
      regroup();
    } else { g = pick(V.circle); }
    while (!PT && g.ww > limit && k > 0.5) { k -= 0.01; g = curved ? arcGeo(V.circle * k, V.logo * k, 15) : measureAt(k, best.base); }   // מעוגל: התווית נשארת 15px
    wheel.classList.toggle('pj-radial', curved);
    ['R', 'ww', 'wh', 'cy', 'hub'].forEach(function (n) { wheel.style.setProperty('--' + n, g[n] + 'px'); });
    wheel.style.setProperty('--ratio', 1);
    wheel.setAttribute('data-k', k.toFixed(3));
  }
  function fitWheel(availW, availH, dSvc, fsSvc) {
    if (secTabs || IP || PT) { wheel.classList.remove('pj-radial'); }  // projects / in-progress / partners: מובייל / מסך צר — תוויות ישרות
    var big = isFinite(availH);                                 /* projects / in-progress / חטיבה — דסקטופ */
    
    var d0 = big ? 84 : dSvc, f0 = big ? 15 : fsSvc, g;   // מקטינים ביחס אחיד רק אם לא נכנס
    HUBK = big ? 130 / 84 : 112 / 66;
    HUBFIX = 0;
    var WV = null, FIXED = false;
    if (big && DIV) { WV = wheelVars(); d0 = WV.circle; f0 = WV.label; HUBK = WV.logo / WV.circle; HUBFIX = WV.logo; FIXED = window.innerWidth >= 1280; }
    FIXEDS = FIXED;       /* עמודי חטיבה (דסקטופ): הגדלים האחידים מ-css/style.css (1920×1080: עיגול 92 / תווית 15 / לוגו 130 / R 229) */
    if (big && (secTabs || IP || PT)) { fitShared(availW); return; } // projects + in-progress + partners: בדיוק הגדלים של services.html, בלי הקטנה — רק הרדיוס גדל
    var fits = function (x) { return x.ww <= availW && (!isFinite(availH) || x.wh <= availH); };
    var best = null;
    (GRP ? [8, 9, 11] : [5, 7, 9]).forEach(function (em) {   // partners: שמות ארוכים — תוויות רחבות יותר, בלי "…"
      var base = { d: d0, fs: f0, gap: Math.max(3, d0 * 0.075), em: em }, lo = 0.3, hi = 1;
      if (fits(measureAt(1, base))) { lo = 1; } else { for (var i = 0; i < 14; i++) { var mid = (lo + hi) / 2; if (fits(measureAt(mid, base))) { lo = mid; } else { hi = mid; } } }
      if (!best || lo > best.lo + 0.002) { best = { lo: lo, base: base }; }
    });
    var lo = best.lo;
    g = measureAt(lo, best.base);
    if (DIV) {                                                   // טבעת קבועה (לא מסתובבת): הגדול ביותר שנכנס, לפי הגיאומטריה הקבועה
      var sb = null;
      if (FIXED) {                                               // דסקטופ ≥1280: 96 / 15 / לוגו 150; אם לא נכנס בקופסה — הכול יורד יחד במקדם המינימלי הנדרש (עד .7)
        var KMIN = 0.7, bk = null;
        var clipped = function () { return false; };
        [8, 9, 11, 13, 15].forEach(function (em) {
          if (bk && bk.k >= 1) { return; }
          var base = { d: d0, fs: f0, gap: 6, em: em }, r = staticMin(1, base, availW, availH), k = 1;
          if (!r) {
            r = staticMin(KMIN, base, availW, availH);
            if (!r) { return; }
            var lo2 = KMIN, hi2 = 1; k = KMIN;
            for (var it = 0; it < 8; it++) { var md = (lo2 + hi2) / 2, rm = staticMin(md, base, availW, availH); if (rm) { lo2 = md; r = rm; k = md; } else { hi2 = md; } }
          }
          measureAt(k, base);
          if (clipped()) { return; }                             // שם נחתך (יותר משתי שורות) — מנסים רוחב תווית גדול יותר
          if (!bk || k > bk.k + 0.002) { bk = { k: k, base: base, R: r.R, E: r.E, gapA: r.gapA }; }
        });
        if (!bk) {
          var b8 = { d: d0, fs: f0, gap: 6, em: 11 }, rf = staticMin(KMIN, b8, Infinity, Infinity, 0, true);
          if (rf) { bk = { k: KMIN, base: b8, R: rf.R, E: rf.E, gapA: rf.gapA }; }
        }
        if (bk) { sb = { lo: bk.k, base: bk.base, R: bk.R, E: bk.E, gapA: bk.gapA }; }
      }
      if (!sb && WV && WV.r > 0) {                                      // רדיוס אחיד: אותו R בכל העמודים; אם הוא לא תקין (חפיפה) — נופלים לחיפוש הישן
        [8, 9, 11].some(function (em) {
          var base = { d: d0, fs: f0, gap: Math.max(3, d0 * 0.075), em: em }, r = staticMin(1, base, availW, availH, WV.r);
          if (r) { sb = { lo: 1, base: base, R: r.R, E: r.E }; return true; }
          return false;
        });
      }
      if (!sb) { sb = staticBest(d0, f0, availW, availH); }
      if (sb) { lo = sb.lo; g = measureAt(lo, sb.base); g.R = sb.R; g.E = sb.E; g.gapA = sb.gapA; }
    }
    if (DIV) { g = staticRing(g); }
    wheel.style.setProperty('--ratio', 1);
    wheel.style.setProperty('--R', g.R + 'px');
    wheel.style.setProperty('--ww', g.ww + 'px');
    wheel.style.setProperty('--wh', g.wh + 'px');
    wheel.style.setProperty('--cy', g.cy + 'px');
    wheel.style.setProperty('--hub', g.hub + 'px');
    wheel.setAttribute('data-k', lo.toFixed(3));
    if (DIV) { geo = g; drawArcs(); }
  }

  /* ---------- עמוד חטיבה: טבעת קבועה + חצים (js/services-layout.js → GMSvcArcs) ---------- */
  var geo = null, arcKey = '', arcs = null;
  if (DIV) {
    arcs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arcs.setAttribute('class', 'svc-arcs'); arcs.setAttribute('aria-hidden', 'true'); arcs.setAttribute('focusable', 'false');
    wheel.insertBefore(arcs, wheel.firstChild);
  }
  // אותם גדלים (עיגול / תווית / לוגו); הטבעת לא מסתובבת, אז נמדד המצב הקבוע. עגולה כשיש מקום לכל החצים,
  // ואם לא (7 שירותים) — הופכת לאליפסה עדינה (דסקטופ: לרוחב; מובייל: לגובה), והעיגולים במרווחי קשת שווים.
  var MINARC = 26;                                           // אורך מינימלי (px) לחץ שנראה כמו חץ
  function ringAngles(n) {                                   // זוויות (מעלות מלמעלה, נגד כיוון השעון): הראשון ב-12, צעד 360/n — מעגל מושלם
    var out = [];
    for (var i = 0; i < n; i++) { out.push(-360 / n * i); }
    return out;
  }
  function groupLists() {
    var out = [];
    nodes.forEach(function (b, i) { var g = slot(i, nodes.length).g; (out[g] = out[g] || []).push(b); });
    return out;
  }
  function shapesOf(list, angs, g, E) {                           // החצים נגזרים מהעיגולים בלבד (סימטריה מלאה); התוויות נבדקות ב-staticMin
    return list.map(function (b, i) {
      var a = angs[i] * Math.PI / 180, x = g.ww / 2 + g.Rx * Math.sin(a), y = g.cy - g.R * Math.cos(a);
      return { c: { x: x, y: y, r: g.d / 2 * 1.06 + (E || 0) }, r: { l: -1e6, t: -1e6, r: -1e6 + 1, b: -1e6 + 1 } };
    });
  }
  function ringAt(d, gap, hub, A, B) {
    var x = A + 8, y0 = -B - 8, y1 = B + 8, lists = groupLists(), angs = lists.map(function (l) { return ringAngles(l.length, A, B); });
    lists.forEach(function (list, k) {
      list.forEach(function (b, i) {
        var n = b.querySelector('.pj-name'), a = angs[k][i] * Math.PI / 180, px = A * Math.sin(a), py = -B * Math.cos(a);
        if (FIXEDS) { return; }
        x = Math.max(x, Math.abs(px) + Math.max(d * 1.06, n.offsetWidth) / 2);
        y0 = Math.min(y0, py - d * 0.53); y1 = Math.max(y1, py + d / 2 + gap + n.offsetHeight);
      });
    });
    if (FIXEDS) {                                              // דסקטופ: הקופסה כוללת את העיגולים ואת התוויות המעוגלות
      lists.forEach(function (list, k) {
        list.forEach(function (b, i) {
          var a = angs[k][i] * Math.PI / 180, px = A * Math.sin(a), py = -B * Math.cos(a);
          x = Math.max(x, Math.abs(px) + d * 0.53); y0 = Math.min(y0, py - d * 0.53); y1 = Math.max(y1, py + d * 0.53);
          (b.gmArc ? b.gmArc.pts : []).forEach(function (q) { x = Math.max(x, Math.abs(px + q[0]) + 2); y0 = Math.min(y0, py + q[1] - 2); y1 = Math.max(y1, py + q[1] + 2); });
        });
      });
    }
    return { d: d, R: B, Rx: A, hub: hub, ww: 2 * x + 2, wh: y1 - y0 + 2, cy: -y0 + 1, gap: gap, angs: angs };
  }
  function staticRing(g) {                                   // מעגל מושלם: R מ-staticBest; כל מרכזי העיגולים על מעגל אחד סביב מרכז הלוגו
    var gap = parseFloat(wheel.style.getPropertyValue('--tg')) || 4, R = g.R, best = ringAt(g.d, gap, g.hub, R, R);
    best.E = g.E || []; best.gapA = g.gapA;
    groupLists().forEach(function (list, k) {
      list.forEach(function (b, i) {
        var a = best.angs[k][i] * Math.PI / 180;
        b.gmAng = best.angs[k][i];
        b.style.setProperty('--px', (R * Math.sin(a)).toFixed(2) + 'px');
        b.style.setProperty('--py', (-R * Math.cos(a)).toFixed(2) + 'px');
        if (FIXEDS && b.gmArc) {
          b.style.setProperty('--lx', '0px'); b.style.setProperty('--ly', b.gmArc.cyOff.toFixed(2) + 'px');
        } else { b.style.removeProperty('--lx'); b.style.removeProperty('--ly'); }
      });
    });
    wheel.classList.toggle('pj-radial', !!FIXEDS);
    return best;
  }
  function drawArcs() {
    if (!DIV || !geo || !window.GMSvcArcs) { return; }
    var list = groupLists()[shown] || [];
    var angs = list.map(function (b) { return b.gmAng; }), shapes = shapesOf(list, angs, geo, (geo.E || [])[shown]);
    var key = JSON.stringify([geo.ww, geo.wh, geo.R, geo.Rx, shapes, FIXEDS, geo.gapA]);
    if (key === arcKey) { return; }                             // אותה גיאומטריה — לא בונים מחדש (שלא יקטע אנימציה)
    arcKey = key;
    arcs.setAttribute('viewBox', '0 0 ' + geo.ww + ' ' + geo.wh);
    wheel.style.setProperty('--n', shapes.length);
    window.GMSvcArcs(arcs, shapes, geo.ww / 2, geo.cy, geo.R, angs.map(function (a) { return a - 90; }), geo.Rx, FIXEDS ? { r: geo.d / 2, gap: geo.gapA || 30 } : null);
    markActive();
  }
  var shown = 0, active = -1, started = false, tick = 0;
  var litT = 0, litFor = -2;
  function setLit(t) { nodes.forEach(function (b) { b.classList.toggle('is-lit', b === t); }); }
  function litSweep() {                                          // הסוויפ (1.7s) הגיע לעיגול הבא — התווית שלו נדלקת בירוק עד שהסוויפ מגיע לעיגול שאחריו; ריחוף: רק העיגול שמעליו
    var hov = wheel.querySelector('.pj-node:hover, .pj-node:focus-within');
    if (hov || active < 0) { clearTimeout(litT); litFor = -2; setLit(null); return; }
    if (active === litFor) { return; }
    litFor = active; clearTimeout(litT);
    litT = setTimeout(function () {
      if (wheel.querySelector('.pj-node:hover, .pj-node:focus-within')) { return; }
      var list = nodes.filter(function (b, i) { return slot(i, nodes.length).g === shown; });
      if (list.length) { setLit(list[(active + 1) % list.length]); }
    }, 1700);
  }
  function markActive() {
    if (!DIV) { return; }
    litSweep();
    var k = 0;
    nodes.forEach(function (b, i) {
      var mine = slot(i, nodes.length).g === shown;
      b.classList.toggle('is-active', mine && k === active);
      if (mine) { k++; }
    });
    Array.prototype.forEach.call(arcs.querySelectorAll('[data-k]'), function (e) { e.classList.toggle('is-hot', +e.getAttribute('data-k') === active); });
  }

  /* ---------- פריסה: מובייל = אחד מתחת לשני; דסקטופ = שני חצאים סביב מרכז העמוד ---------- */
  function fitTitle(title, w) {
    title.style.removeProperty('font-size');
    var fs = parseFloat(getComputedStyle(title).fontSize);
    for (var i = 0; i < 80 && title.scrollWidth > w + 0.5 && fs > 9; i++) { fs -= 0.5; title.style.setProperty('font-size', fs + 'px', 'important'); }
  }
  function fitRow(row) {                                       // שתי הגלולות בשורה אחת ברוחב הנגן: אם לא נכנסות — מקטינים מעט ריפוד, ואז גופן
    var chips = Array.prototype.slice.call(row.children);
    row.style.setProperty('flex-wrap', 'nowrap'); row.style.setProperty('gap', '8px');
    chips.forEach(function (c) { c.style.setProperty('flex', 'none'); c.style.setProperty('white-space', 'nowrap'); });
    var fs = parseFloat(getComputedStyle(chips[0]).fontSize), pad = parseFloat(getComputedStyle(chips[0]).paddingLeft);
    while (row.scrollWidth > row.clientWidth + 0.5 && (pad > 6 || fs > 9)) {
      if (pad > 6) { pad -= 1; } else { fs -= 0.25; }
      chips.forEach(function (c) { c.style.setProperty('padding-inline', pad + 'px', 'important'); c.style.setProperty('font-size', fs + 'px', 'important'); });
    }
  }
  function fitHead(head, w) {                                   // עמודי חטיבה: "שם – סלוגן" בשורה אחת; אם לא נכנס — מקטינים רק את הגופן
    var els = Array.prototype.slice.call(head.querySelectorAll('.section-title, .division-slogan'));
    els.forEach(function (e) { e.style.removeProperty('font-size'); });
    var base = els.map(function (e) { return parseFloat(getComputedStyle(e).fontSize); });
    var gap = parseFloat(getComputedStyle(head).columnGap) || 0;
    var total = function () { return els.reduce(function (s, e) { return s + e.getBoundingClientRect().width; }, 0) + gap * (els.length - 1); };
    for (var k = 1; k > 0.4 && total() > w + 0.5; k -= 0.02) {
      els.forEach(function (e, i) { e.style.setProperty('font-size', (base[i] * k).toFixed(2) + 'px', 'important'); });
    }
  }
  /* שורת הכותרת בעמודי חטיבה: [השירותים שלנו] ← [שם החטיבה] במרכז מעל הגלגל, וכפתור "חזרה" בקצה השמאלי של אותה שורה */
  var crumb = null, greenBack = null, gbHome = null;
  if (DIV && right.querySelector('.pj-actions a[href="contact.html"]')) { right.querySelector('.pj-actions a[href="contact.html"]').remove(); }   // כפתור "שירות לקוחות" מתחת לנגן הוסר
  function ensureCrumb(eb, h1) {
    if (crumb) { return crumb; }
    var mk = function (tag, cls, key, html) { var e = document.createElement(tag); e.className = cls; if (key) { e.setAttribute('data-i18n', key); } e.innerHTML = html; return e; };
    crumb = document.createElement('div'); crumb.className = 'pj-crumb'; crumb.setAttribute('role', 'navigation'); crumb.setAttribute('data-i18n-aria', 'crumb_aria'); crumb.setAttribute('aria-label', 'מיקום באתר');
    var p1 = mk('a', 'section-eyebrow page-eyebrow pj-crumb__pill', eb.getAttribute('data-i18n'), eb.innerHTML); p1.href = 'services.html';
    var ar = mk('span', 'pj-crumb__arrow', '', '<svg viewBox="0 0 28 24" width="34" height="28" focusable="false"><path d="M25 12H5M12 4.5L4.5 12 12 19.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'); ar.setAttribute('aria-hidden', 'true');
    var p2 = mk('span', 'section-eyebrow page-eyebrow pj-crumb__pill is-current', h1.getAttribute('data-i18n'), h1.innerHTML); p2.setAttribute('aria-current', 'page');
    crumb.appendChild(p1); crumb.appendChild(ar); crumb.appendChild(p2);
    var gb = actions && actions.querySelector('a[href="services.html"]'); gbHome = gb && gb.nextSibling;
    stage.appendChild(crumb); greenBack = gb;
    return crumb;
  }
  function placeHead(head, W) {
    var eb = (stage.closest('section') || document).querySelector('.page-eyebrow'), h1 = head.querySelector('.section-title');
    if (!eb || !h1 || !eb.getBoundingClientRect().width) { fitHead(head, W); return false; }
    ensureCrumb(eb, h1);
    var sr = stage.getBoundingClientRect(), pr = eb.getBoundingClientRect(), br = box.getBoundingClientRect();
    eb.classList.add('pj-eb-off'); head.classList.add('pj-head-sr');
    crumb.hidden = false;
    if (greenBack) { greenBack.classList.add('pj-crumb__back'); crumb.appendChild(greenBack); }
    crumb.style.color = getComputedStyle(eb).color;
    var oy = 0, oe = eb; while (oe) { oy += oe.offsetTop; oe = oe.offsetParent; }      // מיקום בלי טרנספורמים (אנימציית הופעה של הגלולה לא מזיזה את השורה)
    var cy = oy + eb.offsetHeight / 2 - (window.pageYOffset + sr.top);
    crumb.style.removeProperty('translate'); crumb.style.setProperty('left', ((br.left + br.right) / 2 - sr.left) + 'px'); crumb.style.setProperty('top', cy + 'px');
    return true;
  }
  function alignCrumb() {                                       // מרכז הגלולה "השירותים שלנו" בדיוק מעל מרכז העיגול העליון של הגלגל; שאר השורה ממשיכה שמאלה
    if (!crumb || crumb.hidden || document.documentElement.dir === 'ltr') { return; }
    var pill = crumb.firstChild, top = null;
    (groupLists()[shown] || []).forEach(function (b) { var c = b.querySelector('.gm-circle'), r = c && c.getBoundingClientRect(); if (r && r.width && (!top || r.top < top.top)) { top = r; } });
    if (!top) { return; }
    crumb.style.translate = '0 -50%';
    crumb.style.left = (top.left + top.width / 2 - stage.getBoundingClientRect().left - pill.offsetLeft - pill.offsetWidth / 2) + 'px';
  }
  var actions = DIV && right.querySelector('.pj-actions'), actionsHome = actions && actions.nextSibling;
  /* עמוד חטיבה: פקדי הקבוצות (‹ › / נקודות / מונה) בשורת הגלולות — משמאל ל"חזרה לכל השירותים" (16px); אין מקום — אחרי הגלולה הירוקה של החטיבה */
  var divCtl = DIV && right.querySelector('.pj-groups');
  function placeCtl() {
    if (!divCtl || divCtl.hidden || !crumb || crumb.hidden) { return; }
    var cur = crumb.querySelector('.pj-crumb__pill.is-current');
    var h = parseFloat(getComputedStyle(cur, '::after').height) || (greenBack ? greenBack.offsetHeight : 34);
    divCtl.style.setProperty('--ctl-h', h + 'px');
    divCtl.classList.add('pj-groups--crumb');
    crumb.appendChild(divCtl);
    var fits = function () {
      var c = divCtl.getBoundingClientRect(), hit = c.left < 8 || c.right > window.innerWidth - 8;
      Array.prototype.forEach.call(document.querySelectorAll('.main-nav a, #langBtn, .header-side'), function (e) {
        var r = e.getBoundingClientRect();
        if (r.width && c.left < r.right + 8 && c.right > r.left - 8 && c.top < r.bottom && c.bottom > r.top) { hit = true; }
      });
      return !hit;
    };
    if (!fits()) {
      divCtl.classList.remove('pj-groups--crumb'); divCtl.classList.add('pj-groups--inline');
      crumb.insertBefore(divCtl, cur.nextSibling);
      alignCrumb();
    }
  }
  function centerTitle() {                                     // partners / projects / in-progress: גלולת הכותרת באותה שורה, מרכזה בדיוק מעל מרכז הגלגל
    var eb = (stage.closest('section') || document).querySelector('.page-eyebrow');
    if (!eb) { return; }
    var er = eb.getBoundingClientRect(), hr = wheel.querySelector('.pj-hub').getBoundingClientRect();
    eb.style.setProperty('translate', (hr.left + hr.width / 2 - (er.left + er.right) / 2).toFixed(1) + 'px 0');
  }
  function reset() {
    if (PT || IP || secTabs) {                                  // קודם מחזירים את הגלולה למקומה: מרכזה קובע את חלוקת שני החצאים
      var eb2 = (stage.closest('section') || document).querySelector('.page-eyebrow'); if (eb2) { eb2.style.removeProperty('translate'); }
    }
    if (divCtl) {
      divCtl.classList.remove('pj-groups--crumb', 'pj-groups--inline'); divCtl.style.removeProperty('--ctl-h');
      if (divCtl.parentNode !== right) { right.insertBefore(divCtl, box.nextSibling); }
    }
    if (actions && actions.parentNode !== right) { right.insertBefore(actions, actionsHome && actionsHome.parentNode === right ? actionsHome : null); }
    if (actions) { ['left', 'top', 'width'].forEach(function (p) { actions.style.removeProperty(p); }); }
    var ctl0 = GRP && right.querySelector('.pj-groups');
    if (ctl0) { ['position', 'left', 'width', 'top'].forEach(function (p) { ctl0.style.removeProperty(p); }); }
    if (DIV) { Array.prototype.forEach.call(right.querySelectorAll('.pj-head .section-title, .pj-head .division-slogan, .pj-head .division-extra'), function (e) { e.style.removeProperty('font-size'); }); var hd = right.querySelector('.pj-head'); if (hd) { ['position', 'left', 'width', 'top', 'margin'].forEach(function (p) { hd.style.removeProperty(p); }); } }
    stage.classList.remove('pj-abs');
    if (crumb) { crumb.hidden = true; if (greenBack && actions && greenBack.parentNode !== actions) { greenBack.classList.remove('pj-crumb__back'); actions.insertBefore(greenBack, gbHome && gbHome.parentNode === actions ? gbHome : null); } var eb0 = (stage.closest('section') || document).querySelector('.page-eyebrow'); if (eb0) { eb0.classList.remove('pj-eb-off'); } var hd0 = right.querySelector('.pj-head'); if (hd0) { hd0.classList.remove('pj-head-sr'); } }
    [ads, right].forEach(function (e) { if (e) { ['left', 'top', 'width', 'height'].forEach(function (p) { e.style.removeProperty(p); }); } });
    box.style.removeProperty('height');
    var t = right.querySelector('.section-title');
    if (PT) {
      box.style.removeProperty('translate');
      if (GAL) {
        panel.style.removeProperty('bottom');
        var gt0 = right.querySelector('.section-title'); ['position', 'left', 'top', 'width', 'white-space', 'font-size'].forEach(function (p) { gt0.style.removeProperty(p); });
      }
      var br0 = right.querySelector('.badges-row');
      if (br0) { ['position', 'left', 'top', 'width', 'flex-wrap', 'gap'].forEach(function (p) { br0.style.removeProperty(p); }); Array.prototype.forEach.call(br0.children, function (c) { ['flex', 'white-space', 'font-size', 'padding-inline'].forEach(function (p) { c.style.removeProperty(p); }); }); }
    }
    if (secTabs || IP) { box.style.removeProperty('translate'); if (t) { ['position', 'left', 'top', 'margin'].forEach(function (p) { t.style.removeProperty(p); }); } }
    if (secTabs) { secTabs.style.removeProperty('left'); secTabs.style.removeProperty('width'); }
    if (t) { t.style.removeProperty('font-size'); t.style.removeProperty('width'); }
  }
  function layout() {
    var sc = (secTabs || IP || PT) && stage.closest('.page-scroll'), scY = sc ? sc.scrollTop : 0;   // reset() מקצר את התוכן לרגע — שומרים את מיקום הגלילה
    reset();
    var title = right.querySelector('.section-title');
    var gapY = 6, headUp = false;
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
    var ra = lrect(a), rb = lrect(b), rh = lrect(h);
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
    if (DIV) {
      var head = right.querySelector('.pj-head');
      if (head) { headUp = placeHead(head, W); }
      if (actions) {                                            // הכפתורים: מרכז החצי השמאלי, 20px מתחת לנגן
        stage.appendChild(actions);
        actions.style.setProperty('left', (L + SIDE - sr.left) + 'px');
        actions.style.setProperty('width', (C - MID - (L + SIDE)) + 'px');
        actions.style.setProperty('top', (top - sr.top + H + 20) + 'px');
      }
    } else if (title) { title.style.setProperty('width', W + 'px'); fitTitle(title, W); }
    var moreH = moreBtn && !moreBtn.hidden ? moreBtn.getBoundingClientRect().height + gapY : 0;
    var titleH = DIV ? (right.querySelector('.pj-head') || title).getBoundingClientRect().height : title ? title.getBoundingClientRect().height : 0;
    // projects: הגלגל 24px מתחת לכותרת; in-progress: אותה חלוקת שטח כמו קודם (30px + רווחים)
    var availH = IP ? H - titleH - 30 - 2 * gapY - moreH - 14 : H - titleH - 24;
    var ctl = GRP && !(DIV && headUp) ? right.querySelector('.pj-groups') : null;   // בעמוד חטיבה עם שורת גלולות — הפקדים עוברים אליה (placeCtl)
    if (ctl && !ctl.hidden) {                                   // שורת הפקדים: מרכזה על קו מרכז הכפתורים (או 20px מתחת לנגן, בגובה כפתור 38px)
      var ar = actions && actions.parentNode === stage ? actions.getBoundingClientRect() : null;
      var cy = ar && ar.height ? ar.top + ar.height / 2 : top + H + 20 + 19;
      ctl.style.setProperty('position', 'absolute'); ctl.style.setProperty('left', '0'); ctl.style.setProperty('width', '100%');
      ctl.style.setProperty('top', (cy - top - ctl.offsetHeight / 2) + 'px');
    }
    if (GRP) {                                                  // מורידים את כל מה שמעל ומתחת לגלגל (גלולות / כותרת, פקדים, כפתורים)
      var others = Array.prototype.filter.call(right.children, function (c) { return c !== box && !c.hidden && c !== panel && !c.classList.contains('pj-groups'); });   // עמוד חטיבה: שורת הפקדים (‹ › / נקודות / מונה) יושבת מתחת לנגן, מרכזה על קו מרכז הכפתורים הירוקים (או 20px מתחת לנגן); הגלגל לא מקטין בגללה
      availH = H - others.reduce(function (s, c) { return s + c.offsetHeight; }, 0) - (others.length + 1) * gapY;
    }
    if (secTabs) {   // הגלולות: 60px מתחת לתחתית הנגן (פחות — אם אין גובה במסך); לא תופסות מקום מהגלגל. נשברו לשתי שורות — מצופפים
      secTabs.classList.remove('is-tight');
      if (secTabs.offsetHeight > 40) { secTabs.classList.add('is-tight'); }
      var under = Math.max(8, Math.min(60, window.innerHeight - (top + H) - secTabs.offsetHeight - 8));
      secTabs.style.setProperty('top', (H + under) + 'px');
    }
    if (DIV && headUp) { availH = H - 6; }                      // הכותרת בשורת הגלולה: הגלגל מתחיל בקו העליון של גלולות הניווט
    if (box) { box.style.removeProperty('translate'); }
    if (DIV && window.innerWidth >= 1280) { availH += Math.max(0, window.innerHeight - (top + H) - (headUp ? 24 : 76)); }   // הגלגל גדל מטה עד 76px מתחתית החלון (שורת הפקדים)
    var dSvc = 0.177 * (H - (title ? title.getBoundingClientRect().height : 0) - 12);   // = עיגול החטיבה ב-services.html במסך הזה
    if (DIV) { availH -= 16; }                                  // 16px מתחת לכותרת + 6px זוהר החצים
    fitWheel(W - 12, availH, dSvc, Math.max(11, Math.min(22, dSvc * 0.1583)));
    if (DIV && headUp && FIXEDS) {                              // קצה האות העליון של התווית העליונה על קו הקצה העליון של גלולת "דף הבית" (±2px)
      var gt = 1e9;
      nodes.forEach(function (nb) {
        var ci = nb.querySelector('.pj-in'), cr = ci && ci.getBoundingClientRect();
        if (!nb.gmArc || !cr || !cr.height) { return; }
        gt = Math.min(gt, cr.top + cr.height / 2 - (nb.gmArc.ro - 0.27 * nb.gmArc.size));
      });
      if (gt < 1e8 && box) { box.style.setProperty('translate', '0 ' + (top - gt).toFixed(1) + 'px'); }
    }
    if (ctl && !ctl.hidden && FIXEDS) {                         // הגלגל גבוה (גדלים קבועים): שורת הפקדים יורדת עד 20px מתחתיו
      var wb = wheel.getBoundingClientRect().bottom, cr = ctl.getBoundingClientRect(), op = ctl.offsetParent ? ctl.offsetParent.getBoundingClientRect() : { top: 0 };
      if (cr.top < wb + 20) { ctl.style.setProperty('top', (wb + 20 - op.top) + 'px'); }
    }
    if (DIV && headUp) { alignCrumb(); placeCtl(); }
    var row = PT && right.querySelector(GAL ? '.section-title' : '.badges-row');
    if (row) {                                                  // partners: הגלגל בקו העליון של "דף הבית"; שתי הגלולות מתחת לנגן, ברוחבו; הפקדים מתחת לגלגל
      var pr0 = right.getBoundingClientRect(), pa0 = ads.getBoundingClientRect();
      row.style.setProperty('position', 'absolute'); row.style.setProperty('left', (pa0.left - pr0.left) + 'px'); row.style.setProperty('width', pa0.width + 'px');
      row.style.setProperty('top', (pa0.bottom - pr0.top + 16) + 'px');
      if (GAL) {
        row.style.setProperty('white-space', 'nowrap'); fitTitle(row, pa0.width);
        panel.style.setProperty('bottom', -(16 + row.offsetHeight) + 'px');   // החלון: מהקו העליון עד תחתית המשפט שמתחת לנגן
      } else { fitRow(row); }
      box.style.setProperty('translate', (wheel.gmDx || 0).toFixed(1) + 'px ' + (eyebrowBottom() + 18 - wheel.getBoundingClientRect().top).toFixed(1) + 'px');
      centerTitle();
      var low0 = Math.max(row.getBoundingClientRect().bottom, wheel.getBoundingClientRect().bottom - 1);
      if (ctl && !ctl.hidden) {                                 // הפקדים בקו הגלולות, בקצה הימני של החצי (ליד עמודת הניווט) — לצד העיגול התחתון ולא עליו
        var h1 = wheel.querySelector('.pj-hub').getBoundingClientRect();
        var low1 = h1.top + h1.height / 2 + parseFloat(wheel.style.getPropertyValue('--R')) + nodes[0].querySelector('.gm-circle').offsetWidth / 2;   // תחתית העיגול התחתון בכל זווית סיבוב
        ctl.style.setProperty('width', 'max-content'); ctl.style.setProperty('left', (h1.left + h1.width / 2 - ctl.offsetWidth / 2 - pr0.left) + 'px');
        ctl.style.setProperty('top', (low1 + 16 - pr0.top) + 'px');
        low0 = Math.max(low0, ctl.getBoundingClientRect().bottom);
      }
      if (sc) {                                                 // מסך נמוך: משהו מתחת לקו המסך — מאפשרים גלילה בתוך אזור התוכן
        sc.classList.remove('pj-tall');
        if (low0 + sc.scrollTop > window.innerHeight - 4) { sc.classList.add('pj-tall'); sc.scrollTop = scY; }
      }
    }
    if ((secTabs || IP) && title) {                             // projects + in-progress: הגלגל בקו העליון של "דף הבית"; הכותרת וגלולות המגזר מתחת לנגן הפרסומות, ברוחבו
      title.style.setProperty('position', 'absolute'); title.style.setProperty('margin', '0', 'important');
      box.style.setProperty('translate', '0 ' + (top - wheel.getBoundingClientRect().top).toFixed(1) + 'px');
      centerTitle();
      var rr = right.getBoundingClientRect(), ar2 = ads.getBoundingClientRect(), x = ar2.left - rr.left, tt = ar2.bottom - rr.top + 16;
      title.style.setProperty('left', x + 'px'); title.style.setProperty('width', ar2.width + 'px'); fitTitle(title, ar2.width);
      title.style.setProperty('top', tt + 'px');
      if (secTabs) {
        secTabs.style.setProperty('left', x + 'px'); secTabs.style.setProperty('width', ar2.width + 'px');
        secTabs.classList.remove('is-tight');
        if (secTabs.offsetHeight > 40) { secTabs.classList.add('is-tight'); }   // לא נכנס בשורה אחת ברוחב הנגן — מצמצמים מעט ריפוד וגופן
        secTabs.style.setProperty('top', (tt + title.offsetHeight + 12) + 'px');
      }
      if (sc) {                                                 // מסך נמוך: משהו מתחת לקו המסך — מאפשרים גלילה בתוך אזור התוכן
        sc.classList.remove('pj-tall');
        var low = Math.max((secTabs || title).getBoundingClientRect().bottom, wheel.getBoundingClientRect().bottom - 1);
        if (low + sc.scrollTop > window.innerHeight - 4) { sc.classList.add('pj-tall'); sc.scrollTop = scY; }
      }
    }
  }

  /* ---------- חלון הפרויקטים של קטגוריה ---------- */
  var q = function (s) { return panel && panel.querySelector(s); };            // ב-partners אין חלון קטגוריה (נפתח חלון השותף)
  var pTitle = q('.pj-panel__title'), pGrid = q('.pj-panel__grid'), pClose = q('.pj-panel__close');
  /* projects.html: בראש החלון — שורת "הפרויקטים שלנו ← שם הקטגוריה", אותם רכיבים ועיצוב כמו בעמודי החטיבה (.pj-crumb) */
  var panelCrumb = null;
  function fillCrumb(name) {
    var eb = (stage.closest('section') || document).querySelector('.page-eyebrow'), head = panel.querySelector('.pj-panel__head');
    if (!eb || !head) { return; }
    if (!panelCrumb) {
      panelCrumb = el('div', 'pj-crumb'); panelCrumb.setAttribute('role', 'navigation'); panelCrumb.setAttribute('data-i18n-aria', 'crumb_aria');
      var p1 = el('a', 'section-eyebrow page-eyebrow pj-crumb__pill'); p1.href = GAL ? 'gallery.html' : 'projects.html'; p1.setAttribute('data-i18n', GAL ? 'gal_title' : 'proj_eyebrow');
      p1.addEventListener('click', function (e) { e.preventDefault(); closePanel(); });
      var ar = el('span', 'pj-crumb__arrow'); ar.setAttribute('aria-hidden', 'true');
      ar.innerHTML = '<svg viewBox="0 0 28 24" width="34" height="28" focusable="false"><path d="M25 12H5M12 4.5L4.5 12 12 19.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      var p2 = el('span', 'section-eyebrow page-eyebrow pj-crumb__pill is-current'); p2.setAttribute('aria-current', 'page');
      panelCrumb.appendChild(p1); panelCrumb.appendChild(ar); panelCrumb.appendChild(p2);
      head.insertBefore(panelCrumb, head.firstChild);
      pTitle.classList.add('pj-head-sr');                       // הכותרת נשארת לקוראי מסך בלבד
    }
    panelCrumb.setAttribute('aria-label', window.gmT ? window.gmT('crumb_aria', 'מיקום באתר') : 'מיקום באתר');
    panelCrumb.firstChild.textContent = eb.textContent.trim();
    panelCrumb.lastChild.textContent = name;
    panelCrumb.style.color = getComputedStyle(eb).color;
  }
  function fitCrumb() {                                         // שם ארוך (רוסית / צרפתית) בחלון צר — מקטינים מעט את הגופן, בשורה אחת
    if (!panelCrumb) { return; }
    var pills = panelCrumb.querySelectorAll('.pj-crumb__pill'), max = panelCrumb.parentNode.clientWidth - pClose.offsetWidth - 28;
    Array.prototype.forEach.call(pills, function (e) { e.style.removeProperty('font-size'); e.style.removeProperty('letter-spacing'); });
    panelCrumb.classList.remove('is-tight');
    if (panelCrumb.scrollWidth > max) { panelCrumb.classList.add('is-tight'); }   // קודם מצמצמים רווחים
    var fs = parseFloat(getComputedStyle(pills[0]).fontSize);
    for (var i = 0; i < 24 && panelCrumb.scrollWidth > max && fs > 9; i++) {
      fs -= 0.5;
      Array.prototype.forEach.call(pills, function (e) { e.style.setProperty('font-size', fs + 'px', 'important'); e.style.setProperty('letter-spacing', 'normal', 'important'); });
    }
  }
  function fillPanel() {
    var cat = IP ? { id: openCat } : CATS.filter(function (c) { return c.id === openCat; })[0];
    if (!cat) { return; }
    pTitle.textContent = IP ? moreBtn.textContent : catName(cat);
    if ((secTabs && !IP) || GAL) { fillCrumb(catName(cat)); if (!panel.hidden) { fitCrumb(); } }
    pGrid.textContent = '';
    if (GAL) {                                                  // כל תמונות הקטגוריה; לחיצה — אותו lightbox (הקודמת / הבאה / Esc)
      var shots = window.GM_GALLERY.images(openCat);
      shots.forEach(function (p, i) {
        var b = el('button', 'pj-card pj-shot'); b.type = 'button'; b.setAttribute('aria-label', p.alt);
        var box1 = el('span', 'pj-card__img'), pic = document.createElement('img');
        pic.src = p.src; pic.alt = p.alt; pic.loading = 'lazy'; pic.decoding = 'async';
        box1.appendChild(pic); b.appendChild(box1);
        b.addEventListener('click', function () { if (window.openImageLightbox) { window.openImageLightbox(shots, i); } });
        pGrid.appendChild(b);
      });
      return;
    }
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
    if (!IP && !GAL && !slugsOf(id, sector).length) { return; }
    openCat = id; lastFocus = from || null; hovering = false;
    fillPanel();
    panel.hidden = false;
    fitCrumb();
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
  if (pClose) { pClose.addEventListener('click', closePanel); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openCat !== null && !lbOpen()) { e.stopPropagation(); closePanel(); } }, true);

  /* ---------- השהיה: ריחוף / חלון פתוח / מחוץ למסך / טאב מוסתר ---------- */
  function syncPaused() {
    wheel.classList.toggle('is-paused', hovering || openCat !== null || !visible || document.hidden || document.documentElement.classList.contains('modal-open'));
  }
  function bindNode(b) {
    b.addEventListener('mouseenter', function () { if (hoverBlock) { return; } hovering = true; syncPaused(); });
    b.addEventListener('mouseleave', function () { hovering = false; syncPaused(); });
    b.addEventListener('focus', function () { if (skipFocus) { return; } if (IP || GRP) { var fv = false; try { fv = b.matches(':focus-visible'); } catch (e) {} if (!fv) { return; } } hovering = true; syncPaused(); });
    b.addEventListener('blur', function () { hovering = false; syncPaused(); });
    if (DIV) { return; }                                          // קישור רגיל / עיגול לא לחיץ
    if (GAL) {
      b.addEventListener('click', function () { openPanel(b.getAttribute('data-cat'), b); });
    } else if (PT) {
      b.addEventListener('click', function () {
        var c = CATS[nodes.indexOf(b)];
        if (c && window.gadOpenPartner) { hovering = false; window.gadOpenPartner(c.card, b); }
      });
    } else if (!IP) { b.addEventListener('click', function () { openPanel(b.getAttribute('data-cat'), b); }); }   // ב-in-progress הלחיצה נתפסת ב-js/script.js (חלון הפרויקט)
  }
  nodes.forEach(bindNode);
  document.addEventListener('mousemove', function (e) {
    if (hoverBlock && lastMouse && (Math.abs(e.clientX - lastMouse[0]) + Math.abs(e.clientY - lastMouse[1])) > 3) { hoverBlock = false; var t = document.elementFromPoint(e.clientX, e.clientY); if (t && t.closest && t.closest('.pj-node')) { hovering = true; syncPaused(); } }
    if (!hoverBlock || !lastMouse) { lastMouse = [e.clientX, e.clientY]; }
  }, true);
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; syncPaused(); }, { threshold: 0.05 }).observe(wheel);
  }
  document.addEventListener('visibilitychange', syncPaused);

  /* ---------- בחירת מגזר (.pj-sectors) ---------- */
  if (secTabs) {
    var tabs = Array.prototype.slice.call(secTabs.querySelectorAll('.sector-tab'));
    var selectTab = function (tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
      });
      sector = tab.getAttribute('data-sector');
      tooltips();
      if (openCat !== null) { if (slugsOf(openCat, sector).length) { fillPanel(); } else { closePanel(); } }
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { selectTab(tab); });
      tab.addEventListener('keydown', function (e) {
        var rtl = document.documentElement.getAttribute('dir') === 'rtl', next = -1;
        if (e.key === 'ArrowRight') { next = rtl ? i - 1 : i + 1; }
        else if (e.key === 'ArrowLeft') { next = rtl ? i + 1 : i - 1; }
        else if (e.key === 'Home') { next = 0; }
        else if (e.key === 'End') { next = tabs.length - 1; }
        if (next < 0 || next >= tabs.length) { return; }
        e.preventDefault();
        selectTab(tabs[next]);
        tabs[next].focus();
      });
    });
  }

  if (window.MutationObserver) {
    new MutationObserver(function () { labels(); tooltips(); if (openCat !== null) { fillPanel(); } queue(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  /* תוכן ממערכת התוכן (cms-data.js) מחליף את window.PROJECTS_DATA אחרי הטעינה — מרעננים תמונות / ספירות / חלון */
  function refreshData() {
    if (GRP) { return; }
    var src = IP ? window.IN_PROGRESS_DATA : window.PROJECTS_DATA;
    if (src === DATA || !src) { return; }
    DATA = src;
    nodes.forEach(function (b, i) {
      var ph = IP ? photoOf(CATS[i].id) : catPhoto(CATS[i].id), circ = b.querySelector('.gm-circle');
      circ.classList.toggle('gm-logo', ph.logo);
      b.querySelector('img').src = ph.src;
    });
    labels(); tooltips();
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
  }

  /* ---------- partners: קבוצות — החלפה כל 7 שניות, חצים / נקודות / מונה, החלקה במגע ומקלדת ---------- */
  if (GRP) {
    var ctrls = right.querySelector('.pj-groups'), dots = ctrls.querySelector('.pj-dots'), count = ctrls.querySelector('.pj-count');
    var EVERY = 7000, STEP = 55, OUT = 260;
    var group = 0, elapsed = 0, swapT = 0;
    var groups = function () { return groupCount(nodes.length); };
    var calm = function () { return mqReduce.matches || document.documentElement.classList.contains('a11y-no-motion'); };
    var inGroup = function (i) { return slot(i, nodes.length).g === group; };
    var mark = function () {
      Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle('is-on', i === group); d.setAttribute('aria-current', i === group ? 'true' : 'false'); });
      count.textContent = (group + 1) + ' / ' + groups();
    };
    var enter = function (animate) {
      nodes.forEach(function (b, i) {
        b.classList.toggle('is-away', !inGroup(i));
        b.classList.toggle('is-out', animate && inGroup(i));
      });
      if (DIV) { shown = group; active = -1; tick = 0; arcs.classList.remove('is-out'); drawArcs(); markActive(); if (animate) { wheel.classList.add('is-redraw'); setTimeout(function () { wheel.classList.remove('is-redraw'); }, 2200); } }
      if (animate) { void wheel.offsetWidth; nodes.forEach(function (b) { b.classList.remove('is-out'); }); }   // נכנסים אחד אחד (--i)
    };
    var go = function (to) {
      var n = groups(), next = ((to % n) + n) % n;
      elapsed = 0;
      if (next === group) { return; }
      group = next; hovering = false; syncPaused(); mark();
      clearTimeout(swapT);
      if (calm()) { enter(false); return; }
      if (DIV) { active = -1; markActive(); arcs.classList.add('is-out'); wheel.classList.remove('is-intro', 'is-redraw'); started = true; }
      var leaving = nodes.filter(function (b) { return !b.classList.contains('is-away'); });
      leaving.forEach(function (b) { b.classList.add('is-out'); });   // יוצאים לפי הסדר
      swapT = setTimeout(function () { enter(true); }, OUT + STEP * Math.max(0, leaving.length - 1));
    };
    var buildDots = function () {
      dots.textContent = '';
      for (var i = 0; i < groups(); i++) {
        (function (k) {
          var d = el('button', 'pj-dot'); d.type = 'button'; d.setAttribute('aria-label', (k + 1) + ' / ' + groups());
          d.addEventListener('click', function () { go(k); });
          dots.appendChild(d);
        })(i);
      }
      ctrls.hidden = groups() < 2;
    };
    Array.prototype.forEach.call(ctrls.querySelectorAll('.pj-arrow'), function (a) {
      a.addEventListener('click', function () { go(group + Number(a.getAttribute('data-step'))); });
    });
    var rtl = function () { return document.documentElement.getAttribute('dir') !== 'ltr'; };
    document.addEventListener('keydown', function (e) {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || groups() < 2) { return; }
      if (e.defaultPrevented || openCat !== null || lbOpen() || e.altKey || e.ctrlKey || e.metaKey || document.documentElement.classList.contains('modal-open')) { return; }
      var t = e.target;
      if (t && t.closest && t.closest('input, textarea, select, .pj-ads, .gmpr-root, .a11y-panel, .lang-switch')) { return; }
      e.preventDefault();
      go(group + ((e.key === 'ArrowLeft') === rtl() ? 1 : -1));
    });
    var touch = null;
    right.addEventListener('touchstart', function (e) { touch = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    right.addEventListener('touchend', function (e) {
      if (!touch) { return; }
      var dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1];
      touch = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { hovering = false; syncPaused(); go(group + ((dx > 0) === rtl() ? 1 : -1)); }
    }, { passive: true });
    var overCtrls = false;
    ctrls.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { overCtrls = true; } });
    ctrls.addEventListener('pointerleave', function () { overCtrls = false; });
    var kbFocus = function () { try { return !!(right.querySelector(':focus-visible') || ctrls.querySelector(':focus-visible')); } catch (e) { return false; } };
    setInterval(function () {                                     // מתקדם רק כשאין סיבה לעצור
      if (calm() || openCat !== null || lbOpen() || hovering || overCtrls || kbFocus() || !visible || document.hidden || document.documentElement.classList.contains('modal-open')) { return; }
      elapsed += 250;
      if (elapsed >= EVERY) { go(group + 1); }
    }, 250);

    // תרגום / תוכן מה-CMS משנה את הכרטיסים המוסתרים — מרעננים שמות, תמונות ורשימה
    var sync = function () {
      var list = ptList();
      if (list.map(function (c) { return c.id; }).join() !== CATS.map(function (c) { return c.id; }).join()) {
        clearTimeout(swapT);
        nodes.forEach(function (b) { b.remove(); });
        CATS = list; N = CATS.length; nodes = CATS.map(makeNode); nodes.forEach(bindNode);
        group = Math.min(group, Math.max(0, groups() - 1)); buildDots(); mark(); enter(false); if (DIV) { arcKey = ''; queue(); }
      } else {
        nodes.forEach(function (b, i) { var src = ptPhoto(CATS[i]).src, img = b.querySelector('img'); if (img.getAttribute('src') !== src) { img.src = src; } });
      }
      labels(); queue();
    };
    var grid = CATS[0].card.parentElement;
    if (grid && window.MutationObserver) {
      new MutationObserver(sync).observe(grid, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['src', 'hidden'] });
    }
    buildDots(); mark(); enter(!DIV && !calm());

    /* ---------- עמוד חטיבה: כניסה (לוגו → עיגולים → חצים), ואז כל 2.5 שניות השירות הבא פעיל והאור רץ בחץ היוצא ממנו ---------- */
    if (DIV) {
      var hover = null;
      var inShown = function () { return nodes.filter(function (b, i) { return slot(i, nodes.length).g === shown; }); };
      var finishIntro = function () { if (started) { return; } started = true; wheel.classList.remove('is-intro'); if (!calm()) { active = 0; tick = 0; markActive(); } };
      if (calm()) { started = true; }
      else {
        var n0 = slot(0, nodes.length).size;
        wheel.classList.add('is-intro');
        setTimeout(finishIntro, Math.max(1.5, 0.7 + n0 * 0.15) * 1000 + 2100);
      }
      var hoverOn = function (e) {
        var b = e.target.closest ? e.target.closest('.pj-node') : null;
        if (!b || b === hover || !started || calm()) { return; }
        hover = b; active = inShown().indexOf(b); markActive();
      };
      var hoverOff = function (e) {
        var b = e.target.closest ? e.target.closest('.pj-node') : null;
        if (b && b === hover && !(e.relatedTarget && b.contains(e.relatedTarget))) { hover = null; tick = 0; }
      };
      wheel.addEventListener('mouseover', hoverOn); wheel.addEventListener('focusin', hoverOn);
      wheel.addEventListener('mouseout', hoverOff); wheel.addEventListener('focusout', hoverOff);
      setInterval(function () {
        wheel.classList.toggle('is-offscreen', !visible || document.hidden);
        if (calm()) { if (active !== -1) { active = -1; markActive(); } return; }
        if (!started || hover || !visible || document.hidden || arcs.classList.contains('is-out') || document.documentElement.classList.contains('modal-open')) { return; }
        tick += 250;
        if (active < 0 || tick >= 2500) { active = (active + 1) % inShown().length; tick = 0; markActive(); }
      }, 250);
    }
  }

  if ((IP || GRP) && window.MutationObserver) {   // אחרי סגירת חלון (פרויקט / שותף) — איפוס ריחוף
    new MutationObserver(function () { if (!document.documentElement.classList.contains('modal-open')) { hovering = false; hoverBlock = true; } syncPaused(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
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
  tooltips();
  window.addEventListener('resize', queue);
  window.addEventListener('load', function () { queue(); watch(performance.now() + 4000); });
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(queue); }
  if (DIV && document.fonts && document.fonts.addEventListener) { document.fonts.addEventListener('loadingdone', queue); }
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
