/* ==========================================================================
   services.html — מדידות של "מעגל החטיבות" (אחרי שהגופנים נטענו, ובכל שינוי גודל / שפה):
   1. גודל הטבעת (דסקטופ): הגדול ביותר שנכנס בחצי המסך מתחת לכותרת.
   2. נגן הפרסומות (דסקטופ): הקצה העליון = ראש הגלולה "מידע לאזרח ולבונה", הקצה התחתון = תחתית "שירות לקוחות".
      הרוחב 16:9 (או רוחב העמודה אם היא צרה יותר; הווידאו object-fit: cover).
   3. 4 החצים (נגד כיוון השעון: תכנון → בינוי → אחזקה → שותפויות → תכנון): כל חץ מתחיל ונגמר בדיוק GAP פיקסלים
      מהעיגול ומקופסת התווית של החטיבה שלידה — אותו רווח בכל ארבעת החצים, לפי המדידה האמיתית של האלמנטים.
   ========================================================================== */
/* ---------- החצים המעוגלים (משותף: מעגל החטיבות כאן + גלגל השירותים בעמודי החטיבה, js/projects-wheel.js) ----------
   shapes[i] = { c: {x, y, r}, r: {l, t, r, b} } (עיגול + קופסת תווית); ang[i] = זווית מרכז העיגול על הטבעת (מעלות, y למטה),
   בסדר שבו הזוויות יורדות (נגד כיוון השעון). כל חץ מתחיל ונגמר GAP פיקסלים מהעיגול ומהתווית.
   Rx (לא חובה) = טבעת אליפטית; R הוא אז הרדיוס האנכי. svg = null: רק מדידה. מחזיר את אורכי החצים (0 = אין מקום). */
(function () {
  'use strict';
  var GAP = 16;            // רווח מינימלי (px) בין קצה החץ לעיגול ולקופסת התווית (הדרישה: ≥ 14)
  var HEAD = 9;            // גודל ראש החץ (px)
  var TAIL = 5;            // הקו נעצר כך הרחק לפני הקצה, שלא יציץ מעבר לראש
  var NS = 'http://www.w3.org/2000/svg';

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
    p.setAttribute('pathLength', '1');
    return p;
  }
  var f = function (n) { return (+n.toFixed(2)).toString(); };

  /* חץ אחד זהה (קשת + ראש) ועותקים שלו בסיבוב סביב מרכז הלוגו (כל 360/n מעלות): אורך, עקמומיות ורווח זהים בדיוק.
     uni = { r: רדיוס העיגול, gap: הרווח מקצה העיגול (גם בתחילת החץ וגם בקצה ראש החץ) }. מחזיר גם את הגיאומטריה למדידה. */
  function uniformArrows(svg, cx, cy, R, ang, uni) {
    var n = ang.length, rad = function (d) { return d * Math.PI / 180; }, step = 360 / n;
    var Ra = uni.Ra || R, th;                                                              // Ra = רדיוס קשת החצים (קטן מ-R: החצים נכנסים לעיגול מהצד הפנימי — הרחק מהתוויות שמעל העיגולים)
    if (Ra === R) { th = 2 * Math.asin(Math.min(1, (uni.r + uni.gap) / (2 * R))) * 180 / Math.PI; }     // היסט זוויתי שבו המרחק מקצה העיגול = gap
    else { var rho = uni.r + uni.gap, cs = (R * R + Ra * Ra - rho * rho) / (2 * R * Ra); th = (cs >= 1 || cs <= -1) ? 90 : Math.acos(cs) * 180 / Math.PI; }
    var a0 = ang[0], start = a0 - th, tip = a0 - step + th;
    var endA = tip + (TAIL / Ra) * 180 / Math.PI;
    var P = function (a) { return [cx + Ra * Math.cos(rad(a)), cy + Ra * Math.sin(rad(a))]; };
    var tipP = P(tip), tt = rad(tip), tp = [Math.sin(tt), -Math.cos(tt)], tn = [-tp[1], tp[0]];
    var w1 = [tipP[0] - tp[0] * HEAD + tn[0] * HEAD * .75, tipP[1] - tp[1] * HEAD + tn[1] * HEAD * .75];
    var w2 = [tipP[0] - tp[0] * HEAD - tn[0] * HEAD * .75, tipP[1] - tp[1] * HEAD - tn[1] * HEAD * .75];
    var p1 = P(start), p2 = P(endA), len = Ra * rad(start - endA);
    var geom = { start: start, tip: tip, endA: endA, len: len, th: th, startPt: p1, tipPt: tipP, wings: [w1, w2], gap: uni.gap };
    if (!svg) { return geom; }
    while (svg.firstChild) { svg.removeChild(svg.firstChild); }
    if (endA >= start) { return geom; }
    var d = 'M' + f(p1[0]) + ' ' + f(p1[1]) + ' A' + f(Ra) + ' ' + f(Ra) + ' 0 ' + (start - endA > 180 ? 1 : 0) + ' 0 ' + f(p2[0]) + ' ' + f(p2[1]);
    var dh = 'M' + f(w1[0]) + ' ' + f(w1[1]) + ' L' + f(tipP[0]) + ' ' + f(tipP[1]) + ' L' + f(w2[0]) + ' ' + f(w2[1]);
    for (var k = 0; k < n; k++) {
      var rot = 'rotate(' + f(ang[k] - a0) + ' ' + f(cx) + ' ' + f(cy) + ')';
      var pa = mk('svc-arc', d), pt = mk('svc-flow svc-flow-tail', d), pf = mk('svc-flow', d), ph = mk('svc-head', dh);
      [pa, pt, pf, ph].forEach(function (e) { e.setAttribute('transform', rot); e.style.setProperty('--i', k); e.setAttribute('data-k', k); svg.appendChild(e); });
    }
    return geom;
  }
  window.GMUniformArrows = uniformArrows;

  /* תווית מעוגלת: טקסט על קשת (SVG textPath) ממורכזת ב-12 של העיגול, 8px מחוץ למסגרת, ~150°; ארוך — גופן קטן יותר (עד 12px), ואז קשת עד ~190°, ואז שתי קשתות (שורה ראשונה למעלה). לא נחתך אף פעם.
     host = האלמנט שמכיל את העיגול והתווית (אותה עוגנה כמו התווית הרגילה). מחזיר: pts (נקודות הקשת יחסית למרכז העיגול), ro (גובה מעל המרכז), w, h, cyOff (מרכז התיבה מעל המרכז). */
  var ARCN = 0;
  window.GMArcLabel = function (host, txt, d, fs, cls, all, fixed) {   // fixed: גודל גופן קבוע (projects.html = 15px כמו ב-services)
    var key = [txt, d.toFixed(1), (all || []).join('~'), fixed || '', document.fonts && document.fonts.check && document.fonts.check('700 15px Rubik') ? 'f' : ''].join('|');   // כולל מצב הגופן: מדידה לפני טעינת Rubik לא נשארת במטמון
    if (host.gmArcKey === key && host.gmArc) { return host.gmArc; }
    var NS = 'http://www.w3.org/2000/svg', svg = host.gmSvg;
    if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'gm-arc ' + cls); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); host.appendChild(svg); host.gmSvg = svg; host.gmArcId = 'gma' + (++ARCN); }
    var cv = window.GMArcLabel.cv || (window.GMArcLabel.cv = document.createElement('canvas').getContext('2d'));
    var meas = function (t, z) { cv.font = '700 ' + z + 'px Rubik, "Segoe UI", Arial, sans-serif'; return cv.measureText(t).width; };
    var ra = d / 2 + 10, A1 = 170 * Math.PI / 180, lines, size = 15;
    var texts = (all && all.length) ? all : [txt];            // אותו גודל גופן לכל התוויות בעמוד: 16px אם השם הארוך ביותר נכנס ב-170°, אחרת 15px לכולן
    for (var zi = 0, zs = [16, 15]; zi < zs.length; zi++) { if (texts.every(function (t) { return meas(t, zs[zi]) <= ra * A1; })) { size = zs[zi]; break; } }
    if (fixed) { size = fixed; }
    if (meas(txt, size) <= ra * 200 * Math.PI / 180) { lines = [txt]; }   // השם הארוך ביותר לא נכנס ב-170° גם ב-15px: קשת רחבה יותר (עד 200°), עדיין שורה אחת באותו גודל
    else {
      var w = txt.split(' ').filter(Boolean), bi = -1, bm = 1e9;
      for (var i = 1; i < w.length; i++) { var m = Math.max(meas(w.slice(0, i).join(' '), size) / (ra + size + 3), meas(w.slice(i).join(' '), size) / ra); if (m < bm) { bm = m; bi = i; } }
      lines = bi > 0 ? [w.slice(0, bi).join(' '), w.slice(bi).join(' ')] : [txt];
    }
    var radii = lines.length === 1 ? [ra] : [ra + size + 3, ra], pts = [], minY = 1e9, maxY = -1e9, maxX = 0, D10 = 10 * Math.PI / 180;
    while (svg.firstChild) { svg.removeChild(svg.firstChild); }
    var addPt = function (th, q) { var x = q * Math.sin(th), y = -q * Math.cos(th); pts.push([x, y]); minY = Math.min(minY, y); maxY = Math.max(maxY, y); maxX = Math.max(maxX, Math.abs(x)); };
    lines.forEach(function (t, L) {
      var r = radii[L], al = Math.min(100 * Math.PI / 180, meas(t, size) / (2 * r) + 0.03), id = host.gmArcId + '_' + L;
      var path = document.createElementNS(NS, 'path'), sx = -r * Math.sin(100 * Math.PI / 180), sy = -r * Math.cos(100 * Math.PI / 180);
      path.setAttribute('id', id); path.setAttribute('fill', 'none');
      path.setAttribute('d', 'M ' + sx.toFixed(2) + ' ' + sy.toFixed(2) + ' A ' + r.toFixed(2) + ' ' + r.toFixed(2) + ' 0 1 1 ' + (-sx).toFixed(2) + ' ' + sy.toFixed(2));
      var tx = document.createElementNS(NS, 'text'), tp = document.createElementNS(NS, 'textPath');
      tx.setAttribute('font-size', size); tx.setAttribute('text-anchor', 'middle');
      tp.setAttribute('href', '#' + id); tp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#' + id); tp.setAttribute('startOffset', '50%'); tp.textContent = t;
      tx.appendChild(tp); svg.appendChild(path); svg.appendChild(tx);
      for (var th = -al; th <= al + 1e-6; th += D10) { addPt(th, r); addPt(th, r + size * 0.8); }
      addPt(-al, r); addPt(-al, r + size * 0.8); addPt(al, r); addPt(al, r + size * 0.8);
    });
    var S = Math.ceil(-minY) + 8;
    svg.setAttribute('width', 2 * S); svg.setAttribute('height', 2 * S); svg.style.setProperty('width', (2 * S) + 'px', 'important'); svg.style.setProperty('height', (2 * S) + 'px', 'important'); svg.style.setProperty('max-width', 'none', 'important'); svg.setAttribute('viewBox', (-S) + ' ' + (-S) + ' ' + (2 * S) + ' ' + (2 * S));
    host.gmArcKey = key;
    return (host.gmArc = { pts: pts, ro: -minY, w: 2 * maxX, h: maxY - minY, cyOff: (minY + maxY) / 2, size: size, lines: lines.length });
  };

  /* בדיקת ההתאמה של מעגל החטיבות (4 עיגולים): --wheel-k = 1, וקטֵן רק כשהמסך קטן מדי (עד .7), לעולם לא מעל 1.
     משותף ל-services.html ול-projects.html (js/projects-wheel.js) — כך באותו גודל חלון שני הגלגלים באותם פיקסלים. */
  function wheelVars() {
    var pr = document.createElement('div'), out = {};
    pr.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;height:0;overflow:hidden';
    ['circle', 'logo', 'label', 'r'].forEach(function (n) { var c = document.createElement('i'); c.style.cssText = 'display:block;width:var(--wheel-' + n + ')'; c.setAttribute('data-n', n); pr.appendChild(c); });
    document.body.appendChild(pr);
    [].forEach.call(pr.children, function (c) { out[c.getAttribute('data-n')] = c.getBoundingClientRect().width; });
    document.body.removeChild(pr);
    return out;
  }
  window.GMSvcFit = function (o) {
    var V, R, info, gapA = 30;
    var KMIN = 0.7;
    for (var K = 1; ; K = Math.max(KMIN, K - 0.01)) {   // לא נכנס בקופסה — מקטינים יחד עיגול / לוגו / תווית / R (לא מתחת ל-.875)
    document.documentElement.style.setProperty('--wheel-k', K);
    V = wheelVars(); var d = V.circle, hr = V.logo / 2, cx = o.cx, dirs = [[0, -1], [-1, 0], [0, 1], [1, 0]], GAPARR = 18, ARW = 8, lg = 6;
    // תוויות רדיאליות: מחוץ לטבעת — מעל העיגול העליון, מתחת לתחתון, ומשמאל / מימין לצדדים (רחוק מהחצים שצמודים לטבעת)
    var fz = Math.max(12, V.label);
    var allTxt = o.texts;
    info = o.texts.map(function (txt, i) {
      var nd = o.hosts[i], lab = o.labs && o.labs[i];
      var A = window.GMArcLabel(nd, txt, d, fz, 'gm-lbl', allTxt);
      if (lab) { lab.style.setProperty('width', A.w + 'px', 'important'); lab.style.setProperty('height', A.h + 'px', 'important'); lab.style.setProperty('--lx', '0px'); lab.style.setProperty('--ly', A.cyOff + 'px'); }
      return { nd: nd, A: A, w: A.w, h: A.h };
    });
    var rectD = function (x, y, r) { return Math.hypot(Math.max(r.l - x, 0, x - r.r), Math.max(r.t - y, 0, y - r.b)); };
    var ok = function (R) {
      if (R - hr - d / 2 < o.hubgap) { return false; }
      var C = info.map(function (it, i) { var cx0 = dirs[i][0] * R, cy0 = dirs[i][1] * R; return { x: cx0, y: cy0, P: it.A.pts.map(function (q) { return [cx0 + q[0], cy0 + q[1]]; }) }; });
      for (var i = 0; i < 4; i++) {
        for (var a1 = 0; a1 < C[i].P.length; a1++) {
          var p1 = C[i].P[a1];
          if (Math.hypot(p1[0], p1[1]) - hr < 10) { return false; }
          for (var j = 0; j < 4; j++) {
            if (j === i) { continue; }
            if (Math.hypot(p1[0] - C[j].x, p1[1] - C[j].y) < d / 2 + 8) { return false; }
            for (var a2 = 0; a2 < C[j].P.length; a2++) { if (Math.hypot(p1[0] - C[j].P[a2][0], p1[1] - C[j].P[a2][1]) < 8) { return false; } }
          }
        }
      }
      var okG = 0;                                                  // חצים ארוכים על הטבעת, זהים בסיבוב; הקצוות רחוקים מהעיגול (≥30px) כדי לא לגעת בתוויות המעוגלות
      [30, 36, 44, 54].some(function (GA) {
        var g = window.GMUniformArrows(null, 0, 0, R, [-90, 180, 90, 0], { r: d / 2, gap: GA });
        if (!(g.endA < g.start) || g.len < 26) { return false; }
        for (var k = 0; k < 4; k++) {
          for (var t = 0; t <= 40; t++) {
            var a = (g.start + (g.endA - g.start) * t / 40 + k * 90) * Math.PI / 180, x = R * Math.cos(a), y = R * Math.sin(a);
            for (var q = 0; q < 4; q++) { for (var u = 0; u < C[q].P.length; u++) { if (Math.hypot(x - C[q].P[u][0], y - C[q].P[u][1]) < ARW) { return false; } } }
          }
        }
        okG = GA; return true;
      });
      if (okG) { gapA = okG; }
      return !!okG;
    };
    var Rmin = Math.max(V.r || 0, hr + d / 2);
    while (Rmin < 1000 && !ok(Rmin)) { Rmin++; }
    // R הגדול ביותר שנכנס: למטה עד 20px מעל פס הגלולות הנע, לרוחב — בתוך הטבעת
    var rt = o.top, lim = o.lim;
    var fixedH = info[0].A.ro + d / 2;
    var Rh = Math.floor((lim - rt - fixedH) / 2);
    var Rw = Math.floor(cx - 6 - Math.max(d / 2, info[1].w / 2, info[3].w / 2));
    R = Math.max(Rmin, Math.min(Rh, Rw));
    while (R > Rmin && !ok(R)) { R--; }
    ok(R);
    if (Rmin <= Math.min(Rh, Rw) || K <= KMIN) { break; }
    }
    return { K: K, R: R, V: V, info: info, gapA: gapA };
  };

  window.GMSvcArcs = function (svg, shapes, cx, cy, R, ang, Rx, uni) {
    if (uni && (!Rx || Rx === R) && shapes.length >= 2) { var g = uniformArrows(svg, cx, cy, R, ang, uni); return shapes.map(function () { return g.len; }); }
    var n = shapes.length, A = Rx || R, lens = [];
    var rad = function (d) { return d * Math.PI / 180; };
    var P = function (a) { return [cx + A * Math.cos(rad(a)), cy + R * Math.sin(rad(a))]; };
    while (svg && svg.firstChild) { svg.removeChild(svg.firstChild); }
    for (var k = 0; k < n; k++) {
      var from = shapes[k], to = shapes[(k + 1) % n];
      var a0 = ang[k];
      var span = ((a0 - ang[(k + 1) % n]) % 360 + 360) % 360 || 360;   // כל חץ משתרע עד העיגול הבא: מ-a0 יורדים span מעלות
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
        var sp = Math.hypot(A * Math.sin(th), R * Math.cos(th));
        tp = [A * Math.sin(th) / sp, -R * Math.cos(th) / sp];   // כיוון התנועה (זווית יורדת)
        tn = [-tp[1], tp[0]];                                     // נורמל החוצה
        w1 = [tipP[0] - tp[0] * HEAD + tn[0] * HEAD * .75, tipP[1] - tp[1] * HEAD + tn[1] * HEAD * .75];
        w2 = [tipP[0] - tp[0] * HEAD - tn[0] * HEAD * .75, tipP[1] - tp[1] * HEAD - tn[1] * HEAD * .75];
        if (dShape(w1[0], w1[1], to) >= GAP && dShape(w2[0], w2[1], to) >= GAP) { break; }
        tip += st;                                     // מרחיקים מעט מהיעד
      } while (++guard < 600);
      var tipPt = P(tip);
      var endA = tip + (TAIL / Math.hypot(A * Math.sin(rad(tip)), R * Math.cos(rad(tip)))) * 180 / Math.PI;      // הקו נגמר TAIL לפני הקודקוד
      if (endA >= start) { lens.push(0); continue; }   // אין מקום לחץ
      var len = 0, prev = P(start);
      for (var q = 1; q <= 24; q++) { var cur = P(start + (endA - start) * q / 24); len += Math.hypot(cur[0] - prev[0], cur[1] - prev[1]); prev = cur; }
      lens.push(len);
      if (!svg) { continue; }
      var p1 = P(start), p2 = P(endA);
      var d = 'M' + f(p1[0]) + ' ' + f(p1[1]) + ' A' + f(A) + ' ' + f(R) + ' 0 ' + (start - endA > 180 ? 1 : 0) + ' 0 ' + f(p2[0]) + ' ' + f(p2[1]);
      var pa = mk('svc-arc', d), pt = mk('svc-flow svc-flow-tail', d), pf = mk('svc-flow', d), ph = mk('svc-head', 'M' + f(w1[0]) + ' ' + f(w1[1]) + ' L' + f(tipPt[0]) + ' ' + f(tipPt[1]) + ' L' + f(w2[0]) + ' ' + f(w2[1]));
      [pa, pt, pf, ph].forEach(function (e) { e.style.setProperty('--i', k); e.setAttribute('data-k', k); svg.appendChild(e); });
    }
    return lens;
  };
})();

(function () {
  'use strict';
  var ring = document.querySelector('.svc-ring');
  var stage = document.querySelector('.svc-stage');
  /* מיקום הגלולה לפי הפריסה (offset*), לא לפי getBoundingClientRect: אנימציית הכניסה של הגלולות (translate/scale) לא משנה את החישוב — הנגן נולד במקומו הסופי */
  function lrect(el) {
    var l = 0, t = 0, n = el, top = el;
    while (n) { l += n.offsetLeft; t += n.offsetTop; top = n; n = n.offsetParent; }
    if (getComputedStyle(top).position !== 'fixed') { l -= window.pageXOffset; t -= window.pageYOffset; }
    var w = el.offsetWidth, h = el.offsetHeight;
    return { left: l, top: t, width: w, height: h, right: l + w, bottom: t + h };
  }
  var ads = document.querySelector('.svc-ads');
  var svg = ring && ring.querySelector('.svc-arcs');
  if (!ring || !stage || !svg) { return; }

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

  // דסקטופ: שני חצאים שווים, מפוצלים במרכז העמוד (מרכז הגלולה "השירותים שלנו"):
  //  שמאל — הנגן: מקצה הגלולות השמאליות + 24 עד המרכז − 16; למעלה/למטה = גלולות "מידע לאזרח ולבונה" / "שירות לקוחות"
  //  ימין — הכותרת + הטבעת, ממורכזות בחצי: מהמרכז + 16 עד קצה הגלולות הימניות − 24, באותו גובה כמו הנגן
  var SIDE = 24, MID = 16;
  function layoutDesktop() {
    var title = document.querySelector('.svc-right .section-title');
    var right = document.querySelector('.svc-right');
    var ebT = document.querySelector('#services .page-eyebrow'); if (ebT) { ebT.style.removeProperty('translate'); }
    ring.style.removeProperty('--s'); resetSpread(); ring.classList.remove('svc-wheel');
    stage.classList.remove('svc-abs');
    [ads, right].forEach(function (e) { if (e) { ['left', 'top', 'width', 'height'].forEach(function (p) { e.style.removeProperty(p); }); } });
    if (title) { ['font-size', 'width', 'translate', 'height', 'line-height'].forEach(function (p) { title.style.removeProperty(p); }); }
    tickerOff(title);
    if (!wide.matches || !ads || ads.hidden || !right) { return; }
    var a = document.querySelector('nav a[href="info.html"]');
    var b = document.querySelector('nav a[href="contact.html"]');
    var h = document.querySelector('nav a[href="index.html"]');
    var eb = document.querySelector('#services .page-eyebrow');
    if (!a || !b || !h) { return; }
    var ra = lrect(a), rb = lrect(b), rh = lrect(h);
    if (!ra.height || !rb.height || ra.left > window.innerWidth / 2 || rh.left < window.innerWidth / 2) { return; }
    var re = eb && eb.getBoundingClientRect();
    var C = re && re.width ? (re.left + re.right) / 2 : window.innerWidth / 2;       // מרכז הגלולה "השירותים שלנו"
    var L = Math.max(ra.right, rb.right), Rg = rh.left;                               // הקצה הפנימי של עמודות הגלולות
    var top = Math.min(ra.top, rb.top), H = Math.max(ra.bottom, rb.bottom) - top;
    var sr = stage.getBoundingClientRect();
    stage.classList.add('svc-abs');
    /* מיקום הנגן ומידותיו נקבעים ב-CSS (משתני --gm-ads-*), זהים בכל העמודים — לא ב-JS */
    var W = Rg - SIDE - (C + MID);
    right.style.setProperty('left', (C + MID - sr.left) + 'px');
    right.style.setProperty('width', W + 'px');
    right.style.setProperty('top', (top - sr.top) + 'px');
    right.style.setProperty('height', H + 'px');
    var gap = parseFloat(getComputedStyle(right).rowGap) || 12;
    var s = Math.min(W, H - 40 - gap);
    for (var i = 0; i < 3; i++) {                          // גובה הכותרת תלוי בגודל הגופן שמתאים לרוחב
      if (title) { title.style.setProperty('width', W + 'px'); fitTitle(title, W); }
      s = Math.min(W, H - (title ? title.getBoundingClientRect().height : 0) - gap);
    }
    ring.style.setProperty('--s', Math.floor(Math.max(160, s)) + 'px');
    wheelPlace();
    keepInside(right);
    var cEl = ring.querySelector('.svc-n1 .gm-circle');                    // תג "השירותים שלנו": באמצע מעל מרכז העיגול העליון (חטיבת תכנון והנדסה), באותו גובה
    if (eb && cEl) { var cr0 = cEl.getBoundingClientRect(), er0 = eb.getBoundingClientRect(); eb.style.setProperty('translate', ((cr0.left + cr0.right) / 2 - (er0.left + er0.right) / 2).toFixed(1) + 'px 0'); }
    if (wideT.matches) { tickerLayout(title); } else { placeTitle(title); }
  }
  // כל העיגולים והתוויות (ועוד 12px לזוהר) חייבים להישאר בתוך העמודה הימנית — לא נחתכים בקצה
  function keepInside(right) {
    var cr = right.getBoundingClientRect(), L = 1e9, Rr = -1e9, M = 12;
    ring.querySelectorAll('.svc-node').forEach(function (n) {
      [n.querySelector('.gm-circle'), n.querySelector('.svc-name')].forEach(function (e) { var r = e.getBoundingClientRect(); L = Math.min(L, r.left); Rr = Math.max(Rr, r.right); });
    });
    var dx = 0;
    if (Rr > cr.right - M) { dx = cr.right - M - Rr; } else if (L < cr.left + M) { dx = cr.left + M - L; }
    if (dx && Rr - L <= cr.width - 2 * M) { ring.style.setProperty('translate', dx.toFixed(1) + 'px 0'); }
  }
  // הגדלת רדיוס הטבעת (בלי לשנות עיגול / תווית / לוגו): כל עיגול וכל תווית ≥ HUBGAP פיקסלים מטבעת הלוגו.
  // הטבעת גדלה כלפי מטה עד 30px מעל פס הגלולות הנע; אם אין מקום — העמודה (והכותרת) עולות עד 16px מתחת לגלולת "השירותים שלנו".
  // ===== סרט נע (≥1280px): הכותרת h2 נשארת בפריסה (שומרת מקום, שקופה, נקראת פעם אחת לקוראי מסך) ומעליה פס נע בין הגלולה לבין עיגול הלוגו =====
  var wideT = window.matchMedia('(min-width: 1280px)');
  var tick = null, tickKey = '', TICK_PAD = 24, TICK_SPEED = 40, SEPT = ' ✦ ';
  function tickerOff(title) {
    if (tick) { tick.hidden = true; }
    if (title) { title.classList.remove('svc-lead-ticker'); }
  }
  function tickerState() {
    if (!tick) { return; }
    tick.classList.toggle('is-calm', reduced());
    tick.classList.toggle('is-paused', document.hidden || !visible);
  }
  function tickerLayout(title) {
    if (!title || !ads || !stage) { tickerOff(title); placeTitle(title); return; }
    var ar = ads.getBoundingClientRect(), L = ar.left, Rr = ar.right;       // הסרט הנע: מתחת לנגן, באותו רוחב, 20px מתחת לקצה התחתון שלו
    if (Rr - L < 80) { tickerOff(title); placeTitle(title); return; }
    var right = stage, rr = right.getBoundingClientRect(), cs = getComputedStyle(title), h = title.getBoundingClientRect().height, text = title.textContent.replace(/\s+/g, ' ').trim();
    if (!tick) {
      tick = document.createElement('div'); tick.className = 'svc-tick'; tick.setAttribute('aria-hidden', 'true');   // הכותרת עצמה (h2) היא העותק היחיד לקוראי מסך
      tick.appendChild(document.createElement('div')).className = 'svc-tick__track';
      right.appendChild(tick);
    }
    if (tick.parentNode !== right) { right.appendChild(tick); }
    tick.hidden = false; title.classList.add('svc-lead-ticker');
    var st = tick.style;
    st.left = (L - rr.left) + 'px'; st.width = (Rr - L) + 'px'; st.height = h + 'px'; st.top = (ar.bottom + 20 - rr.top) + 'px';
    st.fontFamily = cs.fontFamily; st.fontWeight = cs.fontWeight; st.fontSize = cs.fontSize; st.letterSpacing = cs.letterSpacing; st.color = cs.color; st.lineHeight = h + 'px';
    var key = [text, cs.fontSize, cs.fontFamily, cs.letterSpacing, Math.round(Rr - L)].join('|'), track = tick.firstChild;
    if (key !== tickKey) {
      tickKey = key; track.textContent = '';
      var unit = function () {
        var f = document.createDocumentFragment(), it = document.createElement('span'), sp = document.createElement('span');
        it.className = 'svc-tick__item'; it.textContent = text; sp.className = 'svc-tick__sep'; sp.textContent = SEPT; sp.setAttribute('aria-hidden', 'true');
        f.appendChild(it); f.appendChild(sp); return f;
      };
      track.appendChild(unit());
      var uw = track.offsetWidth || 1, n = Math.ceil((Rr - L) / uw) + 2;
      for (var i = 1; i < n; i++) { var u = unit(); u.firstChild.setAttribute('aria-hidden', 'true'); track.appendChild(u); }
      track.firstChild.setAttribute('aria-hidden', 'true');
      track.style.setProperty('--tick-shift', uw + 'px'); track.style.setProperty('--tick-dur', (uw / TICK_SPEED).toFixed(2) + 's');
    }
    tickerState();
  }
  // הכותרת h2 (שורה אחת): מרכזה האנכי = מרכז הגלולה "השירותים שלנו"; מרכזה האופקי = מרכז העיגול העליון של הטבעת.
  // ההזזה ב-translate (לא משנה את הפריסה — הטבעת נשארת במקומה). אם היא נוגעת (רווח < 16px) בגלולה / בלוגו / בגלולות הניווט — מקטינים רק את הגופן.
  var TGAP = 16;
  function placeTitle(title) {
    var eb = document.querySelector('#services .page-eyebrow'), n1 = ring.querySelector('.svc-n1');
    if (!title || !eb || !n1) { return; }
    var h = title.getBoundingClientRect().height;
    title.style.setProperty('height', h + 'px'); title.style.setProperty('width', 'max-content');
    var pr = eb.getBoundingClientRect(), cyT = (pr.top + pr.bottom) / 2, cxT = ring.getBoundingClientRect().left + n1.offsetLeft;
    var obs = [eb, document.querySelector('.site-header .logo'), document.querySelector('.site-header .lang-switch')].concat([].slice.call(document.querySelectorAll('.main-nav a')))
      .filter(Boolean).map(function (e) { return e.getBoundingClientRect(); })
      .filter(function (o) { return o.width && o.bottom > cyT - h / 2 - TGAP && o.top < cyT + h / 2 + TGAP; });
    var lo = -1e9, hi = 1e9;
    obs.forEach(function (o) { if ((o.left + o.right) / 2 < cxT) { lo = Math.max(lo, o.right + TGAP); } else { hi = Math.min(hi, o.left - TGAP); } });
    var half = Math.min(cxT - lo, hi - cxT), fs = parseFloat(getComputedStyle(title).fontSize);
    for (var i = 0; i < 120 && title.getBoundingClientRect().width / 2 > half && fs > 9; i++) {
      fs -= 0.25; title.style.setProperty('font-size', fs + 'px', 'important'); title.style.setProperty('line-height', h + 'px', 'important');
    }
    var r = title.getBoundingClientRect();
    title.style.setProperty('translate', (cxT - (r.left + r.right) / 2) + 'px ' + (cyT - (r.top + r.bottom) / 2) + 'px');
  }
  /* גדלים אחידים (css/style.css: --wheel-circle / --wheel-logo / --wheel-label / --wheel-r — אותם ערכים כמו בעמודי החטיבה; תלויים רק בגודל החלון).
     הטבעת כאן: 4 עיגולים על מעגל אחד ברדיוס R סביב מרכז הלוגו, הראשון ב-12; העיגול העליון נוגע בראש תיבת הטבעת. */


  var svcGapA = 30;
  function wheelPlace() {
    ring.classList.add('svc-wheel');
    var pills = document.querySelector('.svc-pills');
    if (pills) { pills.style.removeProperty('translate'); }
    ring.style.removeProperty('margin-top');
    var svcRight = ring.closest('.svc-right'), dTop = svcRight ? ring.getBoundingClientRect().top - svcRight.getBoundingClientRect().top : 0;
    if (dTop > 0) { ring.style.setProperty('margin-top', (-dTop) + 'px'); }   // התווית העליונה על קו הגלולות העליון (הכותרת בשורת הגלולה)
    ring.style.setProperty('width', ring.parentNode.clientWidth + 'px');   // התוויות מחוץ לטבעת — הקופסה ברוחב כל העמודה הימנית
    var labs = NAMES.map(function (n) { return ring.querySelector('.svc-' + n + ' .svc-name'); });
    labs.forEach(function (lb) { lb.style.removeProperty('width'); lb.style.removeProperty('height'); });   // מידות מהפריסה הקודמת לא משפיעות על החישוב — אותה תוצאה בכל כניסה לעמוד
    var fit = window.GMSvcFit({ hubgap: HUBGAP, cx: ring.offsetWidth / 2, top: lrect(ring).top,
      lim: window.innerHeight - 24 - (pills ? pills.offsetHeight + 20 : 0), labs: labs,
      hosts: NAMES.map(function (n) { return ring.querySelector('.svc-' + n); }),
      texts: labs.map(function (lb) { return [].map.call(lb.children.length ? lb.children : [lb], function (e) { return e.textContent.trim(); }).join(' '); }) });
    var R = fit.R, d = fit.V.circle, cx = ring.offsetWidth / 2, dirs = [[0, -1], [-1, 0], [0, 1], [1, 0]];
    var info = fit.info; svcGapA = fit.gapA;
    var rt = lrect(ring).top, pt = pills ? lrect(pills).top : window.innerHeight;   // לפי הפריסה: אנימציית ה-reveal של הגלולות (translate) לא משנה את החישוב
    var cy = R + info[0].A.ro;
    info.forEach(function (it, i) {
      it.nd.style.setProperty('left', (cx + dirs[i][0] * R) + 'px');
      it.nd.style.setProperty('top', (cy + dirs[i][1] * R) + 'px');
    });
    ring.querySelector('.svc-hub').style.setProperty('top', cy + 'px');
    var total = cy + R + d / 2;
    ring.style.setProperty('height', Math.ceil(total + 2) + 'px');
    var over = rt + total + 20 - pt;                            // R התקין הקטן ביותר גבוה מהמקום: פס הגלולות יורד (עד 20px מתחת לטבעת)
    if (pills && over > 0) { pills.style.setProperty('translate', '0 ' + Math.ceil(over) + 'px'); }
  }
  var HUBGAP = 22;   // הדרישה ≥ 20; 2px מרווח ביטחון לעיגול (גם כשהוא מוגדל 6% בריחוף) ולעיגול מדידה
  function resetSpread() {
    ring.style.removeProperty('height'); ring.style.removeProperty('width'); ring.style.removeProperty('margin-top');
    ring.style.removeProperty('translate');
    ring.querySelectorAll('.svc-node, .svc-hub').forEach(function (e) { e.style.removeProperty('left'); e.style.removeProperty('top'); });
  }
  function spreadRing(right, title) {
    var hub = ring.querySelector('.svc-hub'), S = ring.offsetWidth, hr = hub.offsetWidth / 2;
    var info = NAMES.map(function (n) {
      var nd = ring.querySelector('.svc-' + n), c = nd.querySelector('.gm-circle'), lab = nd.querySelector('.svc-name');
      return { nd: nd, d: c.offsetWidth, y0: nd.offsetTop, lo: { l: -nd.offsetWidth / 2 + lab.offsetLeft, t: -c.offsetWidth / 2 + lab.offsetTop, w: lab.offsetWidth, h: lab.offsetHeight } };
    });
    var top0 = info[0].y0, R0 = (info[2].y0 - info[0].y0) / 2, cx = S / 2, dirs = [[0, -1], [-1, 0], [0, 1], [1, 0]];
    var gapMin = function (R) {
      var cy = top0 + R, m = 1e9;
      info.forEach(function (it, i) {
        var x = cx + dirs[i][0] * R, y = cy + dirs[i][1] * R, l = x + it.lo.l, t = y + it.lo.t;
        m = Math.min(m, Math.hypot(x - cx, y - cy) - hr - it.d / 2 * 1.06);
        m = Math.min(m, Math.hypot(Math.max(l - cx, 0, cx - (l + it.lo.w)), Math.max(t - cy, 0, cy - (t + it.lo.h))) - hr);
      });
      return m;
    };
    var R = R0;
    while (R < R0 + 400 && gapMin(R) < HUBGAP) { R++; }
    if (R <= R0) { return; }
    var extra = 2 * (R - R0), rr = ring.getBoundingClientRect(), pills = document.querySelector('.svc-pills');
    var roomDown = pills ? pills.getBoundingClientRect().top - 30 - rr.bottom : 0;
    if (extra > roomDown) {                                    // לא מספיק מקום למטה — מעלים את העמודה (הכותרת) עד 16px מתחת לגלולת "השירותים שלנו"
      var eb = document.querySelector('#services .page-eyebrow'), ebr = eb && eb.getBoundingClientRect(), tr = title && title.getBoundingClientRect();
      var up = ebr && tr ? Math.max(0, tr.top - (ebr.bottom + 16)) : 0, u = Math.min(up, extra - Math.max(0, roomDown));
      if (u > 0) { right.style.setProperty('top', (parseFloat(right.style.top) - u) + 'px'); right.style.setProperty('height', (parseFloat(right.style.height) + u) + 'px'); }
      var room = Math.max(0, roomDown) + u;
      if (extra > room) { R = R0 + Math.floor(room / 2); extra = 2 * (R - R0); }
    }
    ring.style.setProperty('height', (ring.offsetHeight + extra) + 'px');
    info.forEach(function (it, i) {
      it.nd.style.setProperty('left', (cx + dirs[i][0] * R) + 'px');
      it.nd.style.setProperty('top', (top0 + R + dirs[i][1] * R) + 'px');
    });
    hub.style.setProperty('top', (top0 + R) + 'px');
  }
  function sizeRing() { layoutDesktop(); }
  function placeAds() { /* בתוך layoutDesktop */ }

  function drawArcs() {
    // מודדים לפי הפריסה (offset*) ולא לפי getBoundingClientRect — כך האנימציות (הופעה, הגדלה) לא משנות את החישוב
    var S = ring.offsetWidth;
    svg.setAttribute('viewBox', '0 0 ' + (+S.toFixed(2)) + ' ' + (+ring.offsetHeight.toFixed(2)));
    var shapes = NAMES.map(function (n) {
      var node = ring.querySelector('.svc-' + n);
      var circ = node.querySelector('.gm-circle'), lab = node.querySelector('.svc-name');
      var cd = circ.offsetWidth, nodeTop = node.offsetTop - cd / 2;           // הצמתים מוזזים ב-translate(-50%, -קוטר/2)
      var l = node.offsetLeft - node.offsetWidth / 2 + lab.offsetLeft, t = nodeTop + lab.offsetTop;
      // הרדיוס מנופח ב-6%: גם כשהעיגול פעיל (scale 1.06) הרווח נשאר ≥ GAP
      return { c: { x: node.offsetLeft, y: nodeTop + cd / 2, r: cd / 2 * 1.06 }, r: { l: l, t: t, r: l + lab.offsetWidth, b: t + lab.offsetHeight } };
    });
    // מרכז וקוטר הטבעת: דרך מרכזי העיגולים (למעלה / למטה / שמאל / ימין)
    var cx = (shapes[1].c.x + shapes[3].c.x) / 2, cy = (shapes[0].c.y + shapes[2].c.y) / 2;
    var R = (shapes[2].c.y - shapes[0].c.y) / 2;
    // זוויות המרכזים (מעלות, y למטה) — כל חץ הולך בכיוון ירידת הזווית
    window.GMSvcArcs(svg, shapes, cx, cy, R, [-90, 180, 90, 0], 0, ring.classList.contains('svc-wheel') ? { r: ring.querySelector('.svc-n1 .gm-circle').offsetWidth / 2, gap: svcGapA } : null);
    applyActive();
  }

  // ===== אנימציה: כניסה פעם אחת, ואז מחזור איטי של החטיבה הפעילה (ראו css/style.css, "אנימציה שקטה") =====
  var nodes = NAMES.map(function (n) { return ring.querySelector('.svc-' + n); });
  var active = -1, hoverIdx = -1, timer = 0, started = false, visible = true;
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  function reduced() { return mqReduce.matches || document.documentElement.classList.contains('a11y-no-motion'); }
  function period() { return wide.matches ? 2500 : 3000; }
  function applyActive() {
    nodes.forEach(function (n, i) { n.classList.toggle('is-active', i === active); });
    Array.prototype.forEach.call(svg.querySelectorAll('[data-k]'), function (e) {
      e.classList.toggle('is-hot', +e.getAttribute('data-k') === active);
    });
  }
  var litT = 0;
  function setLit(k) { nodes.forEach(function (n, j) { n.classList.toggle('is-lit', j === k); }); }
  function activate(i) {
    active = i; applyActive(); clearTimeout(litT);
    if (hoverIdx >= 0 || reduced()) { setLit(-1); return; }
    litT = setTimeout(function () { if (hoverIdx < 0 && !reduced()) { setLit((i + 1) % 4); } }, 1700);   // הסוויפ (1.7s) הגיע לעיגול הבא — התווית שלו נדלקת בירוק עד שהסוויפ מגיע לעיגול שאחריו
  }
  function running() { return started && visible && !document.hidden && hoverIdx < 0 && !reduced(); }
  function schedule() {
    clearTimeout(timer);
    if (!running()) { return; }
    timer = setTimeout(function () { activate((active + 1) % 4); schedule(); }, period());
  }
  function syncPaused() { ring.classList.toggle('is-paused', !visible || document.hidden); tickerState(); schedule(); }
  function finishIntro() {
    if (started) { return; }
    ring.classList.remove('is-intro');
    started = true;
    if (reduced()) { return; }
    activate(0);
    schedule();
  }
  nodes.forEach(function (n, i) {
    n.style.setProperty('--i', i);
    var on = function () { if (!started || reduced()) { return; } hoverIdx = i; clearTimeout(timer); activate(i); };
    var off = function () { if (hoverIdx !== i) { return; } hoverIdx = -1; schedule(); };
    n.addEventListener('mouseenter', on); n.addEventListener('mouseleave', off);
    n.addEventListener('focusin', on); n.addEventListener('focusout', off);
  });
  if (reduced()) { started = true; }
  else {
    ring.classList.add('is-intro');
    svg.addEventListener('animationend', function (e) { if (e.animationName === 'svcHeadIn' && e.target.getAttribute('data-k') === '3') { finishIntro(); } });
    setTimeout(finishIntro, 7000);                          // גיבוי (למשל אם החץ האחרון לא נוצר)
  }
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; syncPaused(); }, { threshold: 0.05 }).observe(ring);
  }
  document.addEventListener('visibilitychange', syncPaused);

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
    var tt = document.querySelector('.svc-right .section-title'), eb0 = document.querySelector('#services .page-eyebrow');
    var key = [stage.getBoundingClientRect().top, pa && pa.getBoundingClientRect().top, pb && pb.getBoundingClientRect().bottom, eb0 && eb0.getBoundingClientRect().top, tt && tt.getBoundingClientRect().top].map(function (n) { return Math.round((n || 0) * 10); }).join('|');
    if (key !== lastKey) { lastKey = key; queue(); }
    if (performance.now() < until) { requestAnimationFrame(function () { watch(until); }); }
  }
  watch(performance.now() + 6000);
  window.addEventListener('load', function () { watch(performance.now() + 4000); });
  queue();
})();
