/* ==========================================================================
   services.html — מדידות של "מעגל החטיבות" (אחרי שהגופנים נטענו, ובכל שינוי גודל / שפה):
   1. גודל הטבעת (דסקטופ): הגדול ביותר שנכנס בחצי המסך מתחת לכותרת.
   2. נגן הפרסומות (דסקטופ): הקצה העליון = ראש הגלולה "מידע לאזרח ולבונה", הקצה התחתון = תחתית "שירות לקוחות".
      הרוחב 16:9 (או רוחב העמודה אם היא צרה יותר; הווידאו object-fit: cover).
   3. 4 החצים (נגד כיוון השעון: תכנון → בינוי → אחזקה → שותפויות → תכנון): כל חץ מתחיל ונגמר בדיוק GAP פיקסלים
      מהעיגול ומקופסת התווית של החטיבה שלידה — אותו רווח בכל ארבעת החצים, לפי המדידה האמיתית של האלמנטים.
   ========================================================================== */
(function () {
  'use strict';
  var ring = document.querySelector('.svc-ring');
  var stage = document.querySelector('.svc-stage');
  var ads = document.querySelector('.svc-ads');
  var svg = ring && ring.querySelector('.svc-arcs');
  if (!ring || !stage || !svg) { return; }

  var GAP = 16;            // רווח מינימלי (px) בין קצה החץ לעיגול ולקופסת התווית (הדרישה: ≥ 14)
  var HEAD = 9;            // גודל ראש החץ (px)
  var TAIL = 5;            // הקו נעצר כך הרחק לפני הקצה, שלא יציץ מעבר לראש
  var NS = 'http://www.w3.org/2000/svg';
  var wide = window.matchMedia('(min-width: 1024px)');
  var NAMES = ['n1', 'n2', 'n3', 'n4'];          // למעלה, שמאל, למטה, ימין — נגד כיוון השעון

  function rel(r, o) { return { l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top }; }

  // הכותרת בשורה אחת: מקטינים רק את גודל הגופן עד שהיא נכנסת ברוחב העמודה
  function fitTitle(title, w) {
    title.style.removeProperty('font-size');
    var fs = parseFloat(getComputedStyle(title).fontSize);
    for (var i = 0; i < 80 && title.scrollWidth > w + 0.5 && fs > 9; i++) {
      fs -= 0.5;
      title.style.setProperty('font-size', fs + 'px', 'important');
    }
  }

  function sizeRing() {
    ring.style.removeProperty('--s');
    stage.style.removeProperty('--svc-col');
    var title = document.querySelector('.svc-right .section-title');
    if (title) { title.style.removeProperty('font-size'); }
    if (!wide.matches) { return; }
    var gap = parseFloat(getComputedStyle(ring.parentNode).rowGap) || 12;
    var maxW = stage.clientWidth * 0.56;                 // לנגן נשאר לפחות 44% מהרוחב
    var s = Math.min(maxW, stage.clientHeight - 60 - gap);
    for (var i = 0; i < 3; i++) {                        // הכותרת תלויה ברוחב העמודה, והעמודה בגובה הכותרת
      s = Math.floor(Math.max(160, s));
      if (title) { title.style.setProperty('width', s + 'px'); fitTitle(title, s); }
      var th = title ? title.getBoundingClientRect().height : 0;
      s = Math.min(maxW, stage.clientHeight - th - gap);
    }
    s = Math.floor(Math.max(160, s));
    if (title) { title.style.setProperty('width', s + 'px'); fitTitle(title, s); }
    ring.style.setProperty('--s', s + 'px');
    stage.style.setProperty('--svc-col', s + 'px');
  }

  function placeAds() {
    if (!ads) { return; }
    ads.style.removeProperty('margin-top');
    ads.style.removeProperty('height');
    ads.style.removeProperty('width');
    if (!wide.matches || ads.hidden) { return; }
    var a = document.querySelector('nav a[href="info.html"]');
    var b = document.querySelector('nav a[href="contact.html"]');
    if (!a || !b) { return; }
    var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    if (!ra.height || !rb.height || ra.left > window.innerWidth / 2 || rb.left > window.innerWidth / 2) { return; }   // העמודה השמאלית בלבד
    var top = Math.min(ra.top, rb.top), bottom = Math.max(ra.bottom, rb.bottom);
    var cell = ads.getBoundingClientRect().top;       // המקום הטבעי (בלי margin) — תחילת התא
    var h = bottom - top;
    var colW = stage.clientWidth - (parseFloat(stage.style.getPropertyValue('--svc-col')) || stage.clientWidth / 2) - 24;
    ads.style.setProperty('margin-top', (top - cell) + 'px');
    ads.style.setProperty('height', h + 'px');
    ads.style.setProperty('width', Math.min(colW, h * 16 / 9) + 'px');
  }

  // מרחק מנקודה לעיגול / למלבן (שלילי = בפנים)
  function dCircle(x, y, c) { return Math.hypot(x - c.x, y - c.y) - c.r; }
  function dRect(x, y, r) {
    var dx = Math.max(r.l - x, 0, x - r.r), dy = Math.max(r.t - y, 0, y - r.b);
    return Math.hypot(dx, dy);
  }
  function dShape(x, y, sh) { return Math.min(dCircle(x, y, sh.c), dRect(x, y, sh.r)); }

  function mk(cls, d) {
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('class', cls);
    p.setAttribute('d', d);
    return p;
  }
  var f = function (n) { return (+n.toFixed(2)).toString(); };

  function drawArcs() {
    var rr = ring.getBoundingClientRect();
    var S = rr.width;
    svg.setAttribute('viewBox', '0 0 ' + f(S) + ' ' + f(rr.height));
    while (svg.firstChild) { svg.removeChild(svg.firstChild); }
    var shapes = NAMES.map(function (n) {
      var node = ring.querySelector('.svc-' + n);
      var circ = rel(node.querySelector('.gm-circle').getBoundingClientRect(), rr);
      var lab = rel(node.querySelector('.svc-name').getBoundingClientRect(), rr);
      return { c: { x: (circ.l + circ.r) / 2, y: (circ.t + circ.b) / 2, r: (circ.r - circ.l) / 2 }, r: lab };
    });
    // מרכז וקוטר הטבעת: דרך מרכזי העיגולים (למעלה / למטה / שמאל / ימין)
    var cx = (shapes[1].c.x + shapes[3].c.x) / 2, cy = (shapes[0].c.y + shapes[2].c.y) / 2;
    var R = (shapes[2].c.y - shapes[0].c.y) / 2;
    var ang = [-90, 180, 90, 0];                       // זוויות המרכזים (מעלות, y למטה) — כל חץ הולך בכיוון ירידת הזווית
    var rad = function (d) { return d * Math.PI / 180; };
    var P = function (a) { return [cx + R * Math.cos(rad(a)), cy + R * Math.sin(rad(a))]; };

    for (var k = 0; k < 4; k++) {
      var from = shapes[k], to = shapes[(k + 1) % 4];
      var a0 = ang[k];
      var span = 90;                                   // כל חץ משתרע על רבע טבעת: מ-a0 יורדים 90°
      var start = a0, tip = a0 - span, st = 0.1;
      // התחלה: הנקודה הראשונה על הקשת שמרחקה מצורת המקור ≥ GAP
      var t1 = 0;
      while (t1 < span && dShape.apply(null, P(a0 - t1).concat([from])) < GAP) { t1 += st; }
      start = a0 - t1;
      // קצה (קודקוד ראש החץ): ההתקרבות מהצד השני — הנקודה האחרונה שמרחקה מצורת היעד ≥ GAP
      var t2 = 0;
      while (t2 < span && dShape.apply(null, P(a0 - span + t2).concat([to])) < GAP) { t2 += st; }
      tip = a0 - span + t2;
      // ראש החץ: הכנפיים גם הן חייבות לשמור על GAP (מקצרים את הקשת אם צריך)
      var guard = 0, tp, tn, w1, w2;
      do {
        var tipP = P(tip), th = rad(tip);
        tp = [Math.sin(th), -Math.cos(th)];            // כיוון התנועה (זווית יורדת)
        tn = [Math.cos(th), Math.sin(th)];             // נורמל החוצה
        w1 = [tipP[0] - tp[0] * HEAD + tn[0] * HEAD * .75, tipP[1] - tp[1] * HEAD + tn[1] * HEAD * .75];
        w2 = [tipP[0] - tp[0] * HEAD - tn[0] * HEAD * .75, tipP[1] - tp[1] * HEAD - tn[1] * HEAD * .75];
        if (dShape(w1[0], w1[1], to) >= GAP && dShape(w2[0], w2[1], to) >= GAP) { break; }
        tip += st;                                     // מרחיקים מעט מהיעד
      } while (++guard < 600);
      var tipPt = P(tip);
      var endA = tip + (TAIL / R) * 180 / Math.PI;      // הקו נגמר TAIL לפני הקודקוד
      if (endA >= start) { continue; }                 // אין מקום לחץ (לא אמור לקרות)
      var p1 = P(start), p2 = P(endA);
      var d = 'M' + f(p1[0]) + ' ' + f(p1[1]) + ' A' + f(R) + ' ' + f(R) + ' 0 0 0 ' + f(p2[0]) + ' ' + f(p2[1]);
      svg.appendChild(mk('svc-arc', d));
      svg.appendChild(mk('svc-flow', d));
      svg.appendChild(mk('svc-head', 'M' + f(w1[0]) + ' ' + f(w1[1]) + ' L' + f(tipPt[0]) + ' ' + f(tipPt[1]) + ' L' + f(w2[0]) + ' ' + f(w2[1])));
    }
  }

  var raf = 0;
  function run() {
    raf = 0;
    sizeRing();
    placeAds();
    drawArcs();
  }
  function queue() { if (!raf) { raf = requestAnimationFrame(run); } }

  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(queue); }
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(queue);
    ro.observe(stage);
    ring.querySelectorAll('.svc-name').forEach(function (n) { ro.observe(n); });
    var left = document.querySelector('nav a[href="info.html"]');
    if (left) { ro.observe(left); }
  }
  // הנגן נטען באיחור / מוסתר — מתאימים שוב (גם החלפת שפה משנה את רוחב התוויות)
  if (ads && window.MutationObserver) {
    new MutationObserver(queue).observe(ads, { attributes: true, attributeFilter: ['hidden'], childList: true });
  }
  document.addEventListener('gm:lang', queue);

  // בשניות הראשונות העמוד עוד זז (גופנים, אנימציית הכניסה, מיקום הגלולות) — עוקבים אחרי המיקום ומחשבים מחדש כשהוא משתנה
  var lastKey = '';
  function watch(until) {
    var pa = document.querySelector('nav a[href="info.html"]'), pb = document.querySelector('nav a[href="contact.html"]');
    var key = [stage.getBoundingClientRect().top, pa && pa.getBoundingClientRect().top, pb && pb.getBoundingClientRect().bottom].map(function (n) { return Math.round((n || 0) * 10); }).join('|');
    if (key !== lastKey) { lastKey = key; queue(); }
    if (performance.now() < until) { requestAnimationFrame(function () { watch(until); }); }
  }
  watch(performance.now() + 6000);
  window.addEventListener('load', function () { watch(performance.now() + 4000); });
  queue();
})();
