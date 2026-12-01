/* ==========================================================================
   GAD MIVNIM — סקריפטים (script.js)
   שלב 3: סינון פרויקטים + גלריה עם הגדלה (lightbox).
   ========================================================================== */

document.addEventListener('DOMContentLoaded', function () {

  /* ---------------------------------------------------------------
     1) סינון פרויקטים — מגזר פרטי / עסקי / הכל
     --------------------------------------------------------------- */
  var projectItems  = document.querySelectorAll('#projects .projects-grid .pj-item');

  /* ---------------------------------------------------------------
     1ב) פרויקטים — לשוניות מגזר (הכל / עסקי / פרטי) + פס נע אינסופי (marquee) הנגרר בעכבר ובמגע.
         הפס נבנה מהכרטיסים הקיימים לפי שדה sector ב-js/projects-data.js;
         בהחלפת לשונית או שפה הוא נבנה מחדש. עם prefers-reduced-motion נשארת רשת סטטית.
     --------------------------------------------------------------- */
  var projSection = document.getElementById('projects');
  var marquee = projSection ? projSection.querySelector('.marquee') : null;
  var mqTrack = marquee ? marquee.querySelector('.marquee-track') : null;
  var stage   = projSection ? projSection.querySelector('.projects-stage') : null;
  var emptyMsg = projSection ? projSection.querySelector('.projects-empty') : null;
  var tabs    = projSection ? Array.prototype.slice.call(projSection.querySelectorAll('.sector-tab')) : [];
  var reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PDATA = window.PROJECTS_DATA || {};
  var IPDATA = window.IN_PROGRESS_DATA || {};     // כרטיסי #in-progress — אותו חלון (#projModal)
  var currentSector = 'all';

  function sectorOf(el) {
    var slug = el.getAttribute('data-client') || '';
    return (PDATA[slug] && PDATA[slug].sector) || 'business-private';
  }

  var sources = Array.prototype.slice.call(projectItems);

  function matching() {
    return sources.filter(function (c) { return currentSector === 'all' || sectorOf(c) === currentSector; });
  }

  /* ----- עיגולי תוכן (.gm-item): רוחב צעד בפס נע, ו-tooltip עם הסלוגן המלא ----- */
  function gmStep(track, sample) {
    if (!sample) { return 140; }
    track.innerHTML = '';
    track.appendChild(sample.cloneNode(true));
    var w = track.firstChild.offsetWidth;
    track.innerHTML = '';
    return (w || 116) + 24;
  }
  var gmTip = function (e) {                    // בריחוף / פוקוס — גם בעותקים של הפס הנע ובכל שפה
    var it = e.target.closest ? e.target.closest('.gm-item') : null;
    if (!it) { return; }
    var text = function (el) { return el.textContent.replace(/\s+/g, ' ').trim(); };
    var lines = Array.prototype.map.call(it.querySelectorAll('.gm-sub:not(.is-soon)'), text).filter(Boolean);
    var title = it.querySelector('.gm-title');
    var tip = lines.join(' · ') || (title ? text(title) : '');
    if (it.getAttribute('title') !== tip) { it.setAttribute('title', tip); }
  };
  document.addEventListener('pointerover', gmTip, true);
  document.addEventListener('focusin', gmTip, true);

  /* ----- מנוע פס נע משותף (פס לוגואי #projects ופס הכרטיסים של #in-progress) -----
         התנועה ב-JS: offset בפיקסלים בטווח [-W, 0), כש-W = רוחב עותק אחד. גרירה, גלגלת ותנופה
         משנים את אותו offset, והלולאה אינסופית וחלקה לשני הכיוונים.
         box = המכל (overflow hidden), track = הרצועה, opts.isPaused() = תנאי השהיה נוספים.
         מחזיר: state, measure(per) — מודד W לפי מספר הפריטים בעותק אחד, wrap(), apply(). ----- */
  var MQ_SPEED = { desktop: 58, mobile: 65 };      // פיקסלים לשנייה — זהה לשני הפסים
  function initMarquee(box, track, opts) {
    opts = opts || {};
    var s = { offset: 0, W: 0, speed: 0, vel: 0, dragging: false, hover: false, resumeAt: 0, last: 0 };
    var Y = opts.axis === 'y';                 // פס אנכי: translateY, מדידת גבהים, גרירה אנכית בעכבר, תנועה כלפי מעלה
    var visible = true, looping = false;      // הלולאה רצה רק כשהפס בתוך המסך
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function wrap() {
      if (!s.W) { return; }
      // opts.wrap — לולאה מותאמת (רצועת התמונות ב-#about ממחזרת 3 פריימים). בלי זה: שני עותקים זהים.
      if (opts.wrap) { opts.wrap(s); return; }
      while (s.offset >= 0) { s.offset -= s.W; }
      while (s.offset < -s.W) { s.offset += s.W; }
    }
    function apply() {
      // אנכי: פיקסלים שלמים — קו 2px נשאר חד ולא נמרח בין שורות
      track.style.transform = Y
        ? 'translate3d(0,' + Math.round(s.offset) + 'px,0)'
        : 'translate3d(' + s.offset.toFixed(2) + 'px,0,0)';
    }
    function measure(per, fixed) {
      // רוחב עותק אחד = המרחק בין הפריט הראשון לפריט הראשון של העותק השני (כולל הרווחים).
      // fixed > 0 — גובה/רוחב ידוע מראש (כשהרצועה עדיין מוסתרת ו-offsetTop לא אמין).
      var kids = track.children;
      if (!per || kids.length < per + 1) { s.W = 0; return; }
      var prevW = s.W, prevOff = s.offset;
      s.W = (fixed > 0) ? fixed : (Y ? kids[per].offsetTop - kids[0].offsetTop : kids[per].offsetLeft - kids[0].offsetLeft);
      s.speed = (opts.speed || (window.innerWidth < 768 ? MQ_SPEED.mobile : MQ_SPEED.desktop)) / 1000;
      s.vel = 0;
      if (opts.place) { opts.place(s, prevW, prevOff); }
      else { s.offset = 0; }
      wrap(); apply();
    }
    function paused() {
      // עוצרים רק לפי כפתור "עצירת אנימציות" בתפריט הנגישות של האתר — לא לפי הגדרת חיסכון/הפחתת תנועה של הטלפון
      // (הגדרה זו פעילה בהרבה טלפונים בלי שהמשתמש יודע, והפס לא זז בכלל במובייל)
      if (document.documentElement.classList.contains('a11y-no-motion')) { return true; }
      if (s.dragging || s.hover) { return true; }
      if (opts.isPaused && opts.isPaused()) { return true; }
      return performance.now() < s.resumeAt;
    }
    function tick(now) {
      var dt = Math.min(now - (s.last || now), 50);
      s.last = now;
      if (!box.isConnected) { looping = false; return; }
      if (s.W && !document.hidden) {
        if (!s.dragging && Math.abs(s.vel) > 0.02) {                 // תנופה אחרי שחרור
          s.offset += s.vel * dt;
          s.vel *= Math.pow(0.94, dt / 16);
          s.resumeAt = Math.max(s.resumeAt, now + 1500);
        } else if (!s.dragging) {
          s.vel = 0;
          if (!paused()) { s.offset += (Y ? -s.speed : s.speed) * (opts.dir || 1) * dt; }   // כיוון הגלילה: ימינה (אנכי: למעלה); opts.dir = -1 הפוך
        }
        wrap();
        apply();
      }
      if (visible) { requestAnimationFrame(tick); } else { looping = false; }
    }
    function startLoop() {
      if (looping) { return; }
      looping = true; s.last = 0;
      requestAnimationFrame(tick);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible) { startLoop(); }
      }).observe(box);
    }

    // ----- גרירה (עכבר / מגע / עט) -----
    var DRAG_PX = 6;                         // תנועה קטנה מזה = לחיצה; גדולה = גרירה (ולא מפעילה לחיצות)
    var pid = null, startX = 0, startY = 0, lastX = 0, lastT = 0, moved = 0, captured = false, swallow = false, vertical = false;
    box.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) { return; }
      if (Y && e.pointerType !== 'mouse') { return; }                  // מגע בפס אנכי: לא לוכדים — הדף ממשיך לגלול
      pid = e.pointerId; startX = lastX = Y ? e.clientY : e.clientX; startY = Y ? e.clientX : e.clientY; lastT = performance.now(); moved = 0; captured = false;
      vertical = false;
      s.vel = 0; s.dragging = false;
    });
    box.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pid || vertical) { return; }
      if (!s.W) { return; }                  // פס סטטי (בלי לולאה) — לא גוררים
      var dx = (Y ? e.clientY : e.clientX) - lastX;
      if (!s.dragging && e.pointerType !== 'mouse') {
        // מגע: תנועה ראשונה בעיקר אנכית = גלילת הדף, לא גרירת הפס (ובלי setPointerCapture)
        var adx = Math.abs((Y ? e.clientY : e.clientX) - startX), ady = Math.abs((Y ? e.clientX : e.clientY) - startY);
        if (ady > DRAG_PX && ady * 1.5 > adx) { vertical = true; pid = null; moved = 0; return; }
        if (adx <= DRAG_PX) { return; }
      }
      moved = Math.max(moved, Math.abs((Y ? e.clientY : e.clientX) - startX));
      if (!s.dragging) {
        if (moved <= DRAG_PX) { return; }
        s.dragging = true;
        box.classList.add('is-dragging');
        try { box.setPointerCapture(pid); captured = true; } catch (err) {}
        lastX = Y ? e.clientY : e.clientX; lastT = performance.now();
        return;
      }
      var now = performance.now(), dtm = Math.max(now - lastT, 1);
      s.offset += dx;
      s.vel = 0.7 * s.vel + 0.3 * (dx / dtm);        // מהירות מוחלקת לתנופה
      lastX = Y ? e.clientY : e.clientX; lastT = now;
      wrap(); apply();
    });
    function endDrag(e) {
      if (e.pointerId !== pid) { return; }
      var was = s.dragging;
      pid = null;
      if (captured) { try { box.releasePointerCapture(e.pointerId); } catch (err) {} }
      captured = false; s.dragging = false;
      box.classList.remove('is-dragging');
      if (was) {
        swallow = true;
        setTimeout(function () { swallow = false; }, 50);
        if (Math.abs(s.vel) > 0.6) { s.vel = s.vel > 0 ? 0.6 : -0.6; }
        s.resumeAt = performance.now() + 1500;
      }
    }
    box.addEventListener('pointerup', endDrag);
    box.addEventListener('pointercancel', endDrag);
    box.addEventListener('click', function (e) {
      if (swallow || moved > DRAG_PX) { e.stopPropagation(); e.preventDefault(); }
    }, true);
    box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { s.hover = true; } });   // ריחוף = השהיה
    box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { s.hover = false; } });
    box.addEventListener('wheel', function (e) {                    // גלגלת אופקית / משטח מגע
      if (Y) { return; }                     // פס אנכי: הגלגלת גוללת את הדף
      var dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!dx) { return; }                   // גלילה אנכית רגילה — עוברת לדף
      e.preventDefault();
      s.offset -= dx; s.vel = 0; s.resumeAt = performance.now() + 1500;
      wrap(); apply();
    }, { passive: false });

    startLoop();
    return { state: s, measure: measure, wrap: wrap, apply: apply };
  }

  // שתי שורות: שורה 1 בכיוון הנוכחי, שורה 2 בכיוון ההפוך (opts.dir = -1). אותו מנוע, שני מופעים; ~40px/s. עם ≤3 כרטיסים — שורה אחת סטטית וממורכזת (.is-static).
  var marquee2 = projSection ? projSection.querySelector('.marquee--2') : null;
  var mqTrack2 = marquee2 ? marquee2.querySelector('.marquee-track') : null;
  function mqPaused(box) {
    return function () {
      if (box.classList.contains('is-modal-paused') || box.classList.contains('is-static')) { return true; }
      try { if (box.querySelector(':focus-visible')) { return true; } } catch (err) {}   // פוקוס מקלדת עוצר את הפס
      return false;
    };
  }
  var mqE = (marquee && mqTrack) ? initMarquee(marquee, mqTrack, { speed: 40, isPaused: mqPaused(marquee) }) : null;
  var mqE2 = (marquee2 && mqTrack2) ? initMarquee(marquee2, mqTrack2, { speed: 40, dir: -1, isPaused: mqPaused(marquee2) }) : null;
  var mq = mqE ? mqE.state : {};

  function buildMarquee() {
    var cards = matching();
    if (!marquee || !mqTrack || !cards.length) { return; }
    var two = !!(marquee2 && mqTrack2 && mqE2) && cards.length > 3;     // ≤3 כרטיסים: שורה אחת סטטית וממורכזת

    var vw = marquee.clientWidth || window.innerWidth;
    var step = gmStep(mqTrack, cards[0]);                              // רוחב העיגול נקבע ב-CSS (--gm-circle)

    function makeSet(list, reps, hidden) {
      var frag = document.createDocumentFragment();
      for (var r = 0; r < reps; r++) {
        list.forEach(function (c) {
          var n = c.cloneNode(true);
          n.classList.remove('is-hidden', 'reveal');
          var im = n.querySelector('img');
          if (im) { im.setAttribute('draggable', 'false'); }
          if (hidden || r > 0) {                                  // עותקים כפולים: לא נקראים ולא נכנסים בטאב
            n.setAttribute('aria-hidden', 'true');
            if (n.tagName === 'A' || n.tagName === 'BUTTON') { n.setAttribute('tabindex', '-1'); }
          }
          frag.appendChild(n);
        });
      }
      return frag;
    }
    function fill(box, track, eng, list, stat) {
      box.classList.toggle('is-static', !!stat);
      track.innerHTML = '';
      if (stat) { track.appendChild(makeSet(list, 1, false)); eng.measure(0); eng.state.offset = 0; eng.apply(); return; }
      var reps = Math.max(1, Math.ceil((vw + step) / (step * list.length)));
      track.appendChild(makeSet(list, reps, false));
      track.appendChild(makeSet(list, reps, true));
      eng.measure(reps * list.length);
    }

    if (two) {
      var row1 = cards.filter(function (c, i) { return i % 2 === 0; });
      var row2 = cards.filter(function (c, i) { return i % 2 === 1; });
      marquee2.hidden = false; marquee2.classList.add('is-on');
      fill(marquee, mqTrack, mqE, row1, false);
      fill(marquee2, mqTrack2, mqE2, row2, false);
    } else {
      if (marquee2) { marquee2.classList.remove('is-on'); marquee2.hidden = true; if (mqTrack2) { mqTrack2.innerHTML = ''; } }
      fill(marquee, mqTrack, mqE, cards, true);
    }
  }

  // מציג את התוכן של הלשונית הנוכחית: פס/רשת, או הודעת "בקרוב" כשאין לקוחות במגזר
  function renderSector() {
    sources.forEach(function (c) {                                // שם הלקוח ותיאור העבודה מתחת לעיגול — לפי השפה
      var dd = PDATA[c.getAttribute('data-client')];
      if (!dd) { return; }
      var lg = document.documentElement.getAttribute('lang') || 'he';
      var tr = (lg !== 'he' && dd.i18n && dd.i18n[lg]) || {};
      var tn = c.querySelector('.gm-title'), ts = c.querySelector('.gm-sub');
      var name = tr.name || dd.name;
      if (tn) { tn.textContent = name; }
      if (ts) { ts.textContent = tr.title || dd.title || ''; }
      var im = c.querySelector('img');
      if (im && name) { im.alt = name; }
    });
    var cards = matching();
    var empty = !cards.length;
    if (stage) { stage.classList.toggle('is-empty', empty); }
    if (emptyMsg) { emptyMsg.hidden = !empty; }
    sources.forEach(function (c) { c.classList.toggle('is-hidden', !(currentSector === 'all' || sectorOf(c) === currentSector)); });
    if (!empty && marquee && mqTrack) { buildMarquee(); }
  }
  window.rebuildMarquee = function () { renderSector(); };

  function selectTab(tab, focus) {
    var sector = tab.getAttribute('data-sector');
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
    });
    if (focus) { tab.focus(); }
    if (sector === currentSector) { return; }
    currentSector = sector;
    if (stage) {
      stage.setAttribute('aria-labelledby', tab.id);
      stage.classList.add('is-fading');                 // דהייה החוצה, החלפה, דהייה פנימה — בלי קפיצת פריסה
      setTimeout(function () {
        renderSector();
        stage.classList.remove('is-fading');
      }, reduceMq ? 0 : 180);
    } else {
      renderSector();
    }
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var rtl = document.documentElement.getAttribute('dir') === 'rtl';
      var next = -1;
      if (e.key === 'ArrowRight') { next = rtl ? i - 1 : i + 1; }
      else if (e.key === 'ArrowLeft') { next = rtl ? i + 1 : i - 1; }
      else if (e.key === 'Home') { next = 0; }
      else if (e.key === 'End') { next = tabs.length - 1; }
      if (next < 0 || next >= tabs.length) { return; }
      e.preventDefault();
      selectTab(tabs[next], true);
    });
  });

  if (marquee && mqTrack && projectItems.length) {
    if ('MutationObserver' in window) {
      new MutationObserver(function () { window.rebuildMarquee(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    marquee.hidden = false;
    marquee.classList.add('is-on');
    renderSector();

    var mqTimer;
    var mqW = window.innerWidth;   // במובייל גלילה משנה רק את הגובה (שורת כתובת) — לא בונים מחדש
    window.addEventListener('resize', function () {
      if (window.innerWidth === mqW) { return; }
      mqW = window.innerWidth;
      clearTimeout(mqTimer);
      mqTimer = setTimeout(function () { window.rebuildMarquee(); }, 200);
    });
  } else {
    renderSector();
  }

  /* ---------------------------------------------------------------
     2) גלריה + Lightbox
     --------------------------------------------------------------- */
  var galleryItems = Array.prototype.slice.call(
    document.querySelectorAll('.gallery-item')
  );

  var lightbox      = document.getElementById('lightbox');
  var lightboxImg   = document.getElementById('lightboxImg');
  var lightboxCap   = document.getElementById('lightboxCap');
  var closeBtn      = document.getElementById('lightboxClose');
  var prevBtn       = document.getElementById('lightboxPrev');
  var nextBtn       = document.getElementById('lightboxNext');

  // הגלריה והלייטבוקס קיימים רק בדף הבית — בדפי החטיבות מדלגים
  if (lightbox && lightboxImg && closeBtn && prevBtn && nextBtn) {
    var currentIndex  = 0;

    var lbList = null;      // רשימה מותאמת (למשל תמונות "היום" ב-#about); null = הגלריה

    function showImage(index) {
      var n = lbList ? lbList.length : galleryItems.length;
      // מעבר מעגלי (מהסוף לתחילה ולהיפך)
      if (index < 0) { index = n - 1; }
      if (index >= n) { index = 0; }
      currentIndex = index;

      if (lightboxCap) {                       // כיתוב מתחת לתמונה (למשל שם הפרויקט בגלריה)
        var cap = lbList && lbList[index].caption;
        lightboxCap.textContent = cap || '';
        lightboxCap.hidden = !cap;
      }
      if (lbList) {
        lightboxImg.src = lbList[index].src;
        lightboxImg.alt = lbList[index].alt || '';
        return;
      }
      var img = galleryItems[index].querySelector('img');
      lightboxImg.src = img.getAttribute('src');
      lightboxImg.alt = img.getAttribute('alt') || '';
    }

    function openLightbox(index) {
      showImage(index);
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden'; // מונע גלילת רקע
    }

    // פתיחת רשימת תמונות מותאמת: list = [{src, alt}], index = התמונה הראשונה
    window.openImageLightbox = function (list, index) { lbList = list; openLightbox(index); };

    function closeLightbox() {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    // פתיחה בלחיצה על תמונה בגלריה
    galleryItems.forEach(function (item, index) {
      item.addEventListener('click', function () { lbList = null; openLightbox(index); });
    });

    // כפתורי ניווט וסגירה
    closeBtn.addEventListener('click', closeLightbox);
    prevBtn.addEventListener('click', function () { showImage(currentIndex - 1); });
    nextBtn.addEventListener('click', function () { showImage(currentIndex + 1); });

    // לחיצה על הרקע השחור סוגרת
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) { closeLightbox(); }
    });

    // ניווט במקלדת
    document.addEventListener('keydown', function (e) {
      if (!lightbox.classList.contains('is-open')) { return; }
      if (e.key === 'Escape')     { closeLightbox(); }
      if (e.key === 'ArrowLeft')  { showImage(currentIndex + 1); } // RTL: שמאל = הבא
      if (e.key === 'ArrowRight') { showImage(currentIndex - 1); } // RTL: ימין = הקודם
    });
  }

  /* ---------------------------------------------------------------
     2א) #gallery — שני פסים נעים מתמונות הפרויקטים האמיתיים (js/projects-data.js — המקור היחיד).
         שורה 1 בכיוון הרגיל, שורה 2 בכיוון ההפוך. לחיצה פותחת את ה-lightbox עם שם הפרויקט.
         הרשת הסטטית מוצגת רק כשכפתור "עצירת אנימציות" פעיל (ב-CSS).
     --------------------------------------------------------------- */
  var galSec = document.getElementById('gallery');
  var galGrid = galSec ? galSec.querySelector('.gal-grid') : null;
  if (galGrid && window.PROJECTS_DATA) {
    var GAL_MIN = 500;                                   // תמונות קטנות מזה (בצד הקצר) לא נכנסות
    var galLang = function () { return document.documentElement.getAttribute('lang') || 'he'; };
    var galName = function (slug) {
      var c = window.PROJECTS_DATA[slug] || {}, tr = c.i18n && c.i18n[galLang()];
      return (tr && tr.name) || c.name || '';
    };
    // תמונות לפי פרויקט (בלי קטנות ובלי כפולות), מחולקות לסירוגין בין שתי השורות
    var galSeen = {}, galRows = [{}, {}], galN = 0;     // מונה משותף — שתי השורות כמעט שוות
    // מקור התמונות: טבלת gallery_items מהמסד (cms-data.js) כשנערכה; אחרת תמונות הפרויקטים (כמו היום)
    var galSource = window.PROJECTS_DATA;
    if (window.GALLERY_ITEMS && window.GALLERY_ITEMS.length) {
      galSource = {};
      window.GALLERY_ITEMS.forEach(function (g) {
        var k = g.slug || '_';
        var base = window.PROJECTS_DATA[k] || {};
        (galSource[k] = galSource[k] || { name: base.name || '', images: [] }).images.push({ src: g.src, alt: g.alt, width: g.width, height: g.height });
      });
    }
    Object.keys(galSource).forEach(function (slug) {
      var c = galSource[slug];
      (c.images || []).forEach(function (im, i) {
        var src = typeof im === 'string' ? im : im.src;
        if (!src || galSeen[src]) { return; }
        if (im.width && im.height && Math.min(im.width, im.height) < GAL_MIN) { return; }
        galSeen[src] = true;
        var row = galRows[galN++ % 2];
        (row[slug] = row[slug] || []).push({ src: src, slug: slug, alt: (im.alt || (c.name + ' - תמונה ' + (i + 1))) });
      });
    });
    // ערבוב: בכל צעד — הפרויקט עם הכי הרבה תמונות שנשארו, ולא אותו פרויקט כמו התמונה הקודמת
    var galMix = function (groups) {
      var out = [], last = null;
      var left = function () { return Object.keys(groups).filter(function (k) { return groups[k].length; }); };
      for (var ks = left(); ks.length; ks = left()) {
        ks.sort(function (a, b) { return groups[b].length - groups[a].length; });
        var k = (ks[0] !== last || ks.length === 1) ? ks[0] : ks[1];
        out.push(groups[k].shift()); last = k;
      }
      return out;
    };
    var galLists = galRows.map(galMix);
    var galAll = galLists[0].concat(galLists[1]);        // ה-lightbox עובר על כל תמונות הגלריה
    galAll.forEach(function (p, i) { p.i = i; });

    var galAlt = function (p) {
      var name = galName(p.slug);
      return window.gmPhotoCaption ? window.gmPhotoCaption(p.alt, name) : (p.alt || name);
    };
    var galTile = function (p, hidden) {                // עיגול (.gm-circle) + שם הפרויקט מתחתיו
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'gm-item gm-gal';
      b.setAttribute('data-gi', p.i);
      if (hidden) { b.setAttribute('aria-hidden', 'true'); b.setAttribute('tabindex', '-1'); }
      else { b.setAttribute('aria-label', galAlt(p)); }
      var c = document.createElement('span');
      c.className = 'gm-circle';
      var img = document.createElement('img');
      img.src = p.src; img.alt = hidden ? '' : galAlt(p);
      img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false;
      c.appendChild(img);
      var t = document.createElement('span');
      t.className = 'gm-title';
      t.textContent = galName(p.slug);
      b.appendChild(c);
      b.appendChild(t);
      return b;
    };
    if ('MutationObserver' in window) {                 // החלפת שפה — שמות הפרויקטים מתחת לעיגולים
      new MutationObserver(function () {
        Array.prototype.forEach.call(galSec.querySelectorAll('.gm-gal'), function (b) {
          var p = galAll[+b.getAttribute('data-gi')], t = b.querySelector('.gm-title'), name = p ? galName(p.slug) : '';
          if (t && t.textContent !== name) { t.textContent = name; }
          if (p && b.getAttribute('aria-hidden') !== 'true') {
            var alt = galAlt(p);
            b.setAttribute('aria-label', alt);
            var im = b.querySelector('img');
            if (im) { im.alt = alt; }
          }
        });
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
    galAll.forEach(function (p) { galGrid.appendChild(galTile(p, false)); });

    galSec.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('.gm-gal[data-gi]') : null;
      if (!t || !window.openImageLightbox) { return; }
      window.openImageLightbox(galAll.map(function (p) {
        var name = galName(p.slug);
        return { src: p.src, alt: galAlt(p), caption: name };
      }), +t.getAttribute('data-gi'));
    });

    var galBoxes = galSec.querySelectorAll('.gal-marquee');
    var galBuilds = [];
    Array.prototype.forEach.call(galBoxes, function (box, r) {
      var track = box.querySelector('.gal-track'), list = galLists[r];
      if (!track || !list.length) { return; }
      var eng = initMarquee(box, track, {
        dir: r === 1 ? -1 : 1,
        isPaused: function () {
          if (document.querySelector('#lightbox.is-open')) { return true; }
          try { if (box.querySelector(':focus-visible')) { return true; } } catch (err) {}
          return false;
        }
      });
      var set = function (reps, firstReal) {
        var f = document.createDocumentFragment();
        for (var k = 0; k < reps; k++) {
          list.forEach(function (p) { f.appendChild(galTile(p, !(firstReal && k === 0))); });
        }
        return f;
      };
      galBuilds.push(function () {
        track.innerHTML = '';
        track.appendChild(set(1, false));
        var a = track.children[0], b = track.children[1];
        var step = (a && b) ? Math.abs(b.offsetLeft - a.offsetLeft) : 294;
        var vw = box.clientWidth || window.innerWidth;
        var reps = Math.max(1, Math.ceil((vw + step) / (step * list.length)));
        track.innerHTML = '';
        track.appendChild(set(reps, true));
        track.appendChild(set(reps, false));
        eng.measure(reps * list.length);
      });
      box.hidden = false;
      box.classList.add('is-on');
    });
    if (galBuilds.length) {
      galGrid.classList.add('is-replaced');
      var galBuild = function () { galBuilds.forEach(function (f) { f(); }); };
      galBuild();
      var galW = window.innerWidth, galT;
      window.addEventListener('resize', function () {
        if (window.innerWidth === galW) { return; }
        galW = window.innerWidth; clearTimeout(galT); galT = setTimeout(galBuild, 200);
      });
    }
  }

  /* ---------------------------------------------------------------
     3) טופס "שירות לקוחות" — בדיקת השדות ושליחה לשרת (action: submit-inquiry ב-/api/upload-url)
     --------------------------------------------------------------- */
  var contactForm = document.getElementById('contactForm');
  var formSuccess = document.getElementById('formSuccess');

  var FE = window.GMFormErrors;                   // הודעות שגיאה ליד השדה + קפיצה לשדה הראשון (js/form-errors.js)
  if (contactForm) {
    var cf = function (id) { return document.getElementById(id); };
    function requiredContactField(id, key, label) {
      var field = cf(id);
      return { el: field, check: function () { return FE.V.required(field.value, window.gmT(key, label)); } };
    }
    // "מתי נוח לכם לביקור?" (לא חובה): ממחר ועד 60 יום לפי שעון ישראל, בלי שבת, בלי תאריך כפול
    var israelDay = function (ahead) {
      var today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      return new Date(Date.parse(today + 'T12:00:00Z') + ahead * 86400000).toISOString().slice(0, 10);
    };
    var prefLimits = function () {
      [1, 2, 3].forEach(function (n) { var el = cf('prefDate' + n); if (el) { el.min = israelDay(1); el.max = israelDay(60); } });
    };
    prefLimits();
    function prefRule(n) {
      var el = cf('prefDate' + n);
      return { el: el, check: function () {
        if (el.validity && el.validity.badInput) { return window.gmT('f_when_bad', 'תאריך לא תקין'); }
        var v = el.value;
        if (!v) { return ''; }
        prefLimits();                                          // דף שנשאר פתוח מעבר לחצות
        if (v < el.min) { return window.gmT('f_when_past', 'בחרו תאריך ממחר ואילך'); }
        if (v > el.max) { return window.gmT('f_when_far', 'אפשר לבחור תאריך עד 60 יום קדימה'); }
        if (new Date(v + 'T12:00:00Z').getUTCDay() === 6) { return window.gmT('f_when_sat', 'לא קובעים ביקורים בשבת'); }
        for (var i = 1; i < n; i++) { if (cf('prefDate' + i).value === v) { return window.gmT('f_when_dup', 'התאריך הזה כבר נבחר'); } }
        return '';
      } };
    }
    var contactFE = FE ? FE.attach(contactForm, [
      requiredContactField('firstName', 'f_first', 'שם'),
      requiredContactField('lastName', 'f_lastname', 'שם משפחה'),
      { el: cf('contactPhone'), check: function () {   // נייד ישראלי בלבד: 05X-XXXXXXX
        var v = cf('contactPhone').value;
        if (!v.trim()) { return FE.V.required(v, window.gmT('f_phone', 'טלפון')); }
        return /^05\d{8}$/.test(v.replace(/[\s\-().]/g, '').replace(/^\+972/, '0')) ? '' : window.gmT('fe_phone', 'מספר טלפון לא תקין – יש להזין 10 ספרות (05X-XXXXXXX)');
      } },
      { el: cf('contactEmail'), check: function () {
        var v = cf('contactEmail').value;
        return v.trim() ? FE.V.email(v) : FE.V.required(v, window.gmT('f_email', 'דוא"ל'));
      } },
      requiredContactField('contactCity', 'f_contact_city', 'עיר'),
      requiredContactField('contactAddress', 'f_contact_address', 'כתובת'),
      requiredContactField('contactBuilding', 'f_contact_building', 'מספר בניין'),
      requiredContactField('contactFloor', 'f_contact_floor', 'קומה'),
      requiredContactField('contactApartment', 'f_contact_apartment', 'מספר דירה'),
      { el: cf('clientType'), check: function () {
        return /^(private|business|house-committee)$/.test(cf('clientType').value) ? '' : window.gmT('f_client_choose', 'בחרו סוג לקוח');
      } },
      requiredContactField('inquiry', 'f_inquiry', 'מהות הפנייה'),
      { el: cf('contactNotify'), check: function () {   // לפחות ערוץ עדכון אחד
        return cf('notifyEmail').checked || cf('notifyWhatsapp').checked ? '' : window.gmT('f_notify_req', 'בחרו לפחות דרך אחת לקבלת עדכונים');
      } },
      prefRule(1), prefRule(2), prefRule(3),
      { el: cf('contactConsent'), check: function () {
        return cf('contactConsent').checked ? '' : window.gmT('ct_consent_req', 'יש לאשר את מדיניות הפרטיות');
      } }
    ]) : null;

    if (FE) {
      ['notifyEmail', 'notifyWhatsapp'].forEach(function (id) {
        cf(id).addEventListener('change', function () { if (cf('notifyEmail').checked || cf('notifyWhatsapp').checked) { FE.clear(cf('contactNotify')); } });
      });
    }

    var contactSubmit = cf('contactSubmit');
    var contactSending = false;
    var contactState = null;                      // { key, number } — כדי שההודעה תתורגם גם אחרי החלפת שפה
    var CONTACT_MSG = {
      ct_sent: 'תודה! פנייתכם התקבלה (מספר {n}). נחזור אליכם בהקדם.',
      ct_sent_plain: 'תודה! פנייתכם התקבלה. נחזור אליכם בהקדם.',
      ct_err_rate: 'נשלחו יותר מדי פניות. נסו שוב בעוד שעה, או התקשרו אלינו.',
      ct_err_send: 'לא הצלחנו לשלוח את הפנייה. נסו שוב, או התקשרו אלינו.'
    };
    // שדה שהשרת דחה → השדה בטופס (הודעה לידו וקפיצה אליו)
    var CONTACT_FIELDS = {
      firstName: 'firstName', lastName: 'lastName', phone: 'contactPhone', email: 'contactEmail', city: 'contactCity',
      street: 'contactAddress', building: 'contactBuilding', floor: 'contactFloor', apartment: 'contactApartment',
      clientType: 'clientType', contactPerson: 'contactPerson', contactRole: 'contactRole', message: 'inquiry',
      consentPrivacy: 'contactConsent', serviceType: 'contactServiceType', paymentMethod: 'contactPaymentMethod', notify: 'contactNotify', preferredDates: 'prefDate1', preferredTimes: 'contactTimes'
    };
    var showContactState = function () {
      formSuccess.hidden = !contactState;
      if (!contactState) { return; }
      formSuccess.classList.toggle('is-error', contactState.key.indexOf('ct_sent') !== 0);
      formSuccess.textContent = window.gmFill(contactState.key, { n: '\u2066#' + contactState.number + '\u2069' }, CONTACT_MSG[contactState.key]);
    };
    if ('MutationObserver' in window) {
      new MutationObserver(showContactState).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
    var contactBusy = function (on) {
      contactSending = on;
      contactSubmit.disabled = on;
      contactSubmit.setAttribute('data-i18n', on ? 'car_sending' : 'f_submit');
      contactSubmit.textContent = on ? window.gmT('car_sending', 'שולח…') : window.gmT('f_submit', 'שלח');
    };

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (contactSending) { return; }
      contactState = null;
      showContactState();

      // בדיקת השדות — הודעה מתחת לכל שדה וקפיצה לראשון
      if (contactFE ? !contactFE.check() : !contactForm.checkValidity()) {
        if (!contactFE) { contactForm.reportValidity(); }
        return;
      }

      var val = function (id) { var el = cf(id); return el ? el.value.trim() : ''; };
      var service = cf('contactServiceType');
      var payload = {
        action: 'submit-inquiry',
        firstName: val('firstName'), lastName: val('lastName'), phone: val('contactPhone'), email: val('contactEmail'),
        city: val('contactCity'), street: val('contactAddress'), building: val('contactBuilding'), floor: val('contactFloor'),
        apartment: val('contactApartment'), clientType: val('clientType'), contactPerson: val('contactPerson'),
        contactRole: val('contactRole'), message: val('inquiry'),
        serviceType: service && !service.disabled ? service.value : '', paymentMethod: val('contactPaymentMethod'),
        notifyEmail: cf('notifyEmail').checked, notifyWhatsapp: cf('notifyWhatsapp').checked,
        preferredDates: [1, 2, 3].map(function (n) { return val('prefDate' + n); }).filter(Boolean),
        preferredTimes: Array.prototype.map.call(contactForm.querySelectorAll('.pref-time:checked'), function (x) { return x.value; }),
        consentPrivacy: cf('contactConsent').checked, botField: contactForm.querySelector('input[name="bot-field"]').value,
        sourcePage: location.pathname
      };
      var abort = window.AbortController ? new AbortController() : null;
      var timer = abort ? setTimeout(function () { abort.abort(); }, 20000) : 0;
      contactBusy(true);
      fetch('/api/upload-url', {
        method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), signal: abort ? abort.signal : undefined
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (res.ok && data.ok) { return data; }
          var err = new Error('send'); err.status = res.status; err.code = String(data.error || ''); err.he = data.message || '';
          throw err;
        });
      }).then(function (data) {
        contactForm.reset();
        if (service) { service.value = ''; service.dispatchEvent(new Event('change')); }
        if (contactFE) { contactFE.reset(); }
        contactState = data.number ? { key: 'ct_sent', number: data.number } : { key: 'ct_sent_plain' };
        showContactState();
        formSuccess.scrollIntoView({ block: 'nearest' });
      }).catch(function (err) {
        var bad = /^bad_field:(\w+)$/.exec(err.code || '');
        var el = bad && cf(CONTACT_FIELDS[bad[1]]);
        if (el && FE) {
          // ההודעה מהשרת בעברית; בשפות אחרות — הודעה כללית ליד אותו שדה
          FE.set(el, (window.gmLang() === 'he' && err.he) || window.gmT('ct_err_field', 'ערך לא תקין — בדקו את השדה'));
          FE.jump(el);
          return;
        }
        contactState = { key: err.status === 429 ? 'ct_err_rate' : 'ct_err_send' };
        showContactState();
        formSuccess.scrollIntoView({ block: 'nearest' });
      }).then(function () {
        clearTimeout(timer);
        contactBusy(false);
      });
    });
    if (contactSubmit) { contactSubmit.disabled = false; }
  }

  /* ---------------------------------------------------------------
     4) תפריט המבורגר (מובייל)
     --------------------------------------------------------------- */
  var navToggle = document.getElementById('navToggle');
  var mainNav   = document.getElementById('mainNav');
  var rootEl    = document.documentElement;
  var desktopMq = window.matchMedia('(min-width: 1024px)');

  function setNav(open) {
    mainNav.classList.toggle('is-open', open);
    navToggle.classList.toggle('is-open', open);
    rootEl.classList.toggle('nav-open', open);      // נעילת גלילת הרקע
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', window.gmT ? window.gmT(open ? 'nav_close' : 'nav_open', open ? 'סגירת תפריט' : 'פתיחת תפריט') : (open ? 'סגירת תפריט' : 'פתיחת תפריט'));
  }

    if (navToggle && mainNav) {
    navToggle.addEventListener('click', function () {
      setNav(!mainNav.classList.contains('is-open'));
    });
    if ('MutationObserver' in window) {
      new MutationObserver(function () { setNav(mainNav.classList.contains('is-open')); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    // סגירת התפריט אחרי לחיצה על קישור; קטגוריות "בקרוב" (data-soon) — לחיצה לא עושה כלום
    mainNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function (e) {
        if (link.hasAttribute('data-soon')) { e.preventDefault(); return; }
        setNav(false);
      });
    });

    // סגירה במקש Escape (והחזרת המיקוד להמבורגר)
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mainNav.classList.contains('is-open')) {
        setNav(false);
        navToggle.focus();
      }
    });

    // מעבר לדסקטופ בזמן שהמגירה פתוחה — סוגרים ומשחררים את הגלילה
    var onMq = function () { if (desktopMq.matches) { setNav(false); } };
    if (desktopMq.addEventListener) { desktopMq.addEventListener('change', onMq); }
    else if (desktopMq.addListener) { desktopMq.addListener(onMq); }
  }


  /* ---------------------------------------------------------------
     5) דרושים — לחיצה על כרטיס תפקיד (או על "לפרטים") פותחת חלון פרטים
        (אותו מראה כמו חלון הפרויקט: .proj-modal). התוכן מ-js/careers-data.js.
        בתחתית החלון טופס "הגשת מועמדות" אחד לכל התפקידים: התחום נקבע לפי
        התפקיד (שדה לקריאה בלבד + role נסתר). בלי שרת — הודעת תודה בתוך החלון.
     --------------------------------------------------------------- */
  var careersSec = document.getElementById('careers');
  var CDATA      = window.CAREERS_DATA || null;

  if (careersSec && CDATA) {
    var CT = function (key, fallback) {
      var lang = document.documentElement.getAttribute('lang') || 'he';
      var e = window.GAD_T && window.GAD_T[key];
      return (e && e[lang]) || fallback;
    };

    var rm = document.createElement('div');
    rm.className = 'proj-modal role-modal';
    rm.id = 'roleModal';
    rm.hidden = true;
    rm.innerHTML =
      '<div class="proj-modal__backdrop" data-rm-close></div>' +
      '<div class="proj-modal__box role-modal__box" role="dialog" aria-modal="true" aria-labelledby="roleModalTitle" tabindex="-1">' +
        '<button type="button" class="proj-modal__x" data-rm-close>&times;</button>' +
        '<div class="role-modal__head">' +
          '<span class="role-icon" aria-hidden="true"></span>' +
          '<h2 class="proj-modal__name" id="roleModalTitle"></h2>' +
          '<p class="role-modal__intro"></p>' +
        '</div>' +
        '<div class="role-modal__body"></div>' +
        '<form class="contact-form role-form" name="careers-application" method="POST" action="/" enctype="multipart/form-data" novalidate>' +
          '<p class="role-form__hp" hidden><label>Leave empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>' +
          '<h3 class="role-modal__h role-form__title"></h3>' +
          '<div class="role-form__row">' +
            '<div class="form-field">' +
              '<label for="roleFormName" data-rf="car_f_name"></label>' +
              '<input type="text" id="roleFormName" name="name" autocomplete="name" required>' +
            '</div>' +
            '<div class="form-field">' +
              '<label for="roleFormPhone" data-rf="f_phone"></label>' +
              '<input type="tel" id="roleFormPhone" name="phone" autocomplete="tel" placeholder="05X-XXXXXXX" required>' +
            '</div>' +
          '</div>' +
          '<div class="form-field">' +
            '<label for="roleFormField" data-rf="car_f_field"></label>' +
            '<input type="text" id="roleFormField" class="role-form__chip" readonly tabindex="-1">' +
            '<input type="hidden" name="role">' +
          '</div>' +
          '<div class="form-field">' +
            '<label for="roleFormCv" data-rf="car_cv"></label>' +
            '<div class="cv-drop">' +
              '<input type="file" id="roleFormCv" name="cv" class="cv-drop__input" aria-required="true" aria-describedby="roleFormCvHint roleFormCvErr"' +
                ' accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">' +
              '<div class="cv-drop__empty">' +
                '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V4"/><path d="m7 9 5-5 5 5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>' +
                '<span class="cv-drop__text" id="roleFormCvHint" data-rf="car_cv_hint"></span>' +
                '<span class="cv-drop__types" data-rf="car_cv_types"></span>' +
              '</div>' +
              '<div class="cv-drop__file" hidden>' +
                '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>' +
                '<span class="cv-drop__meta"><span class="cv-drop__name" dir="auto"></span><span class="cv-drop__size"></span></span>' +
                '<button type="button" class="cv-drop__x">&times;</button>' +
              '</div>' +
            '</div>' +
            '<p class="cv-drop__err" id="roleFormCvErr" role="alert" hidden></p>' +
          '</div>' +
          '<button type="submit" class="btn btn-primary form-submit" data-rf="car_submit"></button>' +
          '<p class="form-success role-form__ok" role="status" hidden></p>' +
        '</form>' +
      '</div>';
    document.body.appendChild(rm);

    var rmBox   = rm.querySelector('.proj-modal__box');
    var rmX     = rm.querySelector('.proj-modal__x');
    var rmIcon  = rm.querySelector('.role-icon');
    var rmTitle = rm.querySelector('.proj-modal__name');
    var rmIntro = rm.querySelector('.role-modal__intro');
    var rmBody  = rm.querySelector('.role-modal__body');
    var rmForm  = rm.querySelector('.role-form');
    var rmChip  = rm.querySelector('.role-form__chip');
    var rmRoleIn = rmForm.querySelector('input[name="role"]');
    var rmOk    = rm.querySelector('.role-form__ok');
    var rmSubmit = rmForm.querySelector('.form-submit');
    var cvInput = rm.querySelector('.cv-drop__input');
    var cvDrop  = rm.querySelector('.cv-drop');
    var cvEmpty = rm.querySelector('.cv-drop__empty');
    var cvFileBox = rm.querySelector('.cv-drop__file');
    var cvErr   = rm.querySelector('.cv-drop__err');
    var cvX     = rm.querySelector('.cv-drop__x');
    var CV_MAX  = 5 * 1024 * 1024;
    var rmRole = null, rmFrom = null, rmStatus = null, cvErrKey = null;

    var THANKS = 'תודה! קורות החיים התקבלו לתפקיד {role}. נחזור אליכם בהקדם.';
    var CV_ERR = { car_cv_err_type: 'ניתן להעלות קבצי PDF או Word בלבד', car_cv_err_size: 'הקובץ גדול מ-5MB', car_cv_req: 'יש לצרף קובץ קורות חיים' };

    // ----- העלאת קורות חיים: לחיצה / גרירה, PDF או Word בלבד, עד 5MB -----
    function cvSize(n) { return n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1024 / 1024).toFixed(1) + ' MB'; }
    function cvShowErr(key) {
      cvErrKey = key;
      cvErr.textContent = key ? CT(key, CV_ERR[key]) : '';
      cvErr.hidden = !key;
      cvDrop.classList.toggle('is-invalid', !!key);
    }
    function cvRender() {
      var f = cvInput.files && cvInput.files[0];
      cvDrop.classList.toggle('has-file', !!f);
      cvEmpty.hidden = !!f;
      cvFileBox.hidden = !f;
      if (f) {
        cvFileBox.querySelector('.cv-drop__name').textContent = f.name;
        cvFileBox.querySelector('.cv-drop__size').textContent = cvSize(f.size);
      }
    }
    function cvClear() { cvInput.value = ''; cvRender(); }
    function cvCheck() {                                 // true אם הקובץ תקין (או שעדיין אין קובץ)
      var f = cvInput.files && cvInput.files[0];
      if (!f) { cvRender(); return true; }
      if (!/\.(pdf|docx?)$/i.test(f.name)) { cvClear(); cvShowErr('car_cv_err_type'); return false; }
      if (f.size > CV_MAX) { cvClear(); cvShowErr('car_cv_err_size'); return false; }
      cvShowErr(null);
      cvRender();
      return true;
    }
    cvInput.addEventListener('change', cvCheck);
    cvDrop.addEventListener('click', function (e) {
      if (e.target.closest('.cv-drop__x') || e.target === cvInput) { return; }
      cvInput.click();
    });
    cvX.addEventListener('click', function () { cvClear(); cvShowErr(null); cvInput.focus(); });
    ['dragenter', 'dragover'].forEach(function (ev) {
      cvDrop.addEventListener(ev, function (e) { e.preventDefault(); cvDrop.classList.add('is-drag'); });
    });
    ['dragleave', 'dragend'].forEach(function (ev) {
      cvDrop.addEventListener(ev, function (e) { if (!cvDrop.contains(e.relatedTarget)) { cvDrop.classList.remove('is-drag'); } });
    });
    cvDrop.addEventListener('drop', function (e) {
      e.preventDefault();
      cvDrop.classList.remove('is-drag');
      var files = e.dataTransfer && e.dataTransfer.files;
      if (!files || !files.length) { return; }
      var dt = new DataTransfer();                       // קובץ אחד בלבד
      dt.items.add(files[0]);
      cvInput.files = dt.files;
      cvCheck();
    });
    // קובץ שנזרק מחוץ לתיבה לא נפתח בלשונית במקום האתר
    rm.addEventListener('dragover', function (e) { e.preventDefault(); });
    rm.addEventListener('drop', function (e) { e.preventDefault(); });

    function roleHe() { var e = window.GAD_T && window.GAD_T['car_' + rmRole]; return (e && e.he) || roleName(); }
    function showStatus() {
      rmOk.hidden = !rmStatus;
      rmOk.classList.toggle('is-error', rmStatus === 'fail' || rmStatus === 'wait');
      if (rmStatus === 'ok') { rmOk.textContent = CT('car_thanks', THANKS).replace('{role}', roleName()); }
      else if (rmStatus === 'fail') { rmOk.textContent = CT('car_fail', 'השליחה נכשלה, נסו שוב.'); }
      else if (rmStatus === 'wait') { rmOk.textContent = CT('car_wait', 'נא להמתין חצי דקה לפני שליחה נוספת'); }
    }

    function rmList(heading, items) {
      if (!items || !items.length) { return; }
      var h = document.createElement('h3');
      h.className = 'role-modal__h';
      h.textContent = heading;
      var ul = document.createElement('ul');
      ul.className = 'role-modal__list';
      items.forEach(function (txt) {
        var li = document.createElement('li');
        li.textContent = txt;
        ul.appendChild(li);
      });
      rmBody.appendChild(h);
      rmBody.appendChild(ul);
    }

    function roleName() {
      var card = careersSec.querySelector('.role-card[data-role="' + rmRole + '"]');
      var cardTitle = card ? card.querySelector('h3') : null;
      return CT('car_' + rmRole, cardTitle ? cardTitle.textContent : '');
    }

    function renderRole() {
      var all = CDATA.roles && CDATA.roles[rmRole];
      if (!all) { return; }
      var lang = document.documentElement.getAttribute('lang') || 'he';
      var d = all[lang] || all.he;
      var card = careersSec.querySelector('.role-card[data-role="' + rmRole + '"]');
      var cardIcon = card ? card.querySelector('.role-icon') : null;
      rmIcon.innerHTML = cardIcon ? cardIcon.innerHTML : '';
      rmTitle.textContent = roleName();
      rmIntro.textContent = d.intro || '';
      rmIntro.hidden = !d.intro;
      rmBody.innerHTML = '';
      rmList(CT('car_req', 'דרישות התפקיד'), d.req);
      rmList(CT('car_adv', 'יתרון'), d.adv);
      rmList(CT('car_offer', 'מה אנחנו מציעים'), (CDATA.offer && (CDATA.offer[lang] || CDATA.offer.he)) || []);

      // טופס: טקסטים לפי שפה, התחום לפי התפקיד
      rmForm.querySelector('.role-form__title').textContent = CT('car_apply', 'הגשת מועמדות');
      rmForm.querySelectorAll('[data-rf]').forEach(function (el) { el.textContent = CT(el.getAttribute('data-rf'), el.textContent); });
      rm.querySelector('#roleFormName').placeholder = CT('car_f_name', 'שם מלא');
      rmChip.value = roleName();
      rmRoleIn.value = roleHe();
      cvX.setAttribute('aria-label', CT('car_cv_remove', 'הסרת הקובץ'));
      if (cvErrKey) { cvShowErr(cvErrKey); }
      showStatus();
      rmX.setAttribute('aria-label', CT('pm_close', 'סגירה'));
    }

    // קישור ישיר לחלון: careers.html#role-<slug> · #join-team · #join-contractor; סגירת החלון מוחקת את ה-hash
    var ROLE_SLUG = { r4: 'office', r1: 'site-manager', r3: 'engineers' };
    var setHash = function (h) {
      if (!history.replaceState) { return; }
      history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : ''));
    };

    function openRole(role, from) {
      if (!CDATA.roles || !CDATA.roles[role]) { return; }
      if (ROLE_SLUG[role]) { setHash('role-' + ROLE_SLUG[role]); }
      rmRole = role;
      rmFrom = from;
      rmStatus = null;
      rmForm.reset();
      if (rmFE) { rmFE.reset(); }
      cvShowErr(null);
      cvRender();
      renderRole();
      rmBox.scrollTop = 0;
      rm.hidden = false;
      void rm.offsetWidth;
      rm.classList.add('is-open');
      document.documentElement.classList.add('modal-open');
      rmBox.focus();
    }

    function closeRole() {
      if (rm.hidden) { return; }
      rm.classList.remove('is-open');
      rm.hidden = true;
      document.documentElement.classList.remove('modal-open');
      setHash('');
      if (rmFrom && rmFrom.focus) { rmFrom.focus(); }
      rmFrom = null;
    }

    // כל הכרטיס לחיץ; הכפתור "לפרטים" בתוכו הוא נקודת הכניסה למקלדת
    careersSec.querySelectorAll('.role-card[data-role]').forEach(function (card) {
      var btn = card.querySelector('.role-btn');
      card.addEventListener('click', function () {
        openRole(card.getAttribute('data-role'), btn || card);
      });
    });

    /* ----- חלונות 4–5: "צוות בית משותף" / "קבלן בית משותף" (בתוך #careers ב-HTML, אותו עיצוב כמו חלון התפקיד) ----- */
    var CW = { team: document.getElementById('joinTeamModal'), contractor: document.getElementById('joinContractorModal') };
    var CW_HASH = { team: 'join-team', contractor: 'join-contractor' };
    var cwOpen = null, cwFrom = null;
    var DSC = window.dataStore;

    // חלון הצוות: "דרישות" + "יתרון" — מתוכן התפקיד "קבלני משנה ובעלי מקצוע" (careers-data.js, r2), לפי השפה
    var teamLists = CW.team ? CW.team.querySelector('[data-team-lists]') : null;
    function renderTeamLists() {
      if (!teamLists) { return; }
      var all = CDATA.roles && CDATA.roles.r2;
      var lang = document.documentElement.getAttribute('lang') || 'he';
      var d = all ? (all[lang] || all.he) : null;
      teamLists.innerHTML = '';
      if (!d) { return; }
      [['car_req', 'דרישות התפקיד', d.req], ['car_adv', 'יתרון', d.adv]].forEach(function (x) {
        if (!x[2] || !x[2].length) { return; }
        var h = document.createElement('h3'); h.className = 'role-modal__h'; h.textContent = CT(x[0], x[1]);
        var ul = document.createElement('ul'); ul.className = 'role-modal__list';
        x[2].forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
        teamLists.appendChild(h); teamLists.appendChild(ul);
      });
    }
    // תחום מקצועי (צוות): מרשימת התחומים היחידה — תחום אחד (תיבת בחירה, js/field-select.js)
    var teamMount = document.getElementById('teamField');
    var teamFieldErr = document.getElementById('teamFieldErr');
    var teamSel = teamMount && DSC && window.FieldSelect ? window.FieldSelect.create({
      mount: teamMount, multiple: false, labelId: 'teamFieldLabel', errorId: 'teamFieldErr', placeholder: 'car_f_pick',
      options: DSC.TENDER_FIELDS.map(function (f) { return { value: f.name, key: f.key }; }),
      onChange: function (v) { if (v.length) { teamFieldErr.hidden = true; teamSel.invalid(false); if (window.GMFormErrors) { window.GMFormErrors.clear(teamMount); } } }
    }) : null;

    function cwShow(kind, from) {
      var m = CW[kind];
      if (!m) { return; }
      if (cwOpen) { cwHide(true); }
      cwOpen = kind;
      cwFrom = from || null;
      if (kind === 'team') { renderTeamLists(); }
      m.querySelector('.proj-modal__x').setAttribute('aria-label', CT('pm_close', 'סגירה'));
      var box = m.querySelector('.proj-modal__box');
      box.scrollTop = 0;
      m.hidden = false;
      void m.offsetWidth;
      m.classList.add('is-open');
      document.documentElement.classList.add('modal-open');
      box.focus({ preventScroll: true });
      setHash(CW_HASH[kind]);
    }
    function cwHide(keepHash) {
      var m = cwOpen && CW[cwOpen];
      if (!m) { return; }
      m.classList.remove('is-open');
      m.hidden = true;
      document.documentElement.classList.remove('modal-open');
      cwOpen = null;
      if (!keepHash) { setHash(''); }
      if (cwFrom && cwFrom.focus) { cwFrom.focus({ preventScroll: true }); }
      cwFrom = null;
    }
    careersSec.querySelectorAll('.role-card[data-window]').forEach(function (card) {
      var btn = card.querySelector('.role-btn');
      card.addEventListener('click', function () { cwShow(card.getAttribute('data-window'), btn || card); });
    });
    Object.keys(CW).forEach(function (k) {
      if (!CW[k]) { return; }
      CW[k].addEventListener('click', function (e) { if (e.target.closest('[data-cw-close]')) { cwHide(); } });
    });
    document.addEventListener('keydown', function (e) {
      if (!cwOpen) { return; }
      var m = CW[cwOpen];
      if (e.key === 'Escape') { e.stopPropagation(); cwHide(); return; }
      if (e.key !== 'Tab') { return; }                   // מלכודת פוקוס
      var g = Array.prototype.filter.call(m.querySelectorAll('button, input:not([type="hidden"]), select, a[href]'),
        function (el) { return !el.disabled && el.offsetParent !== null; });
      if (!g.length) { return; }
      var gf = g[0], gl = g[g.length - 1], box = m.querySelector('.proj-modal__box');
      if (e.shiftKey && (document.activeElement === gf || document.activeElement === box)) { e.preventDefault(); gl.focus(); }
      else if (!e.shiftKey && document.activeElement === gl) { e.preventDefault(); gf.focus(); }
    }, true);
    if ('MutationObserver' in window) {
      new MutationObserver(function () { if (cwOpen === 'team') { renderTeamLists(); } })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    // טופס הצוות — נשמר במסד הנתונים כ-type "team" (בלי מנוי, בלי גישה למכרזים)
    var teamForm = document.getElementById('teamForm');
    var teamOk = document.getElementById('teamSuccess');
    if (teamForm) {
      var teamErr = formErrEl(teamOk);
      var tv = function (id) { return document.getElementById(id).value; };
      var teamFE = FE ? FE.attach(teamForm, [
        { el: document.getElementById('teamName'), check: function () { return FE.V.required(tv('teamName'), window.gmT('car_f_name', 'שם מלא')); } },
        { el: document.getElementById('teamPhone'), check: function () { return FE.V.phone(tv('teamPhone')); } },
        { el: teamMount, own: 'teamFieldErr', check: function () {   // תחום חובה — ההודעה הקיימת מתחת לתיבה
          var bad = !!teamSel && !teamSel.value().length;
          teamFieldErr.hidden = !bad;
          if (teamSel) { teamSel.invalid(bad); }
          return bad ? 'field' : '';
        } },
        { el: document.getElementById('teamYears'), check: function () {
          var y = String(tv('teamYears')).trim();
          return y === '' ? window.gmT('car_err_years', 'יש למלא ניסיון בשנים') : /^\d{1,2}$/.test(y) && Number(y) <= 60 ? '' : window.gmT('car_err_years_n', 'יש להזין מספר שנים בין 0 ל-60');
        } },
        { el: document.getElementById('teamArea'), check: function () { return FE.V.required(tv('teamArea'), window.gmT('car_f_area', 'אזור עבודה')); } }
      ]) : null;
      teamForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (teamFE) { if (!teamFE.check()) { return; } }
        else {
          if (!teamForm.checkValidity()) { teamForm.reportValidity(); return; }
          if (teamSel && !teamSel.value().length) { teamFieldErr.hidden = false; teamSel.invalid(true); teamSel.focus(); return; }
        }
        teamOk.hidden = true;
        showFormErr(teamErr, null);
        if (isBot(teamForm)) { teamOk.hidden = false; teamForm.reset(); if (teamSel) { teamSel.reset(); } return; }
        if (!DSC) { showFormErr(teamErr, 'car_fail'); return; }
        var item = {
          type: 'team',
          fullName: document.getElementById('teamName').value.trim(),
          phone: document.getElementById('teamPhone').value.trim(),
          fields: teamSel ? teamSel.value().slice(0, 1) : [],
          years: document.getElementById('teamYears').value,
          area: document.getElementById('teamArea').value.trim()
        };
        var btn = teamForm.querySelector('.form-submit');
        btn.disabled = true;
        DSC.submitApplicant(item).then(function () {
          teamOk.hidden = false;
          teamForm.reset();
          if (teamSel) { teamSel.reset(); }
          if (teamFE) { teamFE.reset(); }
        }, function (err) {
          showFormErr(teamErr, err && err.message === 'rate' ? 'car_wait' : 'car_fail');
        }).then(function () { btn.disabled = false; });
      });
    }

    // פתיחה לפי הכתובת (גם קישור "להצטרפות ←" מעמוד המכרזים)
    var openFromHash = function () {
      var h = location.hash.replace('#', '');
      var target = h === 'join-team' || h === 'join-contractor' || /^role-/.test(h);
      if (!target) { return; }
      if (cwOpen) { cwHide(true); }                       // חלון אחר פתוח — נסגר קודם (בלי למחוק את ה-hash החדש)
      if (!rm.hidden) { rm.classList.remove('is-open'); rm.hidden = true; document.documentElement.classList.remove('modal-open'); }
      if (h === 'join-team') { cwShow('team'); return; }
      if (h === 'join-contractor') { cwShow('contractor'); return; }
      var m = /^role-(.+)$/.exec(h);
      if (m) {
        Object.keys(ROLE_SLUG).forEach(function (r) { if (ROLE_SLUG[r] === m[1]) { openRole(r, null); } });
      }
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);

    rm.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-rm-close]')) { closeRole(); }
    });

    // שליחה למסד הנתונים (type "job" + קורות החיים לאחסון הפרטי; js/data-store.js)
    var rmFE = FE ? FE.attach(rmForm, [
      { el: rmForm.querySelector('#roleFormName'), check: function () { return FE.V.required(rmForm.querySelector('#roleFormName').value, window.gmT('car_f_name', 'שם מלא')); } },
      { el: rmForm.querySelector('#roleFormPhone'), check: function () { return FE.V.phone(rmForm.querySelector('#roleFormPhone').value); } },
      { el: cvInput, own: 'roleFormCvErr', check: function () {      // לתיבת הקובץ יש הודעה משלה (cv-drop__err)
        if (!cvCheck()) { return 'cv'; }
        if (!(cvInput.files && cvInput.files[0])) { cvShowErr('car_cv_req'); return 'cv'; }
        return '';
      } }
    ]) : null;
    if (FE) { cvInput.addEventListener('change', function () { if (cvInput.files && cvInput.files[0]) { FE.clear(cvInput); } }); }
    rmForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (rmFE) { if (!rmFE.check()) { return; } }
      else {
        if (!rmForm.checkValidity()) { rmForm.reportValidity(); return; }
        if (!cvCheck()) { cvInput.focus(); return; }
        if (!(cvInput.files && cvInput.files[0])) { cvShowErr('car_cv_req'); cvInput.focus(); return; }
      }

      rmRoleIn.value = roleHe();
      var label = rmSubmit.textContent;
      rmSubmit.disabled = true;
      rmSubmit.textContent = CT('car_sending', 'שולח…');
      rmStatus = null;
      showStatus();
      var sending = isBot(rmForm) ? Promise.resolve()
        : !DSC ? Promise.reject(new Error('fail'))
        : DSC.submitApplicant({
            type: 'job',
            roleSlug: ROLE_SLUG[rmRole] || rmRole,
            fullName: rmForm.querySelector('#roleFormName').value.trim(),
            phone: rmForm.querySelector('#roleFormPhone').value.trim(),
            note: roleHe(),
            files: [{ file: cvInput.files[0], docType: 'cv' }]
          });
      sending
        .then(function () {
          rmForm.reset();
          cvShowErr(null);
          cvRender();
          rmChip.value = roleName();                     // reset מוחק גם את התחום — מחזירים
          rmRoleIn.value = roleHe();
          rmStatus = 'ok';
        })
        .catch(function (err) { rmStatus = err && err.message === 'rate' ? 'wait' : 'fail'; })
        .then(function () {
          rmSubmit.disabled = false;
          rmSubmit.textContent = label;
          showStatus();
          rmOk.scrollIntoView({ block: 'nearest' });
        });
    });

    document.addEventListener('keydown', function (e) {
      if (rm.hidden) { return; }
      if (e.key === 'Escape') { e.stopPropagation(); closeRole(); return; }
      if (e.key === 'Tab') {                             // מלכודת פוקוס בתוך החלון
        var g = Array.prototype.filter.call(
          rm.querySelectorAll('button:not([hidden]):not([disabled]), input:not([type="hidden"]):not([tabindex="-1"])'),
          function (el) { return el.offsetParent !== null; });
        if (!g.length) { return; }
        var gf = g[0], gl = g[g.length - 1];
        if (e.shiftKey && (document.activeElement === gf || document.activeElement === rmBox)) { e.preventDefault(); gl.focus(); }
        else if (!e.shiftKey && document.activeElement === gl) { e.preventDefault(); gf.focus(); }
      }
    }, true);

    // החלפת שפה בזמן שהחלון פתוח (הערכים שהוקלדו נשמרים)
    if ('MutationObserver' in window) {
      new MutationObserver(function () { if (!rm.hidden) { renderRole(); } })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
  }

  // טפסי ההצטרפות (#careers): הודעת שגיאה מתחת להודעת ההצלחה, באותו עיצוב כמו בחלון התפקיד; honeypot נגד ספאם
  function gmT(key, fb) {
    var e = window.GAD_T && window.GAD_T[key];
    return (e && (e[document.documentElement.getAttribute('lang') || 'he'] || e.he)) || fb || '';
  }
  function formErrEl(okEl) {
    var p = document.createElement('p');
    p.className = 'form-success role-form__ok is-error';
    p.setAttribute('role', 'alert');
    p.hidden = true;
    okEl.parentNode.insertBefore(p, okEl.nextSibling);
    return p;
  }
  function showFormErr(el, key) {
    el.hidden = !key;
    if (key) { el.setAttribute('data-i18n', key); el.textContent = gmT(key); } else { el.removeAttribute('data-i18n'); }
  }
  function isBot(form) { var hp = form.querySelector('input[name="bot-field"]'); return !!(hp && hp.value); }

  // #careers — "הצטרפות כקבלן בית": אשף ההסכם בקובץ נפרד (js/contractor-wizard.js)

  /* ---------------------------------------------------------------
     6) מיקום עוגנים — מודדים את גובה ההדר הדביק בפועל (שתי שורות בדסקטופ,
        עשוי להשתנות) ומעדכנים scroll-padding-top = גובה + 16px.
        בנוסף, כל סקשן מקבל scroll-margin-top שמבטל את ריווח העליון שלו,
        כך שהכותרת נוחתת ~36px מתחת להדר — בלי רווח ריק גדול.
     --------------------------------------------------------------- */
  var siteHeader = document.querySelector('.site-header');
  var spySections = document.querySelectorAll('main > section[id]');
  var CONTENT_GAP = 20;   // 16px (scroll-padding) + 20px = ~36px מתחת להדר

  function updateAnchorOffsets() {
    if (!siteHeader) { return; }
    // דסקטופ: הניווט בעמודות צד קבועות — אין הדר עליון, ההיסט לעוגנים = 16px בלבד (scroll-padding)
    var h = window.matchMedia('(min-width: 1024px)').matches ? 0 : Math.round(siteHeader.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--header-h', h + 'px');

    spySections.forEach(function (sec) {
      var pad = parseFloat(getComputedStyle(sec).paddingTop) || 0;
      sec.style.scrollMarginTop = (pad > CONTENT_GAP ? (CONTENT_GAP - pad) : 0) + 'px';
    });
  }

  updateAnchorOffsets();
  var aoW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === aoW) { return; }
    aoW = window.innerWidth;
    updateAnchorOffsets();
  });
  window.addEventListener('load', updateAnchorOffsets);
  if ('ResizeObserver' in window && siteHeader) {
    new ResizeObserver(updateAnchorOffsets).observe(siteHeader);   // גם אם ההדר מתכווץ בגלילה
  }

  /* ---------------------------------------------------------------
     6ב) #tenders / #app (דסקטופ ≥1024): לחיצה על הגלולה — הבלוק (מהכותרת העליונה ועד סוף הטופס / הכרטיסים)
         ממורכז אנכית במסך כשהוא נכנס בו; אחרת — צמוד למעלה עם 16px. גם בטעינה ישירה עם #tenders / #app.
         המדידה לפי offsetTop (בלי transform של אנימציות ה-reveal).
     --------------------------------------------------------------- */
  var CENTER_BLOCKS = { app: '.plans-grid' };   // #tenders — הגלילה מנוהלת ב-js/tenders.js (כרטיס הכניסה מול גלולות הצד)
  var docTop = function (el) {
    var y = 0;
    for (; el; el = el.offsetParent) { y += el.offsetTop; }
    return y;
  };
  var centerBlockTarget = function (id) {
    var sec = document.getElementById(id);
    var head = sec && sec.querySelector('.section-eyebrow');
    var last = sec && sec.querySelector(CENTER_BLOCKS[id]);
    if (!head || !last) { return null; }
    var top = docTop(head), bottom = docTop(last) + last.offsetHeight;
    var free = window.innerHeight - (bottom - top);
    return Math.max(0, Math.round(free >= 32 ? top - free / 2 : top - 16));
  };
  var centerBlock = function (id, behavior) {
    var y = centerBlockTarget(id);
    if (y === null) { return; }
    window.scrollTo({ top: y, behavior: behavior });
    // בזמן הגלילה תוכן מעל (תמונות lazy) עשוי לשנות גובה בכמה פיקסלים — תיקון קטן בסוף הגלילה
    var fix = function () {
      var y2 = centerBlockTarget(id);
      if (y2 !== null && Math.abs(y2 - window.scrollY) > 1) { window.scrollTo({ top: y2, behavior: 'instant' }); }
    };
    if ('onscrollend' in window) { window.addEventListener('scrollend', fix, { once: true }); }
    setTimeout(fix, 1500);
  };
  document.querySelectorAll('a[href="#app"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      if (!desktopMq.matches) { return; }                          // טלפון/טאבלט — גלילה רגילה לעוגן
      e.preventDefault();
      var id = link.getAttribute('href').slice(1);
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      centerBlock(id, reduce ? 'auto' : 'smooth');
      if (history.replaceState) { history.replaceState(null, '', '#' + id); }
    });
  });
  var hashId = location.hash.slice(1);
  if (CENTER_BLOCKS[hashId] && desktopMq.matches) {
    var centerOnLoad = function () { centerBlock(hashId, 'instant'); };
    window.addEventListener('load', function () { setTimeout(centerOnLoad, 60); });   // אחרי קפיצת העוגן של הדפדפן
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(centerOnLoad); }
  }

  /* ---------------------------------------------------------------
     7) חלון פרויקט (modal) — נפתח בלחיצה על לוגו לקוח בפס #projects.
        התוכן מגיע מ-js/projects-data.js (window.PROJECTS_DATA); עברית = המקור,
        en / ru / fr מתוך d.i18n. תמונות נפתחות בלייטבוקס עם כיתוב, מונה וחיצים.
     --------------------------------------------------------------- */
  if (projSection && Object.keys(PDATA).length) {
    var GT = function (key, fallback) {
      var lang = document.documentElement.getAttribute('lang') || 'he';
      var e = window.GAD_T && window.GAD_T[key];
      return (e && e[lang]) || fallback;
    };
    var CITY_KEY = { 'תל אביב': 'city_tlv', 'ירושלים': 'city_jlm' };
    var PIN = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>';

    var pm = document.createElement('div');
    pm.className = 'proj-modal';
    pm.id = 'projModal';
    pm.hidden = true;
    pm.innerHTML =
      '<div class="proj-modal__backdrop" data-pm-close></div>' +
      '<div class="proj-modal__box" role="dialog" aria-modal="true" aria-labelledby="projModalTitle" tabindex="-1">' +
        '<button type="button" class="proj-modal__x" data-pm-close>&times;</button>' +
        '<div class="proj-modal__head">' +
          '<div class="proj-modal__logo"><img src="" alt=""><span class="proj-modal__logotext" aria-hidden="true"></span></div>' +
          '<div class="proj-modal__headtext">' +
            '<h2 class="proj-modal__name" id="projModalTitle"></h2>' +
            '<p class="proj-modal__sub" dir="ltr" hidden></p>' +
            '<span class="proj-modal__city" hidden></span>' +
            '<div class="proj-modal__prog" hidden>' +
              '<span class="proj-modal__badge"></span>' +
              '<div class="proj-modal__meter"><strong></strong><span class="proj-modal__bar"><i></i></span></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="pm-flow"></div>' +
      '</div>';
    document.body.appendChild(pm);

    var pmBox   = pm.querySelector('.proj-modal__box');
    var pmX     = pm.querySelector('.proj-modal__x');
    var pmLogo  = pm.querySelector('.proj-modal__logo img');
    var pmName  = pm.querySelector('.proj-modal__name');
    var pmSub   = pm.querySelector('.proj-modal__sub');
    var pmCity  = pm.querySelector('.proj-modal__city');
    var pmProg  = pm.querySelector('.proj-modal__prog');
    var pmLogoBox = pm.querySelector('.proj-modal__logo');
    var pmLogoText = pm.querySelector('.proj-modal__logotext');
    var pmFlow = pm.querySelector('.pm-flow');
    var pmStrips = [];
    var pmFrom = null, pmSlug = null;

    function pmPick(d, lang) {
      var tr = d.i18n && d.i18n[lang];
      return {
        name:  (tr && tr.name) || d.name || '',
        title: (tr && tr.title != null) ? tr.title : (d.title || ''),
        items: (tr && tr.items) ? tr.items : (d.items || [])
      };
    }

    // ----- לייטבוקס לתמונות (מעל החלון) -----
    var lb = document.createElement('div');
    lb.className = 'pj-lb';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.innerHTML =
      '<div class="pj-lb__backdrop" data-close></div>' +
      '<button type="button" class="pj-lb__x" data-close>&times;</button>' +
      '<button type="button" class="pj-lb__nav pj-lb__prev"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '<button type="button" class="pj-lb__nav pj-lb__next"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<figure class="pj-lb__fig"><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(lb);
    var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption');
    var lbPrev = lb.querySelector('.pj-lb__prev'), lbNext = lb.querySelector('.pj-lb__next'), lbX = lb.querySelector('.pj-lb__x');
    var lbList = [], lbCur = 0, lbFrom = null;

    function lbShow(i) {
      var n = lbList.length;
      lbCur = (i + n) % n;
      lbImg.src = lbList[lbCur].src;
      lbImg.alt = lbList[lbCur].alt;
      lbCap.textContent = lbList[lbCur].alt;
    }
    function lbOpen(list, i, trigger) {
      lbList = list; lbFrom = trigger;
      lbPrev.hidden = lbNext.hidden = list.length < 2;
      lbX.setAttribute('aria-label', GT('pm_close', 'סגירה'));
      lbShow(i);
      lb.hidden = false;
      document.documentElement.classList.add('pj-lb-open');
      lbX.focus();
    }
    window.gadPhotoLightbox = lbOpen;                  // גם לחלון השותפים (סעיף 7ב)
    function lbClose() {
      if (lb.hidden) { return; }
      lb.hidden = true;
      document.documentElement.classList.remove('pj-lb-open');
      if (lbFrom) { lbFrom.focus(); }
    }
    lb.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) { lbClose(); }
      else if (e.target.closest('.pj-lb__prev')) { lbShow(lbCur - 1); }
      else if (e.target.closest('.pj-lb__next')) { lbShow(lbCur + 1); }
    });
    var lbSx = null;
    lb.addEventListener('touchstart', function (e) { lbSx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (lbSx === null) { return; }
      var dx = e.changedTouches[0].clientX - lbSx; lbSx = null;
      if (Math.abs(dx) > 50 && lbList.length > 1) { lbShow(dx < 0 ? lbCur + 1 : lbCur - 1); }
    }, { passive: true });

    // ----- תוכן החלון -----
    function renderModal() {
      var d = PDATA[pmSlug] || IPDATA[pmSlug];
      if (!d) { return; }
      var lang = document.documentElement.getAttribute('lang') || 'he';
      var t = pmPick(d, lang);
      if (d.inProgress) { t.name = GT('ip_name', t.name); }

      pmLogoBox.classList.toggle('is-photo', !!d.inProgress);      // כרטיס בביצוע: התמונה במקום הלוגו
      var cityTxt = '';                                                // העיר נשארת בשורת השם: "שם, עיר" (כמו Sweet Home)
      if (d.city) {
        var ck = CITY_KEY[d.city];
        cityTxt = d.inProgress ? GT('ip_loc', d.city) : (ck ? GT(ck, d.city) : d.city);
      }
      var fullName = t.name + (cityTxt ? ', ' + cityTxt : '');
      var textLogo = !d.inProgress && ('logo' in d) && !d.logo;       // לקוח בלי לוגו: השם כטקסט בתוך האריח
      pm.classList.toggle('is-textlogo', textLogo);
      pmLogoText.textContent = textLogo ? fullName : '';
      if (textLogo) { pmLogo.removeAttribute('src'); }
      else { pmLogo.src = d.inProgress ? d.photo : 'images/clients/' + (d.logo || pmSlug) + '.png'; }
      pmLogo.alt = textLogo ? '' : t.name;
      pmName.textContent = fullName;
      pmX.setAttribute('aria-label', GT('pm_close', 'סגירה'));

      pmSub.hidden = !d.subtitle;
      if (d.subtitle) { pmSub.textContent = d.subtitle; }

      pmCity.hidden = true;                                            // תגית העיר בוטלה — העיר בשורת השם

      pmProg.hidden = !d.inProgress;
      if (d.inProgress) {
        pmProg.querySelector('.proj-modal__badge').textContent = GT('ip_status', 'בביצוע');
        pmProg.querySelector('strong').textContent = d.progress + '%';
        pmProg.querySelector('.proj-modal__bar i').style.width = d.progress + '%';
      }

      // כותרת (תגית), תיאור (ticker) ותמונות (רצועה) — תבנית אחת לכל הלקוחות
      var imgs = (d.images || []).map(function (it) {
        var o = typeof it === 'string' ? { src: it } : it;
        var alt = window.gmPhotoCaption ? window.gmPhotoCaption(o.alt || t.name, t.name) : (o.alt || t.name);
        return { src: o.src, alt: alt, portrait: !!(o.width && o.height && o.height > o.width * 1.15), known: !!(o.width && o.height) };
      });
      pmFlow.innerHTML = '';
      pmStrips = [];
      pmBuildFlow(t, imgs);
      if (!pm.hidden) { pmMeasure(); }
    }

    // ----- תבנית החלון: תיאור העבודה ורצועת תמונות כפסים נעים (initMarquee המשותף) -----
    function pmStrip(cls) {
      var box = document.createElement('div');
      box.className = 'pm-sbox ' + cls;
      var track = document.createElement('div');
      track.className = 'pm-strack';
      box.appendChild(track);
      return { box: box, track: track };
    }
    // ממלא את הרצועה: עותק אחד נמדד, ואז reps עותקים + reps עותקים כפולים (חבויים) — לולאה חלקה
    function pmFill(st, makeSet) {
      var track = st.track, box = st.box;
      track.innerHTML = '';
      makeSet(false).forEach(function (n) { track.appendChild(n); });
      var setW = track.getBoundingClientRect().width;
      var count = track.children.length;
      if (!setW || !count) { return; }
      var reps = Math.max(1, Math.ceil(box.clientWidth / setW));
      track.innerHTML = '';
      [false, true].forEach(function (hidden) {
        for (var r = 0; r < reps; r++) { makeSet(hidden).forEach(function (n) { track.appendChild(n); }); }
      });
      st.eng.measure(reps * count);
    }
    function pmMeasure() { pmStrips.forEach(function (st) { pmFill(st, st.makeSet); }); }

    function pmBuildFlow(t, imgs) {
      var reduce = document.documentElement.classList.contains('a11y-no-motion');   // רק כפתור הנגישות של האתר
      // 0) כותרת העבודה: תגית (badge-chip של האתר) מתחת לשם החברה
      if (t.title) {
        var pill = document.createElement('span');
        pill.className = 'badge-chip pm-pill';
        pill.textContent = t.title;
        pmFlow.appendChild(pill);
      }
      // 1) התיאור (הפריטים בלבד)
      if (!t.items.length) {
        var soon = document.createElement('p');
        soon.className = 'proj-modal__soon';
        soon.textContent = GT('pm_soon', 'תיאור הפרויקט יתווסף בקרוב');
        pmFlow.appendChild(soon);
      } else {
        var seq = t.items.slice();
        if (reduce) {                                   // בלי תנועה: רשימה ממורכזת עוטפת שורות
          var list = document.createElement('p');
          list.className = 'pm-tk-static';
          seq.forEach(function (txt, i) {
            if (i) { var dd = document.createElement('span'); dd.className = 'pm-dot'; dd.setAttribute('aria-hidden', 'true'); list.appendChild(dd); }
            var sp = document.createElement('span'); sp.textContent = txt; if (t.title && i === 0) { sp.className = 'pm-tk-title'; } list.appendChild(sp);
          });
          pmFlow.appendChild(list);
        } else {
          var tk = pmStrip('pm-ticker');
          tk.eng = initMarquee(tk.box, tk.track, {});
          tk.makeSet = function (hidden) {
            var out = [];
            seq.slice().reverse().forEach(function (txt) {          // סדר קריאה ימין→שמאל בתוך העותק (הכותרת בימין)
              var sp = document.createElement('span');
              sp.className = 'pm-tk' + (t.title && txt === t.title ? ' pm-tk-title' : '');
              sp.textContent = txt;
              var dd = document.createElement('span'); dd.className = 'pm-dot';
              if (hidden) { sp.setAttribute('aria-hidden', 'true'); }
              dd.setAttribute('aria-hidden', 'true');
              out.push(sp, dd);
            });
            return out;
          };
          tk.box.setAttribute('role', 'group');
          tk.box.setAttribute('aria-label', t.items.join(', '));
          pmFlow.appendChild(tk.box);
          pmStrips.push(tk);
        }
      }
      // 2) התמונות
      if (!imgs.length) {
        var ph = document.createElement('div');
        ph.className = 'pm-ptile pm-ptile--empty';
        ph.innerHTML = '<div class="pm-ptile__empty"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.1-1.6A1.5 1.5 0 0 1 10.05 4.7h3.9a1.5 1.5 0 0 1 1.25.7L16.3 7h2.2A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5v-9z"/><circle cx="12" cy="12.6" r="3.2"/></svg><span></span></div>';
        ph.querySelector('span').textContent = GT('pm_photos_soon', 'תמונות הפרויקט יתווספו בקרוב');
        pmFlow.appendChild(ph);
        return;
      }
      var ps = pmStrip('pm-photos');
      ps.eng = initMarquee(ps.box, ps.track, {});
      ps.makeSet = function (hidden) {
        return imgs.map(function (o, i) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'pm-ptile';
          b.setAttribute('aria-label', (window.gmFill ? window.gmFill('pm_zoom', { n: i + 1, m: imgs.length }, 'הגדלת תמונה {n} מתוך {m}') : ('הגדלת תמונה ' + (i + 1) + ' מתוך ' + imgs.length)));
          var bl = document.createElement('span');
          bl.className = 'pm-ptile__blur';
          bl.setAttribute('aria-hidden', 'true');
          bl.style.setProperty('--pm-bg', 'url("' + new URL(o.src, document.baseURI).href.replace(/"/g, '%22') + '")');
          var im = document.createElement('img');
          im.src = o.src; im.alt = hidden ? '' : o.alt; im.decoding = 'async'; im.draggable = false;
          if (o.portrait) { b.classList.add('is-portrait'); }
          else if (!o.known) { im.addEventListener('load', function () { if (im.naturalHeight > im.naturalWidth * 1.15) { b.classList.add('is-portrait'); } }); }
          b.appendChild(bl); b.appendChild(im);
          if (hidden) { b.setAttribute('aria-hidden', 'true'); b.tabIndex = -1; }
          b.addEventListener('click', function () { lbOpen(imgs, i, b); });
          return b;
        });
      };
      pmFlow.appendChild(ps.box);
      pmStrips.push(ps);
    }

    function pmSetPaused(on) {
      if (marquee) { marquee.classList.toggle('is-modal-paused', on); }
      if (marquee2) { marquee2.classList.toggle('is-modal-paused', on); }
      var ipb = document.querySelector('#in-progress .ip-marquee');
      if (ipb) { ipb.classList.toggle('is-modal-paused', on); }
      var ipb2 = document.querySelector('#in-progress .ip-marquee--2');
      if (ipb2) { ipb2.classList.toggle('is-modal-paused', on); }
    }

    function openProject(btn) {
      pmSlug = btn.getAttribute('data-client') || '';
      if (!PDATA[pmSlug] && !IPDATA[pmSlug]) { return; }
      pmFrom = btn;
      renderModal();
      pmBox.scrollTop = 0;
      pm.hidden = false;
      void pm.offsetWidth;
      pm.classList.add('is-open');
      pmMeasure();                                       // רצועות ה-ticker נמדדות רק כשהחלון גלוי
      document.documentElement.classList.add('modal-open');
      pmSetPaused(true);
      pmBox.focus();
    }

    function closeProject() {
      if (pm.hidden) { return; }
      pm.classList.remove('is-open');
      pm.hidden = true;
      document.documentElement.classList.remove('modal-open');
      pmSetPaused(false);
      if (pmFrom && document.body.contains(pmFrom)) { pmFrom.focus(); }
      else if (pmFrom) {
        var again = document.querySelector('.pj-item[data-client="' + pmFrom.getAttribute('data-client') + '"]:not([aria-hidden="true"]), .ip-item[data-client="' + pmFrom.getAttribute('data-client') + '"]:not([aria-hidden="true"])');
        if (again) { again.focus(); }
      }
      pmFrom = null; pmSlug = null;
    }

    projSection.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.pj-item[data-client]') : null;
      if (b && projSection.contains(b)) { openProject(b); }
    });
    var ipSecEl = document.getElementById('in-progress');
    if (ipSecEl) {                                       // כרטיסי #in-progress: לחיצה אמיתית בלבד (גרירה נבלעת במנוע הפס)
      ipSecEl.addEventListener('click', function (e) {
        var c = e.target.closest ? e.target.closest('.ip-item[data-client]') : null;
        if (c && ipSecEl.contains(c)) { openProject(c); }
      });
      ipSecEl.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') { return; }
        var c = e.target.closest ? e.target.closest('.ip-item[data-client]') : null;
        if (c && e.target === c) { e.preventDefault(); openProject(c); }
      });
    }
    pm.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-pm-close]')) { closeProject(); }
    });

    document.addEventListener('keydown', function (e) {
      if (!lb.hidden) {                                   // הלייטבוקס מעל החלון — הוא מטפל במקשים
        if (e.key === 'Escape') { e.stopPropagation(); lbClose(); }
        else if (e.key === 'ArrowLeft')  { e.preventDefault(); lbShow(lbCur + 1); }   // RTL: שמאל = הבאה
        else if (e.key === 'ArrowRight') { e.preventDefault(); lbShow(lbCur - 1); }
        else if (e.key === 'Tab') {
          var f = lb.querySelectorAll('button:not([hidden])');
          if (f.length) {
            var first = f[0], last = f[f.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          }
        }
        return;
      }
      if (pm.hidden) { return; }
      if (e.key === 'Escape') { e.stopPropagation(); closeProject(); return; }
      if (e.key === 'Tab') {                             // מלכודת פוקוס בתוך החלון
        var g = pm.querySelectorAll('button:not([hidden]):not([disabled])');
        if (!g.length) { return; }
        var gf = g[0], gl = g[g.length - 1];
        if (e.shiftKey && (document.activeElement === gf || document.activeElement === pmBox)) { e.preventDefault(); gl.focus(); }
        else if (!e.shiftKey && document.activeElement === gl) { e.preventDefault(); gf.focus(); }
      }
    }, true);

    // החלפת שפה בזמן שהחלון פתוח
    if ('MutationObserver' in window) {
      new MutationObserver(function () { if (!pm.hidden) { renderModal(); } })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
  }

  /* ---------------------------------------------------------------
     7ב) חלון שותף — לחיצה על כרטיס ב-#partners פותחת חלון אחד (מראה .proj-modal):
         כותרת + סלוגן מהכרטיס, גלריה (תמונה ראשית + רצועת תמונות קטנות) ותוכן.
         התמונות והתוכן מגיעים מ-js/partners-data.js (window.PARTNERS_DATA) לפי data-slug.
     --------------------------------------------------------------- */
  var ptSec = document.getElementById('partners');
  var PTDATA = window.PARTNERS_DATA || {};
  if (ptSec) {
    var PT = function (key, fallback) {
      var lang = document.documentElement.getAttribute('lang') || 'he';
      var e = window.GAD_T && window.GAD_T[key];
      return (e && e[lang]) || fallback;
    };
    var ptm = document.createElement('div');
    ptm.className = 'proj-modal pt-modal';
    ptm.hidden = true;
    ptm.innerHTML =
      '<div class="proj-modal__backdrop" data-ptm-close></div>' +
      '<div class="proj-modal__box pt-modal__box" role="dialog" aria-modal="true" aria-labelledby="ptModalTitle" tabindex="-1">' +
        '<button type="button" class="proj-modal__x" data-ptm-close>&times;</button>' +
        '<div class="pt-modal__head">' +
          '<h2 class="proj-modal__name" id="ptModalTitle"></h2>' +
          '<p class="pt-modal__tag"></p>' +
        '</div>' +
        '<button type="button" class="pt-modal__photo"><img alt="" decoding="async"></button>' +
        '<div class="pt-modal__thumbs" hidden></div>' +
        '<div class="pt-modal__content"></div>' +
      '</div>';
    document.body.appendChild(ptm);

    var ptBox = ptm.querySelector('.proj-modal__box');
    var ptX = ptm.querySelector('.proj-modal__x');
    var ptPhoto = ptm.querySelector('.pt-modal__photo');
    var ptImg = ptPhoto.querySelector('img');
    var ptName = ptm.querySelector('.proj-modal__name');
    var ptTag = ptm.querySelector('.pt-modal__tag');
    var ptThumbs = ptm.querySelector('.pt-modal__thumbs');
    var ptContent = ptm.querySelector('.pt-modal__content');
    var ptCard = null, ptPhotos = [], ptCur = 0;

    function ptShow(i) {
      ptCur = i;
      ptImg.src = ptPhotos[i] || '';
      ptThumbs.querySelectorAll('.pt-modal__thumb').forEach(function (t, k) {
        t.classList.toggle('is-active', k === i);
        t.setAttribute('aria-pressed', k === i ? 'true' : 'false');
      });
    }

    function renderPartner() {
      if (!ptCard) { return; }
      var d = PTDATA[ptCard.getAttribute('data-slug')] || {};
      var title = ptCard.querySelector('strong');
      var tag = ptCard.querySelector('.pt-slogan');
      var cardImg = ptCard.querySelector('.gm-circle img');
      ptName.textContent = title ? title.textContent : '';
      ptTag.textContent = tag ? tag.textContent : '';
      ptTag.classList.toggle('is-soon', !!(tag && tag.classList.contains('is-soon')));
      ptImg.alt = ptName.textContent;
      ptPhoto.setAttribute('aria-label', ptName.textContent);

      ptPhotos = (d.photos && d.photos.length) ? d.photos.slice() : (cardImg ? [cardImg.getAttribute('src')] : []);
      ptThumbs.innerHTML = '';
      ptThumbs.hidden = ptPhotos.length < 2;              // תמונה אחת — בלי רצועת תמונות קטנות
      if (ptPhotos.length > 1) {
        ptPhotos.forEach(function (src, i) {
          var t = document.createElement('button');
          t.type = 'button';
          t.className = 'pt-modal__thumb';
          t.setAttribute('aria-label', ptName.textContent + ' ' + (i + 1));
          var im = document.createElement('img');
          im.src = src; im.alt = ''; im.decoding = 'async';
          t.appendChild(im);
          t.addEventListener('click', function () { ptShow(i); });
          ptThumbs.appendChild(t);
        });
      }
      ptShow(Math.min(ptCur, Math.max(ptPhotos.length - 1, 0)));

      ptContent.textContent = d.content || PT('pt_content_soon', 'תוכן יתווסף בקרוב');
      ptContent.classList.toggle('is-soon', !d.content);
      ptX.setAttribute('aria-label', PT('pm_close', 'סגירה'));
    }

    function openPartner(card) {
      ptCard = card;
      ptCur = 0;
      renderPartner();
      ptBox.scrollTop = 0;
      ptm.hidden = false;
      document.documentElement.classList.add('modal-open');
      ptBox.focus();
      // אנימציית הפתיחה מתחילה רק אחרי שהתמונה נטענה — החלון לא "קופץ"
      var shown = false;
      var show = function () { if (shown || ptCard !== card) { return; } shown = true; void ptm.offsetWidth; ptm.classList.add('is-open'); };
      if (ptImg.complete && ptImg.naturalWidth) { show(); }
      else {
        ptImg.addEventListener('load', show, { once: true });
        ptImg.addEventListener('error', show, { once: true });
        setTimeout(show, 1500);
      }
    }

    function closePartner() {
      if (ptm.hidden) { return; }
      ptm.classList.remove('is-open');
      ptm.hidden = true;
      document.documentElement.classList.remove('modal-open');
      if (ptCard) { ptCard.focus(); }
      ptCard = null;
    }

    ptSec.addEventListener('click', function (e) {
      var c = e.target.closest ? e.target.closest('.pt-item[data-slug]') : null;
      if (c) { e.preventDefault(); openPartner(c); }
    });
    ptSec.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') { return; }
      var c = e.target.closest ? e.target.closest('.pt-item[data-slug]') : null;
      if (c && e.target === c) { e.preventDefault(); openPartner(c); }
    });
    ptm.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-ptm-close]')) { closePartner(); }
    });
    ptPhoto.addEventListener('click', function () {      // לייטבוקס עם הקודמת/הבאה על כל תמונות הקטגוריה
      var list = ptPhotos.map(function (src) { return { src: src, alt: ptName.textContent }; });
      if (window.gadPhotoLightbox) { window.gadPhotoLightbox(list, ptCur, ptPhoto); }
      else if (window.openImageLightbox) { window.openImageLightbox(list, ptCur); }
    });

    document.addEventListener('keydown', function (e) {
      if (ptm.hidden || document.documentElement.classList.contains('pj-lb-open')) { return; }   // הלייטבוקס מעל — הוא מטפל
      if (e.key === 'Escape') { e.stopPropagation(); closePartner(); return; }
      if (e.key === 'Tab') {                             // מלכודת פוקוס בתוך החלון
        var g = Array.prototype.filter.call(ptm.querySelectorAll('button, a[href]'), function (el) { return el.offsetParent !== null; });
        var gf = g[0], gl = g[g.length - 1];
        if (e.shiftKey && (document.activeElement === gf || document.activeElement === ptBox)) { e.preventDefault(); gl.focus(); }
        else if (!e.shiftKey && document.activeElement === gl) { e.preventDefault(); gf.focus(); }
      }
    });

    if ('MutationObserver' in window) {
      new MutationObserver(function () { if (!ptm.hidden) { renderPartner(); } })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    /* ----- פס נע של כרטיסי הקטגוריות — אותו מנוע (initMarquee) כמו #projects ו-#in-progress.
             הרשת המקורית נשארת כגיבוי (וכתצוגה סטטית כשכפתור "עצירת אנימציות" פעיל — ב-CSS).
             לחיצה/מקלדת על כרטיס בפס פותחת את החלון דרך ההאזנה של ptSec; גרירה נבלעת במנוע. ----- */
    var ptGrid = ptSec.querySelector('.partners-grid');
    var ptqBox = ptSec.querySelector('.pt-marquee');
    var ptqTrack = ptqBox ? ptqBox.querySelector('.pt-track') : null;
    if (ptGrid && ptqBox && ptqTrack) {
      var ptqSrc = Array.prototype.slice.call(ptGrid.querySelectorAll('.pt-item'));
      // שתי שורות (כמו #projects / #in-progress): שורה 1 בכיוון הנוכחי, שורה 2 בכיוון ההפוך; אותו מנוע, שני מופעים, ~40px/s
      var ptqBox2 = ptSec.querySelector('.pt-marquee--2');
      var ptqTrack2 = ptqBox2 ? ptqBox2.querySelector('.pt-track') : null;
      var ptqPaused = function (box) {
        return function () {
          if (!ptm.hidden) { return true; }                                                   // החלון פתוח
          try { if (box.querySelector(':focus-visible')) { return true; } } catch (err) {}   // פוקוס מקלדת עוצר את הפס
          return false;
        };
      };
      var ptqE = initMarquee(ptqBox, ptqTrack, { speed: 40, isPaused: ptqPaused(ptqBox) });
      var ptqE2 = (ptqBox2 && ptqTrack2) ? initMarquee(ptqBox2, ptqTrack2, { speed: 40, dir: -1, isPaused: ptqPaused(ptqBox2) }) : null;

      var ptqBuild = function () {
        var vw = ptqBox.clientWidth || window.innerWidth;
        var step = gmStep(ptqTrack, ptqSrc[0]);       // רוחב העיגול נקבע ב-CSS (--gm-circle)
        function fill(track, eng, list) {
          var reps = Math.max(1, Math.ceil((vw + step) / (step * list.length)));
          function set(hidden) {
            var f = document.createDocumentFragment();
            for (var r = 0; r < reps; r++) {
              list.forEach(function (c) {
                var n = c.cloneNode(true);
                var im = n.querySelector('img');
                if (im) { im.setAttribute('draggable', 'false'); im.loading = 'eager'; }
                if (hidden || r > 0) { n.setAttribute('aria-hidden', 'true'); n.setAttribute('tabindex', '-1'); }   // עותקים כפולים: לא נקראים ולא נכנסים בטאב
                f.appendChild(n);
              });
            }
            return f;
          }
          track.innerHTML = '';
          track.appendChild(set(false));
          track.appendChild(set(true));
          eng.measure(reps * list.length);
        }
        if (ptqE2) {                                  // כרטיס 1 → שורה 1, כרטיס 2 → שורה 2, ...
          ptqBox2.hidden = false; ptqBox2.classList.add('is-on');
          fill(ptqTrack, ptqE, ptqSrc.filter(function (c, i) { return i % 2 === 0; }));
          fill(ptqTrack2, ptqE2, ptqSrc.filter(function (c, i) { return i % 2 === 1; }));
        } else {
          fill(ptqTrack, ptqE, ptqSrc);
        }
        if (window.setLanguage) { window.setLanguage(document.documentElement.getAttribute('lang') || 'he'); }
      };
      ptqBox.hidden = false;
      ptqBox.classList.add('is-on');
      ptGrid.classList.add('is-replaced');
      ptqBuild();

      var ptqTimer;
      var ptqW = window.innerWidth;   // רק שינוי רוחב אמיתי (לא שורת כתובת בגלילה)
      window.addEventListener('resize', function () {
        if (window.innerWidth === ptqW) { return; }
        ptqW = window.innerWidth;
        clearTimeout(ptqTimer);
        ptqTimer = setTimeout(ptqBuild, 200);
      });

      if ('MutationObserver' in window) {
        var ptqLang = document.documentElement.getAttribute('lang');   // מגן מלולאה: setLanguage כותב שוב את lang
        new MutationObserver(function () {
          var cur = document.documentElement.getAttribute('lang') || 'he';
          if (cur === ptqLang) { return; }
          ptqLang = cur;
          ptqBuild();
        })
          .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      }
    }
  }

  /* ---------------------------------------------------------------
     7ג) #info — כרטיסי נושאים (18). לחיצה (או Enter/Space) פותחת חלון באותו עיצוב וגודל כמו חלון השותפים:
         כותרת + אייקון + משפט + תוכן. הכרטיסים והתוכן נבנים מ-js/info-data.js (window.INFO_DATA) — המקור היחיד.
     --------------------------------------------------------------- */
  var icSec = document.getElementById('info');
  var icGrid = icSec ? icSec.querySelector('.info-cards') : null;
  var ICDATA = window.INFO_DATA || [];
  if (icGrid) {
    var IT = function (key, fallback) {
      var lang = document.documentElement.getAttribute('lang') || 'he';
      var e = window.GAD_T && window.GAD_T[key];
      return (e && e[lang]) || fallback;
    };
    var IL = function (o) {
      var lang = document.documentElement.getAttribute('lang') || 'he';
      return !o ? '' : (typeof o === 'string' ? o : (o[lang] || o.he || ''));
    };
    // תיבת האייקון: הלוגו (ימין) · קו מפריד · אייקון הנושא (שמאל)
    var icBoxHTML = function (icon) {
      return '<img class="ic-logo" src="images/gad_mivnim_logo.svg" alt="" width="40" height="40" decoding="async">' +
        '<span class="ic-divider" aria-hidden="true"></span>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + (icon || '') + '</svg>';
    };
    var icFind = function (slug) {
      for (var i = 0; i < ICDATA.length; i++) { if (ICDATA[i].slug === slug) { return ICDATA[i]; } }
      return null;
    };
    // הרשת המקורית: כרטיס לכל נושא, בסדר של INFO_DATA
    ICDATA.forEach(function (d) {
      var c = document.createElement('div');
      c.className = 'info-card';
      c.setAttribute('data-slug', d.slug);
      c.setAttribute('role', 'button');
      c.setAttribute('tabindex', '0');
      c.innerHTML = '<strong><span></span></strong>' +
        '<div class="info-card__icon">' + icBoxHTML(d.icon) + '</div>' +
        '<span class="info-card__teaser"></span>';
      icGrid.appendChild(c);
    });
    // טקסט הכרטיסים לפי השפה הנוכחית
    var icFill = function () {
      icGrid.querySelectorAll('.info-card[data-slug]').forEach(function (c) {
        var d = icFind(c.getAttribute('data-slug'));
        if (!d) { return; }
        c.querySelector('strong > span').textContent = IL(d.title);
        c.querySelector('.info-card__teaser').textContent = IL(d.teaser);
        c.setAttribute('title', IL(d.title));             // הכותרת המלאה (בכרטיס היא נחתכת אחרי 2 שורות)
      });
    };
    icFill();
    var icm = document.createElement('div');
    icm.className = 'proj-modal pt-modal ic-modal';
    icm.hidden = true;
    icm.innerHTML =
      '<div class="proj-modal__backdrop" data-icm-close></div>' +
      '<div class="proj-modal__box pt-modal__box" role="dialog" aria-modal="true" aria-labelledby="icModalTitle" tabindex="-1">' +
        '<button type="button" class="proj-modal__x" data-icm-close>&times;</button>' +
        '<div class="pt-modal__head">' +
          '<h2 class="proj-modal__name" id="icModalTitle"></h2>' +
          '<p class="pt-modal__tag"></p>' +
        '</div>' +
        '<div class="ic-modal__icon"></div>' +
        '<div class="pt-modal__content"></div>' +
        '<button type="button" class="ic-modal__cta"></button>' +
      '</div>';
    document.body.appendChild(icm);

    var icBox = icm.querySelector('.proj-modal__box');
    var icX = icm.querySelector('.proj-modal__x');
    var icName = icm.querySelector('.proj-modal__name');
    var icTag = icm.querySelector('.pt-modal__tag');
    var icIcon = icm.querySelector('.ic-modal__icon');
    var icContent = icm.querySelector('.pt-modal__content');
    var icCta = icm.querySelector('.ic-modal__cta');
    var icCard = null;

    var renderInfo = function () {
      if (!icCard) { return; }
      var d = icFind(icCard.getAttribute('data-slug')) || {};
      var el = function (tag, cls, text) { var n = document.createElement(tag); if (cls) { n.className = cls; } if (text) { n.textContent = text; } return n; };
      icName.textContent = IL(d.title);
      icTag.textContent = IL(d.teaser);
      icIcon.innerHTML = icBoxHTML(d.icon);
      // תוכן: פתיחה, "מה חשוב לדעת" (נקודות תכלת), תיבת "טיפ GAD MIVNIM"
      var has = !!(d.intro || (d.bullets && d.bullets.length) || d.tip);
      icContent.innerHTML = '';
      icContent.classList.toggle('is-soon', !has);
      icContent.classList.toggle('is-rich', has);
      if (!has) { icContent.textContent = IT('pt_content_soon', 'תוכן יתווסף בקרוב'); }
      else {
        var sec = el('section', 'ic-sec');
        if (d.intro) { sec.appendChild(el('p', 'ic-sec__intro', IL(d.intro))); }
        if (d.bullets && d.bullets.length) {
          sec.appendChild(el('h4', 'ic-sec__know', IT('ic_know', 'מה חשוב לדעת')));
          var ul = el('ul', 'ic-sec__list');
          d.bullets.forEach(function (pt) { ul.appendChild(el('li', '', IL(pt))); });
          sec.appendChild(ul);
        }
        if (d.tip) {
          var tip = el('div', 'ic-tip');
          var head = el('span', 'ic-tip__head');
          head.appendChild(el('span', 'ic-tip__icon', '✦'));
          head.appendChild(document.createTextNode(' ' + IT('ic_tip', 'טיפ GAD MIVNIM')));
          tip.appendChild(head);
          tip.appendChild(el('p', 'ic-tip__text', IL(d.tip)));
          sec.appendChild(tip);
        }
        icContent.appendChild(sec);
      }
      icCta.textContent = IT('ic_cta', 'דברו איתנו ←');
      icX.setAttribute('aria-label', IT('pm_close', 'סגירה'));
    };
    var openInfo = function (card) {
      icCard = card;
      renderInfo();
      icBox.scrollTop = 0;
      icm.hidden = false;
      document.documentElement.classList.add('modal-open');
      icBox.focus({ preventScroll: true });
      icBox.scrollTop = 0;                               // כל חלון נפתח מלמעלה (גם אחרי חלון שגולל)
      void icm.offsetWidth; icm.classList.add('is-open');
    };
    var closeInfo = function (noFocus) {
      if (icm.hidden) { return; }
      icm.classList.remove('is-open');
      icm.hidden = true;
      document.documentElement.classList.remove('modal-open');
      if (!noFocus && icCard && icCard.isConnected) { icCard.focus(); }
      icCard = null;
    };
    // "דברו איתנו" — סוגר את החלון וגולל לטופס צור קשר
    icCta.addEventListener('click', function () {
      closeInfo(true);
      var ct = document.getElementById('contact');
      if (ct) { ct.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });

    // האזנה על כל הסקשן: גם הכרטיסים ברשת וגם בפס הנע (גרירה בפס נבלעת במנוע ולא מגיעה לכאן)
    icSec.addEventListener('click', function (e) {
      var c = e.target.closest ? e.target.closest('.info-card[data-slug]') : null;
      if (c) { e.preventDefault(); openInfo(c); }
    });
    icSec.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') { return; }
      var c = e.target.closest ? e.target.closest('.info-card[data-slug]') : null;
      if (c && e.target === c) { e.preventDefault(); openInfo(c); }
    });
    icm.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-icm-close]')) { closeInfo(); }
    });
    document.addEventListener('keydown', function (e) {
      if (icm.hidden) { return; }
      if (e.key === 'Escape') { e.stopPropagation(); closeInfo(); return; }
      if (e.key === 'Tab') {                             // מלכודת פוקוס: סגירה ↔ "דברו איתנו"
        e.preventDefault();
        (document.activeElement === icX ? icCta : icX).focus();
      }
    });

    /* ----- פס נע של הכרטיסים — אותו מנוע (initMarquee) כמו #projects ו-#partners.
             הרשת המקורית נשארת כגיבוי ותצוגה סטטית כשכפתור "עצירת אנימציות" פעיל (ב-CSS).
             העותק הראשון נגיש; כל השאר aria-hidden + tabindex -1. ----- */
    var icqBox = icSec.querySelector('.ic-marquee');
    var icqTrack = icqBox ? icqBox.querySelector('.ic-track') : null;
    var icqBuild = function () {};
    if (icqBox && icqTrack) {
      var icqSrc = Array.prototype.slice.call(icGrid.querySelectorAll('.info-card'));
      var icqE = initMarquee(icqBox, icqTrack, {
        isPaused: function () {
          if (!icm.hidden) { return true; }                                                   // החלון פתוח
          try { if (icqBox.querySelector(':focus-visible')) { return true; } } catch (err) {}   // פוקוס מקלדת עוצר את הפס
          return false;
        }
      });
      var icqSet = function (reps, firstReal) {
        var f = document.createDocumentFragment();
        for (var r = 0; r < reps; r++) {
          icqSrc.forEach(function (c) {
            var n = c.cloneNode(true);
            if (!(firstReal && r === 0)) { n.setAttribute('aria-hidden', 'true'); n.setAttribute('tabindex', '-1'); }
            f.appendChild(n);
          });
        }
        return f;
      };
      icqBuild = function () {
        icqTrack.innerHTML = '';
        icqTrack.appendChild(icqSet(1, false));
        var first = icqTrack.children[0], second = icqTrack.children[1];
        var step = (second && first) ? Math.abs(second.offsetLeft - first.offsetLeft) : 230;
        var vw = icqBox.clientWidth || window.innerWidth;
        var reps = Math.max(1, Math.ceil((vw + step) / (step * icqSrc.length)));
        icqTrack.innerHTML = '';
        icqTrack.appendChild(icqSet(reps, true));
        icqTrack.appendChild(icqSet(reps, false));
        icqE.measure(reps * icqSrc.length);
      };
      icqBox.hidden = false;
      icqBox.classList.add('is-on');
      icGrid.classList.add('is-replaced');
      icqBuild();
      window.addEventListener('load', icqBuild);
      if (document.fonts && document.fonts.ready) { document.fonts.ready.then(icqBuild); }
      var icW = window.innerWidth, icT;
      window.addEventListener('resize', function () {
        if (window.innerWidth === icW) { return; }
        icW = window.innerWidth; clearTimeout(icT); icT = setTimeout(icqBuild, 200);
      });
    }
    if ('MutationObserver' in window) {
      var icqLang = document.documentElement.getAttribute('lang');   // רק החלפת שפה אמיתית
      new MutationObserver(function () {
        var cur = document.documentElement.getAttribute('lang') || 'he';
        if (cur === icqLang) { return; }
        icqLang = cur;
        icFill();                                         // החלפת שפה: הכרטיסים מתורגמים מ-INFO_DATA,
        icqBuild();                                       // והפס נבנה מחדש מהרשת המתורגמת
        if (!icm.hidden) { renderInfo(); }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
  }

  /* ---------------------------------------------------------------
     7ד) #podcast — שורת כותרת (תמונת הגיטרות הקטנה עם ▶ + כותרת) + פס נע של כרטיסי פרקים בסגנון כרטיסי #partners (כולם עם תמונת הגיטרות).
         לחיצה פותחת את חלון הפודקאסט: נגן 16:9 (הפרק הנבחר) + פרטי הפרק + רשימת כל הפרקים (טקסט, גלילה בתוך החלון).
         הכל מ-js/podcast-data.js — המקור היחיד. התמונה הגדולה פותחת את פרק 1, אריח — את הפרק שלו.
         video: YouTube / Vimeo (הטמעה במצב פרטיות) או קובץ mp4; אחרת audio; בלי שניהם = "הפרק יעלה בקרוב".
     --------------------------------------------------------------- */
  var pcSec = document.getElementById('podcast');
  var pcOpenBtn = pcSec ? pcSec.querySelector('.pod-head__media') : null;
  var PCDATA = window.PODCAST_DATA || [];
  var PCUI = window.PODCAST_UI || {};
  if (pcOpenBtn && PCDATA.length) {
    var PL = function (o) {
      var lang = document.documentElement.getAttribute('lang') || 'he';
      return !o ? '' : (typeof o === 'string' ? o : (o[lang] || o.he || ''));
    };
    var PT = function (key, fallback) {
      var e = window.GAD_T && window.GAD_T[key];
      return (e && PL(e)) || fallback;
    };
    var pcMin = function (d) { return d.min + ' ' + PL(PCUI.min); };
    var pcMetaTxt = function (d) { return PL(PCUI.ep) + ' ' + d.n + ' · ' + pcMin(d); };
    var PC_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
    var PC_IMG = 'images/image3.png';                    // תמונת הפודקאסט (הגיטרות) — לכל הפרקים

    // קישור וידאו → כתובת הטמעה (YouTube במצב פרטיות, Vimeo עם dnt); אחרת null = קובץ וידאו רגיל
    var pcEmbed = function (url) {
      var m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
      if (m) { return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0&modestbranding=1'; }
      m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
      if (m) { return 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1&dnt=1'; }
      return null;
    };
    var pcVideoEl = function (d) {
      var src = pcEmbed(d.video), el;
      if (src) {
        el = document.createElement('iframe');
        el.src = src;
        el.title = PL(d.title);
        el.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
        el.allowFullscreen = true;
        el.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      } else {
        el = document.createElement('video');
        el.src = d.video; el.controls = true; el.autoplay = true; el.playsInline = true;
      }
      return el;
    };

    // ----- חלון הפודקאסט -----
    var pcm = document.createElement('div');
    pcm.className = 'proj-modal pt-modal pod-modal';
    pcm.hidden = true;
    pcm.innerHTML =
      '<div class="proj-modal__backdrop" data-pcm-close></div>' +
      '<div class="proj-modal__box pt-modal__box" role="dialog" aria-modal="true" aria-labelledby="pcModalTitle" tabindex="-1">' +
        '<button type="button" class="proj-modal__x" data-pcm-close>&times;</button>' +
        '<div class="pod-vp">' +
          '<div class="pod-vp__media"></div>' +
          '<button type="button" class="pod-vp__play">' + PC_PLAY + '</button>' +
          '<p class="pod-vp__note"></p>' +
        '</div>' +
        '<div class="pod-info">' +
          '<h2 class="pod-info__title" id="pcModalTitle"></h2>' +
          '<span class="pod-info__meta"></span>' +
          '<span class="pod-info__guest"></span>' +
          '<p class="pod-info__desc"></p>' +
        '</div>' +
        '<h3 class="pod-list__head"></h3>' +
        '<ol class="pod-list"></ol>' +
      '</div>';
    document.body.appendChild(pcm);
    var pmBox = pcm.querySelector('.proj-modal__box');
    var pmX = pcm.querySelector('.proj-modal__x');
    var pmVp = pcm.querySelector('.pod-vp');
    var pmMedia = pcm.querySelector('.pod-vp__media');
    var pmPlay = pcm.querySelector('.pod-vp__play');
    var pmNote = pcm.querySelector('.pod-vp__note');
    var pmList = pcm.querySelector('.pod-list');
    var pmCur = PCDATA[0];

    var pmStop = function () { pmMedia.innerHTML = ''; pmVp.classList.remove('is-playing', 'is-audio'); };
    var pmRender = function () {
      var d = pmCur;
      pmPlay.setAttribute('aria-label', PL(PCUI.play) + ' – ' + PL(d.title));
      pmNote.textContent = PL(PCUI.soon);
      pmNote.hidden = !!(d.video || d.audio);
      pcm.querySelector('.pod-info__title').textContent = PL(d.title);
      pcm.querySelector('.pod-info__meta').textContent = pcMetaTxt(d);
      pcm.querySelector('.pod-info__guest').textContent = PL(d.guest);
      pcm.querySelector('.pod-info__desc').textContent = PL(d.desc);
      pcm.querySelector('.pod-list__head').textContent = PL(PCUI.strip);
      pmX.setAttribute('aria-label', PT('pm_close', 'סגירה'));
      // רשימת הפרקים — טקסט בלבד; הפרק הנבחר מודגש בתכלת
      pmList.innerHTML = '';
      PCDATA.forEach(function (e) {
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pod-row' + (e === d ? ' is-active' : '');
        b.setAttribute('data-ep', e.n);
        if (e === d) { b.setAttribute('aria-current', 'true'); }
        b.innerHTML = '<span class="pod-row__n"></span><span class="pod-row__t"></span><span class="pod-row__m"></span>';
        b.children[0].textContent = PL(PCUI.ep) + ' ' + e.n;
        b.children[1].textContent = PL(e.title);
        b.children[2].textContent = pcMin(e);
        li.appendChild(b);
        pmList.appendChild(li);
      });
    };
    var pmSelect = function (d) {
      if (!d || d === pmCur) { return; }
      pmStop();
      pmCur = d;
      var y = pmList.scrollTop;                        // הרשימה נשארת באותו מקום
      pmRender();
      pmList.scrollTop = y;
      var act = pmList.querySelector('.pod-row.is-active');
      if (act) { act.focus({ preventScroll: true }); }
    };
    var pcOpener = null;
    var pcOpen = function (d, opener) {
      pmStop();
      pmCur = d || PCDATA[0];
      pcOpener = opener || pcOpenBtn;
      pmRender();
      pcm.hidden = false;
      document.documentElement.classList.add('modal-open');
      pmBox.focus({ preventScroll: true });
      pmBox.scrollTop = 0; pmList.scrollTop = 0;
      void pcm.offsetWidth; pcm.classList.add('is-open');
    };
    var pcClose = function () {
      if (pcm.hidden) { return; }
      pmStop();
      pcm.classList.remove('is-open');
      pcm.hidden = true;
      document.documentElement.classList.remove('modal-open');
      if (pcOpener && pcOpener.isConnected) { pcOpener.focus(); }
    };
    pmPlay.addEventListener('click', function () {
      var d = pmCur;
      if (d.video) { pmMedia.innerHTML = ''; pmMedia.appendChild(pcVideoEl(d)); pmVp.classList.add('is-playing'); return; }
      if (d.audio) {                                   // שמע: נגן HTML5 בתחתית המסך (תמונת הגיטרות נשארת)
        var au = document.createElement('audio');
        au.src = d.audio; au.controls = true; au.autoplay = true;
        pmMedia.innerHTML = ''; pmMedia.appendChild(au); pmVp.classList.add('is-audio'); return;
      }
      pmNote.classList.remove('is-pulse'); void pmNote.offsetWidth; pmNote.classList.add('is-pulse');   // אין מדיה: ההודעה מהבהבת
    });
    pmList.addEventListener('click', function (e) {
      var r = e.target.closest ? e.target.closest('.pod-row[data-ep]') : null;
      if (!r) { return; }
      var n = r.getAttribute('data-ep');
      for (var i = 0; i < PCDATA.length; i++) { if (String(PCDATA[i].n) === n) { pmSelect(PCDATA[i]); break; } }
    });
    pcm.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-pcm-close]')) { pcClose(); }
    });
    document.addEventListener('keydown', function (e) {
      if (pcm.hidden) { return; }
      if (e.key === 'Escape') { e.stopPropagation(); pcClose(); return; }
      if (e.key === 'Tab') {                             // מלכודת פוקוס: כל הכפתורים בתוך החלון
        var f = Array.prototype.filter.call(pmBox.querySelectorAll('button, iframe, video[controls], audio[controls]'), function (x) { return !x.disabled && x.offsetParent !== null; });
        if (!f.length) { return; }
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
      }
    });
    pcOpenBtn.addEventListener('click', function () { pcOpen(PCDATA[0], pcOpenBtn); });

    // ----- כרטיסי הפרקים — אותו רכיב כמו כרטיסי #partners: כותרת (+ "פרק N") / תמונת הגיטרות עם ▶ / אורח · דקות
    //       (הרשת המקורית; הפס משכפל אותה) -----
    var pcGrid = pcSec.querySelector('.pod-eps');
    var pcFind = function (n) {
      for (var i = 0; i < PCDATA.length; i++) { if (String(PCDATA[i].n) === String(n)) { return PCDATA[i]; } }
      return null;
    };
    if (pcGrid) {
      PCDATA.forEach(function (d) {
        var c = document.createElement('div');
        c.className = 'partner-chip pod-card';
        c.setAttribute('data-ep', d.n);
        c.setAttribute('role', 'button');
        c.setAttribute('tabindex', '0');
        c.innerHTML =
          '<div class="partner-photo"><img src="' + PC_IMG + '" alt="" loading="lazy" decoding="async" draggable="false">' +
            '<span class="pod-card__badge"><span class="pod-card__chip"></span></span>' +
            '<span class="pod-card__min"></span>' +
            '<span class="pod-card__play">' + PC_PLAY + '</span></div>' +
          '<strong><span class="pod-card__title"><span class="pod-card__t"></span></span></strong>' +
          '<span class="partner-slogan"><span class="pod-card__guest"></span></span>';
        pcGrid.appendChild(c);
      });
      pcSec.addEventListener('click', function (e) {
        var c = e.target.closest ? e.target.closest('.pod-card[data-ep]') : null;
        if (c) { e.preventDefault(); pcOpen(pcFind(c.getAttribute('data-ep')), c); }
      });
      pcSec.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') { return; }
        var c = e.target.closest ? e.target.closest('.pod-card[data-ep]') : null;
        if (c && e.target === c) { e.preventDefault(); pcOpen(pcFind(c.getAttribute('data-ep')), c); }
      });
    }

    // ----- טקסטים בסקשן (כותרת, שורת המשנה) לפי השפה -----
    var pcFill = function () {
      pcSec.querySelectorAll('[data-pod]').forEach(function (n) {
        n.textContent = PL(PCUI[n.getAttribute('data-pod')]);
      });
      var cnt = pcSec.querySelector('.pod-head__count');
      if (cnt) { cnt.textContent = PL(PCUI.count).replace('{n}', PCDATA.length); }
      pcOpenBtn.setAttribute('aria-label', PL(PCUI.play) + ' – ' + PL(PCUI.eyebrow));
      if (pcGrid) {
        pcGrid.querySelectorAll('.pod-card[data-ep]').forEach(function (c) {
          var d = pcFind(c.getAttribute('data-ep'));
          if (!d) { return; }
          c.querySelector('.pod-card__chip').textContent = PL(PCUI.ep) + ' ' + d.n;
          c.querySelector('.pod-card__t').textContent = PL(d.title);
          c.querySelector('.pod-card__title').setAttribute('title', PL(d.title));       // הכותרת המלאה (בכרטיס היא נחתכת ב-"…" אחרי 2 שורות)
          c.querySelector('.pod-card__guest').textContent = PL(d.guest);
          c.querySelector('.pod-card__guest').setAttribute('title', PL(d.guest));
          c.querySelector('.pod-card__min').textContent = pcMin(d);
          c.setAttribute('aria-label', pcMetaTxt(d) + ' – ' + PL(d.title));
        });
      }
    };
    pcFill();

    /* ----- פס נע של הכרטיסים — אותו מנוע (initMarquee) ואותו רוחב כרטיס כמו בפס של #partners ----- */
    var pcqBox = pcSec.querySelector('.pod-marquee');
    var pcqTrack = pcqBox ? pcqBox.querySelector('.pt-track') : null;
    var pcqBuild = function () {};
    if (pcGrid && pcqBox && pcqTrack) {
      var pcqSrc = Array.prototype.slice.call(pcGrid.querySelectorAll('.pod-card'));
      var pcqE = initMarquee(pcqBox, pcqTrack, {
        isPaused: function () {
          if (!pcm.hidden) { return true; }                                                    // החלון פתוח
          try { if (pcqBox.querySelector(':focus-visible')) { return true; } } catch (err) {}
          return false;
        }
      });
      var pcqSet = function (reps, firstReal) {
        var f = document.createDocumentFragment();
        for (var r = 0; r < reps; r++) {
          pcqSrc.forEach(function (c) {
            var n = c.cloneNode(true);
            if (!(firstReal && r === 0)) { n.setAttribute('aria-hidden', 'true'); n.setAttribute('tabindex', '-1'); }
            f.appendChild(n);
          });
        }
        return f;
      };
      pcqBuild = function () {
        // רוחב כרטיס — אותה נוסחה כמו בפס של #partners: דסקטופ 5 בשורה, טאבלט 2 (עד 900px), מובייל 240
        var iw = window.innerWidth, gap = 16;
        var vw = pcqBox.clientWidth || iw;
        var cardW = iw < 768 ? 240
          : iw < 1024 ? Math.round((Math.min(vw, 900) - 20) / 2)
          : Math.round((vw - 4 * gap) / 5 * cardScale());
        pcqBox.style.setProperty('--pt-card-w', cardW + 'px');
        pcSec.style.setProperty('--pod-photo-w', (cardW - 2) + 'px');   // תמונת הכותרת = אזור התמונה של הכרטיס (בלי המסגרת)
        pcqBox.style.setProperty('--pt-card-gap', gap + 'px');
        var step = cardW + gap;
        var reps = Math.max(1, Math.ceil((vw + step) / (step * pcqSrc.length)));
        pcqTrack.innerHTML = '';
        pcqTrack.appendChild(pcqSet(reps, true));
        pcqTrack.appendChild(pcqSet(reps, false));
        pcqE.measure(reps * pcqSrc.length);
        // כל אזורי הכותרת בגובה הכותרת הגבוהה ביותר — התמונות על קו אחד (כמו ב-#partners)
        pcqBox.style.removeProperty('--pt-title-h');
        var h = 0;
        pcqTrack.querySelectorAll('.pod-card strong').forEach(function (t) { h = Math.max(h, t.offsetHeight); });
        if (h) { pcqBox.style.setProperty('--pt-title-h', h + 'px'); }
      };
      pcqBox.setAttribute('aria-label', PL(PCUI.strip));
      pcqBox.hidden = false;
      pcqBox.classList.add('is-on');
      pcGrid.classList.add('is-replaced');
      pcqBuild();
      window.addEventListener('load', pcqBuild);
      if (document.fonts && document.fonts.ready) { document.fonts.ready.then(pcqBuild); }
      var pcW = window.innerWidth, pcT;
      window.addEventListener('resize', function () {
        if (window.innerWidth === pcW) { return; }
        pcW = window.innerWidth; clearTimeout(pcT); pcT = setTimeout(pcqBuild, 200);
      });
    }
    if ('MutationObserver' in window) {
      var pcLang = document.documentElement.getAttribute('lang');   // רק החלפת שפה אמיתית
      new MutationObserver(function () {
        var cur = document.documentElement.getAttribute('lang') || 'he';
        if (cur === pcLang) { return; }
        pcLang = cur;
        pcFill();
        if (pcqBox) { pcqBox.setAttribute('aria-label', PL(PCUI.strip)); }
        pcqBuild();
        if (!pcm.hidden) { var y = pmList.scrollTop; pmRender(); pmList.scrollTop = y; }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
  }

  /* מפה במובייל: מכוסה עד הקשה, כדי שהחלקה עליה תגלול את הדף */
  var mapBtn = document.getElementById('mapActivate');
  if (mapBtn) {
    mapBtn.addEventListener('click', function () { mapBtn.parentNode.classList.add('is-active'); });
  }

  /* ---------------------------------------------------------------
     8) פרויקטים בביצוע — אותו פס נע כמו #projects (initMarquee המשותף).
        הכרטיסים המקוריים נשארים כרשת סטטית (גיבוי); הפס נבנה מהם במשוכפל.
     --------------------------------------------------------------- */
  var ipSec  = document.getElementById('in-progress');
  var ipGrid = ipSec ? ipSec.querySelector('.progress-grid') : null;
  var ipBox  = ipSec ? ipSec.querySelector('.ip-marquee') : null;
  var ipTrack = ipBox ? ipBox.querySelector('.ip-track') : null;

  if (ipSec && ipGrid && ipBox && ipTrack) {
    var ipSrc = Array.prototype.slice.call(ipGrid.querySelectorAll('.ip-item'));
    // שתי שורות (כמו #projects): שורה 1 בכיוון הנוכחי, שורה 2 בכיוון ההפוך; אותו מנוע, שני מופעים, ~40px/s
    var ipBox2 = ipSec.querySelector('.ip-marquee--2');
    var ipTrack2 = ipBox2 ? ipBox2.querySelector('.ip-track') : null;
    var ipPaused = function (box) {
      return function () {
        if (box.classList.contains('is-modal-paused')) { return true; }
        try { if (box.querySelector(':focus-visible')) { return true; } } catch (err) {}   // כמו #projects
        return false;
      };
    };
    var ipE = initMarquee(ipBox, ipTrack, { speed: 40, isPaused: ipPaused(ipBox) });
    var ipE2 = (ipBox2 && ipTrack2) ? initMarquee(ipBox2, ipTrack2, { speed: 40, dir: -1, isPaused: ipPaused(ipBox2) }) : null;

    var ipBuild = function () {
      var step = gmStep(ipTrack, ipSrc[0]);   // רוחב העיגול נקבע ב-CSS (--gm-circle)
      var vw = ipBox.clientWidth || window.innerWidth;
      function fill(track, eng, list) {
        var reps = Math.max(1, Math.ceil((vw + step) / (step * list.length)));
        function set(hidden) {
          var f = document.createDocumentFragment();
          for (var r = 0; r < reps; r++) {
            list.forEach(function (c) {
              var n = c.cloneNode(true);
              if (hidden || r > 0) { n.setAttribute('aria-hidden', 'true'); n.setAttribute('tabindex', '-1'); }
              f.appendChild(n);
            });
          }
          return f;
        }
        track.innerHTML = '';
        track.appendChild(set(false));
        track.appendChild(set(true));
        eng.measure(reps * list.length);
      }
      if (ipE2 && ipSrc.length > 3) {         // כרטיס 1 → שורה 1, כרטיס 2 → שורה 2, ...
        ipBox2.hidden = false; ipBox2.classList.add('is-on');
        fill(ipTrack, ipE, ipSrc.filter(function (c, i) { return i % 2 === 0; }));
        fill(ipTrack2, ipE2, ipSrc.filter(function (c, i) { return i % 2 === 1; }));
      } else {
        if (ipBox2) { ipBox2.classList.remove('is-on'); ipBox2.hidden = true; }
        fill(ipTrack, ipE, ipSrc);
      }
      if (window.setLanguage) { window.setLanguage(document.documentElement.getAttribute('lang') || 'he'); }
    };

    ipBox.hidden = false;
    ipBox.classList.add('is-on');
    ipGrid.classList.add('is-replaced');
    ipBuild();

    var ipTimer;
    var ipW = window.innerWidth;   // רק שינוי רוחב אמיתי (לא שורת כתובת בגלילה)
    window.addEventListener('resize', function () {
      if (window.innerWidth === ipW) { return; }
      ipW = window.innerWidth;
      clearTimeout(ipTimer);
      ipTimer = setTimeout(ipBuild, 200);
    });

    // התקדמות מתמלאת בכניסה ראשונה לתצוגה (גם בעותק המשוכפל)
    if ('IntersectionObserver' in window) {
      var ipIo = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { ipSec.classList.add('ip-in'); ipIo.disconnect(); } });
      }, { threshold: 0.15 });
      ipIo.observe(ipSec);
    } else { ipSec.classList.add('ip-in'); }

    if ('MutationObserver' in window) {
      var ipLang = document.documentElement.getAttribute('lang');   // מגן מלולאה אינסופית: setLanguage כותב שוב את lang ומפעיל את המשקיף
      new MutationObserver(function () {
        var cur = document.documentElement.getAttribute('lang') || 'he';
        if (cur === ipLang) { return; }
        ipLang = cur;
        if (window.setLanguage) { window.setLanguage(cur); }
      })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
  }


  /* ---------------------------------------------------------------
     9) Hero H1 — הלוגו + "בכל מקום במפה" כפס נע אינסופי (אותו מנוע initMarquee כמו #projects).
        הכותרת האמיתית (ל-SEO ולקוראי מסך) נשארת ב-.hero-mq__src (מוסתרת ויזואלית);
        הפס עצמו aria-hidden ונבנה ממנה מחדש בכל החלפת שפה.
     --------------------------------------------------------------- */
  var hmBox = document.querySelector('.hero-mq');
  var hmTrack = hmBox ? hmBox.querySelector('.hero-mq__track') : null;
  var hmSrc = document.querySelector('.hero-mq__src');
  if (hmBox && hmTrack && hmSrc) {
    var hmE = initMarquee(hmBox, hmTrack, {});
    var hmBuild = function () {
      var html = hmSrc.innerHTML.trim().replace(/(<img[^>]*>)\s+/i, '$1');   // בלי רווח/טקסט תועה בין הלוגו לטקסט
      var one = document.createElement('span');
      one.className = 'hero-mq__item'; one.innerHTML = html;
      hmTrack.innerHTML = ''; hmTrack.appendChild(one);
      var w = one.getBoundingClientRect().width || 600;
      var vw = hmBox.clientWidth || window.innerWidth;
      var reps = Math.max(1, Math.ceil((vw + w) / w));
      hmTrack.innerHTML = '';
      for (var k = 0; k < reps * 2; k++) {
        var it = document.createElement('span');
        it.className = 'hero-mq__item'; it.innerHTML = html;
        it.querySelectorAll('img').forEach(function (im) { im.setAttribute('alt', ''); im.setAttribute('draggable', 'false'); });
        hmTrack.appendChild(it);
      }
      hmE.measure(reps);
    };
    hmBuild();
    window.addEventListener('load', hmBuild);                          // אחרי טעינת הפונט/הלוגו — מדידה מדויקת
    window.addEventListener('pageshow', function (e) { if (e.persisted) { hmBuild(); } });   // חזרה מ-bfcache
    var hmW = window.innerWidth, hmT;
    window.addEventListener('resize', function () {
      if (window.innerWidth === hmW) { return; }
      hmW = window.innerWidth; clearTimeout(hmT); hmT = setTimeout(hmBuild, 200);
    });
    if ('MutationObserver' in window) {                               // החלפת שפה כותבת מחדש את המקור
      new MutationObserver(function () { clearTimeout(hmT); hmT = setTimeout(hmBuild, 50); })
        .observe(hmSrc, { childList: true, subtree: true, characterData: true });
    }
  }


  /* ---------------------------------------------------------------
     9ב) #about — שורת הסיום כפס נע אינסופי (אותו מנוע initMarquee כמו ה-Hero).
         הטקסט האמיתי נשאר פעם אחת ב-.about-mq__src (מוסתר ויזואלית); העותקים הנעים aria-hidden
         ונבנים מחדש בהחלפת שפה ורק בשינוי רוחב אמיתי.
     --------------------------------------------------------------- */
  // aqSetup(box): בונה פס נע לשורת הסיום. משמש גם את העותק שבחלון "המשך קריאה" (js/about.js קורא לו אחרי שהחלון מוצג, כשהרוחב ניתן למדידה)
  function aqSetup(aqBox) {
    var aqTrack = aqBox ? aqBox.querySelector('.about-mq__track') : null;
    var aqSrc = aqBox && aqBox.parentNode ? aqBox.parentNode.querySelector('.about-mq__src') : null;
    if (!(aqBox && aqTrack && aqSrc)) { return; }
    var aqE = initMarquee(aqBox, aqTrack, { speed: 45 });   // ~45px/s, רק לפס הזה
    var aqItem = function () {
      var one = document.createElement('span');
      one.className = 'about-mq__item';
      var parts = aqSrc.children;
      var mkLogo = function (decor) {                                      // אותו קובץ לוגו כמו בהדר
        var logo = document.createElement('img');
        logo.src = 'images/gad_mivnim_logo.svg';
        logo.className = 'about-mq__logo';
        logo.draggable = false;
        logo.decoding = 'async';
        if (decor) { logo.alt = ''; logo.setAttribute('aria-hidden', 'true'); } else { logo.alt = 'GAD MIVNIM'; }
        return logo;
      };
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i].cloneNode(true);
        if (i === parts.length - 1) { p.classList.add('is-reg'); }          // "משנים את הדרך..." — לא מודגש
        if (i === 1) { one.appendChild(mkLogo(false)); }                    // לוגו בין "בכל מקום במפה" ל"משנים את הדרך…"
        one.appendChild(p);
      }
      one.appendChild(mkLogo(true));                                        // לוגו שני אחרי "משנים את הדרך…" (דקורטיבי)
      return one;
    };
    var aqBuild = function () {
      if (!aqSrc.children.length || !aqBox.isConnected) { return; }
      aqTrack.innerHTML = '';
      var first = aqItem(); aqTrack.appendChild(first);
      var w = first.getBoundingClientRect().width || 600;
      var vw = aqBox.clientWidth || window.innerWidth;
      var reps = Math.max(1, Math.ceil((vw + w) / w));
      aqTrack.innerHTML = '';
      for (var k = 0; k < reps * 2; k++) { aqTrack.appendChild(aqItem()); }
      aqE.measure(reps);
    };
    aqBuild();
    window.addEventListener('load', aqBuild);
    if (document.fonts && document.fonts.load) { document.fonts.load('1em "Gveret Levin"', 'משנים').then(aqBuild, function () {}); }   // גופן המכחול — מדידה מחדש אחרי הטעינה
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(aqBuild); }
    var aqW = window.innerWidth, aqT;
    window.addEventListener('resize', function () {
      if (window.innerWidth === aqW) { return; }
      aqW = window.innerWidth; clearTimeout(aqT); aqT = setTimeout(aqBuild, 200);
    });
    if ('MutationObserver' in window) {
      new MutationObserver(function () { clearTimeout(aqT); aqT = setTimeout(aqBuild, 50); })
        .observe(aqSrc, { childList: true, subtree: true, characterData: true });
    }
  }
  window.gmAboutMq = aqSetup;
  aqSetup(document.querySelector('.about-mq'));

  /* ---------------------------------------------------------------
     9ב') #services — שלוש ה-✓ ("מתאמים לכם פרויקט מושלם" · "חשיבה מחוץ לקופסא" · "אבטחה סגורה ...") כפס נע מתחת לכרטיסי החטיבות.
         אותו מנוע initMarquee (דהייה בקצוות, עצירה במעבר עכבר, גרירה; "עצירת אנימציות" — סטטי). ~40px/s, רווח 16px (גם בתפר הלולאה).
         הטקסט האמיתי נשאר פעם אחת ב-.svc-pills__src; העותקים הנעים aria-hidden ונבנים מחדש בהחלפת שפה / שינוי רוחב.
     --------------------------------------------------------------- */
  (function () {
    var box = document.querySelector('.svc-mq');
    var track = box ? box.querySelector('.svc-mq__track') : null;
    var src = box ? box.parentNode.querySelector('.svc-pills__src') : null;
    if (!(box && track && src)) { return; }
    var eng = initMarquee(box, track, { speed: 40 });
    var item = function () {
      var one = document.createElement('span');
      one.className = 'svc-mq__item';
      for (var i = 0; i < src.children.length; i++) { one.appendChild(src.children[i].cloneNode(true)); }
      return one;
    };
    var build = function () {
      if (!src.children.length || !box.isConnected) { return; }
      track.innerHTML = '';
      var first = item(); track.appendChild(first);
      var w = first.getBoundingClientRect().width || 600;
      var vw = box.clientWidth || window.innerWidth;
      var reps = Math.max(1, Math.ceil((vw + w) / (w + 16)));
      track.innerHTML = '';
      for (var k = 0; k < reps * 2; k++) { track.appendChild(item()); }
      eng.measure(reps);
    };
    build();
    window.addEventListener('load', build);
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(build); }
    var ww = window.innerWidth, tm;
    window.addEventListener('resize', function () {
      if (window.innerWidth === ww) { return; }
      ww = window.innerWidth; clearTimeout(tm); tm = setTimeout(build, 200);
    });
    if ('MutationObserver' in window) {
      new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(build, 50); })
        .observe(src, { childList: true, subtree: true, characterData: true });
    }
  })();


  /* ---------------------------------------------------------------
     9ג) #info — הכותרת "עם קצת ידע... חשבנו בשבילכם על הכל..." כשורה נעה (אותו מנוע initMarquee כמו ה-Hero ו-#about).
         ה-<h2> האמיתי נשאר פעם אחת ב-.info-mq__src (מוסתר ויזואלית); העותקים הנעים aria-hidden.
     --------------------------------------------------------------- */
  var iqBox = document.querySelector('#info .info-mq');
  var iqTrack = iqBox ? iqBox.querySelector('.info-mq__track') : null;
  var iqSrc = document.querySelector('#info .info-mq__src');
  if (iqBox && iqTrack && iqSrc) {
    var iqE = initMarquee(iqBox, iqTrack, {});
    var iqItem = function () {
      var one = document.createElement('span');
      one.className = 'info-mq__item';
      iqSrc.childNodes.forEach(function (n) { one.appendChild(n.cloneNode(true)); });   // כולל הרווחים בין החלקים
      one.querySelectorAll('[data-i18n]').forEach(function (el) { el.removeAttribute('data-i18n'); });   // התרגום כותב רק למקור
      return one;
    };
    var iqBuild = function () {
      if (!iqSrc.textContent.trim()) { return; }
      iqTrack.innerHTML = '';
      var first = iqItem(); iqTrack.appendChild(first);
      var w = first.getBoundingClientRect().width || 600;
      var vw = iqBox.clientWidth || window.innerWidth;
      var reps = Math.max(1, Math.ceil((vw + w) / w));
      iqTrack.innerHTML = '';
      for (var k = 0; k < reps * 2; k++) { iqTrack.appendChild(iqItem()); }
      iqE.measure(reps);
    };
    iqBuild();
    window.addEventListener('load', iqBuild);
    if (document.fonts && document.fonts.load) { document.fonts.load('1em "Guttman Yad-Brush"', 'חשבנו').then(iqBuild, function () {}); }   // גופן המכחול
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(iqBuild); }
    var iqW = window.innerWidth, iqT;
    window.addEventListener('resize', function () {
      if (window.innerWidth === iqW) { return; }
      iqW = window.innerWidth; clearTimeout(iqT); iqT = setTimeout(iqBuild, 200);
    });
    if ('MutationObserver' in window) {
      new MutationObserver(function () { clearTimeout(iqT); iqT = setTimeout(iqBuild, 50); })
        .observe(iqSrc, { childList: true, subtree: true, characterData: true });
    }
  }


  /* ---------------------------------------------------------------
     10) כותרות העמוד (המשפט הגדול מתחת לגלולה) — כל העמודים. הגודל והריווח ב-CSS ("PAGE TITLE").
         דסקטופ (≥769): שורה אחת; אם רחבה מהמקום הפנוי — מקטינים עד 16px; אם גם אז לא נכנס — שבירה רגילה (לעולם לא חותכים).
         מובייל (≤768): עד שתי שורות — מקטינים עד 18px אם צריך.
         דסקטופ (≥1024): מרכז גלולת העמוד = מרכז עיגול הלוגו; מרכז הכותרת השנייה = מרכז גלולת "דף הבית".
     --------------------------------------------------------------- */
  function gmDocTop(el) {
    var y = 0;
    for (var n = el; n; n = n.offsetParent) y += n.offsetTop;
    return y;
  }
  /* מרכז הפריסה, בלי transform של אנימציית הכניסה (הגלולות נופלות 28px). אחרי האנימציה זה גם המרכז על המסך. */
  function gmLayoutCY(el) {
    return gmDocTop(el) + el.offsetHeight / 2;
  }
  function gmHeadHost(el) {
    var pod = el.closest('.pod-head');
    if (pod) return pod;
    var tn = el.closest('.tn-layout');
    if (tn) return tn;
    var div = el.closest('.division-top');
    if (div) return div;
    return el;
  }
  function gmAlignHeads() {
    var pill = document.querySelector('#main .page-eyebrow');
    var sec = pill && pill.closest('section');
    var logo = document.querySelector('.site-header .logo-img');
    var home = document.querySelector('.site-header .main-nav a[data-i18n="nav_home"]');
    var titles = document.querySelectorAll('#main .page-eyebrow + .section-title, #main .division-top-text > .section-title, #main .project-head-text > .section-title, #main .pod-head__text > .section-title, #main .tn-intro > .section-title');
    var desktop = window.innerWidth >= 1024 && logo && home;
    if (!desktop) {
      if (sec) sec.style.removeProperty('padding-top');
      Array.prototype.forEach.call(titles, function (el) { gmHeadHost(el).style.removeProperty('margin-top'); });
      if (typeof alignIdea === 'function') alignIdea();
      return;
    }
    if (pill && sec && pill.offsetHeight) {
      var want = gmLayoutCY(logo);
      var got = gmLayoutCY(pill);
      var d = want - got;
      if (Math.abs(d) >= 0.4) {
        var pad = parseFloat(getComputedStyle(sec).paddingTop) || 0;
        sec.style.setProperty('padding-top', (pad + d).toFixed(2) + 'px', 'important');
      }
    }
    var pass = function () {
      var wantH = gmLayoutCY(home);
      Array.prototype.forEach.call(titles, function (el) {
        if (el.offsetHeight < 1) return;
        var host = gmHeadHost(el);
        var gotH = gmLayoutCY(el);
        var dh = wantH - gotH;
        if (Math.abs(dh) < 0.4) return;
        var mt = parseFloat(getComputedStyle(host).marginTop) || 0;
        host.style.setProperty('margin-top', (mt + dh).toFixed(2) + 'px', 'important');
      });
    };
    pass();
    pass();
    if (typeof alignIdea === 'function') alignIdea();
  }
  var ptSel = '#main .page-eyebrow + .section-title, #main .division-top-text > .section-title, #main .project-head-text > .section-title, #main .pod-head__text > .section-title, #main .tn-intro > .section-title';
  var ptTitles = document.querySelectorAll(ptSel);
  if (ptTitles.length) {
    var ptAvail = function (el) {
      var par = el.parentElement, pcs = par && getComputedStyle(par);
      var w = par ? par.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight) : 0;   // רוחב התוכן בלי ריפוד
      var top = el.closest('.division-top'), act = top && top.querySelector('.division-actions');
      if (act && getComputedStyle(top).display === 'grid') { w = top.clientWidth - 2 * (act.offsetWidth + 24); }   // עמודות צד סימטריות
      return w;
    };
    var fitTitles = function () {
      var mobile = window.innerWidth <= 768;
      Array.prototype.forEach.call(ptTitles, function (el) {
        if (el.querySelector('.info-mq')) { return; }                  // #info: כותרת נעה (marquee) — לא נוגעים
        el.classList.remove('pt-wrap');
        if (el.closest('.division-top')) { el.closest('.division-top').classList.remove('pt-stack'); }
        el.style.removeProperty('--pt-fit');
        if (gmHeadHost(el) !== el) gmHeadHost(el).style.removeProperty('--pt-fit');
        el.style.removeProperty('--pt-ws');
        var base = parseFloat(getComputedStyle(el).fontSize), fs = base, min = mobile ? 18 : 16;
        var set = function () {
          var px = fs.toFixed(1) + 'px';
          el.style.setProperty('--pt-fit', px);
          var host = gmHeadHost(el);
          if (host !== el) host.style.setProperty('--pt-fit', px);
        };
        // קודם מצמצמים את הריווח בין המילים (עד .3em); רק אם עדיין לא נכנס — מקטינים גופן
        var ws = 0.45;
        var setWs = function () { el.style.setProperty('--pt-ws', ws.toFixed(2) + 'em'); };
        if (mobile) {
          while (el.getBoundingClientRect().height > fs * 1.3 * 2.2 && ws > 0) { ws = Math.max(0, ws - 0.05); setWs(); }   // מובייל: עד שתי שורות — מצמצמים עד 0
          while (el.getBoundingClientRect().height > fs * 1.3 * 2.2 && fs > min) { fs -= 0.5; set(); }
          return;
        }
        var shrink = function (avail) {
          var need = el.getBoundingClientRect().width;
          if (need > avail + 0.5) { fs = Math.max(min, Math.floor(base * avail / need * 2) / 2); set(); }
          while (el.getBoundingClientRect().width > avail + 0.5 && fs > min) { fs -= 0.5; set(); }
          return el.getBoundingClientRect().width <= avail + 0.5;
        };
        var avail = ptAvail(el);
        if (!avail) { return; }
        while (el.getBoundingClientRect().width > avail + 0.5 && ws > 0.3) { ws = Math.max(0.3, ws - 0.05); setWs(); }
        if (shrink(avail)) { return; }
        // עמוד חטיבה: אם לא נכנס בין הכפתורים — הכפתורים יורדים מתחת לכותרת והיא מקבלת את כל הרוחב
        var dtop = el.closest('.division-top');
        if (dtop && getComputedStyle(dtop).display === 'grid') {
          dtop.classList.add('pt-stack');
          if (shrink(ptAvail(el))) { return; }
        }
        el.classList.add('pt-wrap');                                           // לא נכנס גם ב-20px — שבירה רגילה (לא חותכים)
      });
      if (typeof fitIdea === 'function') { fitIdea(); }
      gmAlignHeads();
    };
    fitTitles();
    window.addEventListener('load', fitTitles);
    window.addEventListener('pageshow', function (e) { if (e.persisted) { fitTitles(); } });       // חזרה מ-bfcache
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(fitTitles); }
    var ptW = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== ptW) { ptW = window.innerWidth; fitTitles(); } });
    if ('MutationObserver' in window) {
      var ptTimer = 0;
      var ptMo = new MutationObserver(function () { clearTimeout(ptTimer); ptTimer = setTimeout(fitTitles, 30); });   // החלפת שפה / שם פרויקט נטען
      Array.prototype.forEach.call(ptTitles, function (el) { ptMo.observe(el, { childList: true, characterData: true, subtree: true }); });
    }
  }
  gmAlignHeads();
  window.addEventListener('load', gmAlignHeads);
  window.addEventListener('pageshow', function (e) { if (e.persisted) gmAlignHeads(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(gmAlignHeads);
  var alW = window.innerWidth;
  window.addEventListener('resize', function () { if (window.innerWidth !== alW) { alW = window.innerWidth; gmAlignHeads(); } });


  /* ---------------------------------------------------------------
     11b) #projects — לשוניות המגזר (4 גלולות) בשורה אחת, ממורכזות על ציר ה-H1 (מסך ≥769; ה-CSS ממרכז).
          אם השורה רחבה מהמקום: מקטינים רק את הרווח בין הגלולות (עד 4px); אם עדיין לא נכנס — גלילה אופקית
          (קלאס is-scroll). גודל, ריפוד וצבעי הגלולות לא משתנים. מובייל ≤768 — בלי שינוי.
     --------------------------------------------------------------- */
  var secTabs = document.querySelector('#projects .sector-tabs');
  if (secTabs) {
    var fitSecTabs = function () {
      secTabs.style.removeProperty('column-gap');
      secTabs.classList.remove('is-scroll');
      if (window.innerWidth <= 768) { return; }
      var n = secTabs.children.length;
      var over = secTabs.scrollWidth - secTabs.clientWidth;
      if (over <= 0 || n < 2) { return; }
      var gap = parseFloat(getComputedStyle(secTabs).columnGap) || 0;
      var next = Math.floor((gap - over / (n - 1)) * 10) / 10;
      if (next >= 4) { secTabs.style.columnGap = next + 'px'; }
      else { secTabs.style.columnGap = '4px'; secTabs.classList.add('is-scroll'); }
    };
    fitSecTabs();
    window.addEventListener('load', fitSecTabs);
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(fitSecTabs); }
    var stW = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== stW) { stW = window.innerWidth; fitSecTabs(); } });
    if ('MutationObserver' in window) {                                   // החלפת שפה משנה את טקסט הגלולות
      new MutationObserver(function () { setTimeout(fitSecTabs, 30); })
        .observe(secTabs, { childList: true, characterData: true, subtree: true });
    }
  }


  /* ---------------------------------------------------------------
     12) בורר השפה — תג עגול: הדגל במרכז המדויק, שם השפה מעוקל לאורך הקשת העליונה באמצע הטבעת החופשית
         (בין הדגל לקצה העיגול), כוכב קטן בקשת התחתונה. הטקסט נלקח מ-#langLabel ומתאים את עצמו לכל שפה.
         viewBox 0 0 100 100: עיגול r=50, דגל r=22 (44%), אמצע הטבעת r=36.
     --------------------------------------------------------------- */
  var lgBtn = document.getElementById('langBtn');
  var lgLabel = document.getElementById('langLabel');
  if (lgBtn && lgLabel) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'lang-arc');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var path = document.createElementNS(NS, 'path');
    path.setAttribute('id', 'langArcPath');
    path.setAttribute('fill', 'none');
    var txt = document.createElementNS(NS, 'text');
    var tp = document.createElementNS(NS, 'textPath');
    tp.setAttribute('href', '#langArcPath');
    tp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#langArcPath');
    tp.setAttribute('startOffset', '50%');
    tp.setAttribute('text-anchor', 'middle');
    txt.appendChild(tp);
    var star = document.createElementNS(NS, 'path');        // ✦ עדין בקשת התחתונה (r=36)
    star.setAttribute('class', 'lang-star');
    star.setAttribute('d', 'M50,82.5 Q50.9,85.1 53.5,86 Q50.9,86.9 50,89.5 Q49.1,86.9 46.5,86 Q49.1,85.1 50,82.5Z');
    svg.appendChild(path); svg.appendChild(txt); svg.appendChild(star);
    lgBtn.appendChild(svg);

    var RING_MID = 36, CAP = 0.7, SPAN = 125 * Math.PI / 180;   // אמצע הטבעת, גובה אות/גודל, פרישה רצויה (125°)
    var FS_MIN = 12.5, FS_MAX = 14, LS_MAX = 0.45;               // 12.5 יחידות = 7px בעיגול 56px
    var fitArc = function () {
      var t = (lgLabel.textContent || '').trim();
      tp.textContent = t;
      if (!t) { return; }
      var n = Math.max(t.length - 1, 1);
      var fs = 13, ls = 0, rb = RING_MID - CAP * fs / 2;
      txt.style.letterSpacing = '0px';
      for (var i = 0; i < 3; i++) {
        txt.style.fontSize = fs + 'px';
        rb = RING_MID - CAP * fs / 2;                              // אמצע גובה האותיות על r=36
        path.setAttribute('d', 'M ' + (50 - rb).toFixed(2) + ',50 A ' + rb.toFixed(2) + ',' + rb.toFixed(2) + ' 0 0 1 ' + (50 + rb).toFixed(2) + ',50');
        var L = tp.getComputedTextLength();
        if (!L) { return; }
        var T = rb * SPAN;
        fs = Math.max(FS_MIN, Math.min(FS_MAX, fs * T / L));        // קודם גודל, בין המינימום למקסימום
      }
      txt.style.fontSize = fs + 'px';
      rb = RING_MID - CAP * fs / 2;
      path.setAttribute('d', 'M ' + (50 - rb).toFixed(2) + ',50 A ' + rb.toFixed(2) + ',' + rb.toFixed(2) + ' 0 0 1 ' + (50 + rb).toFixed(2) + ',50');
      var L2 = tp.getComputedTextLength(), T2 = rb * SPAN;
      ls = Math.max(-0.1 * fs, Math.min(LS_MAX * fs, (T2 - L2) / n));   // אחר כך ריווח אותיות (לא מקצרים את המילה)
      txt.style.letterSpacing = ls.toFixed(2) + 'px';
      var pl = path.getTotalLength();                              // ריווח נוסף גם אחרי האות האחרונה — מקזזים כדי שהמילה תהיה סימטרית
      tp.setAttribute('startOffset', (50 + (ls / 2) / pl * 100).toFixed(2) + '%');
    };
    fitArc();
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(fitArc); }
    window.addEventListener('load', fitArc);
    if ('MutationObserver' in window) {
      new MutationObserver(fitArc).observe(lgLabel, { childList: true, characterData: true, subtree: true });
    }
  }

  /* ---------------------------------------------------------------
     12ב) תפריט השפות — נפתח תמיד בתוך המסך, לכיוון מרכז הדף.
          פופאובר צמוד לעיגול (10px מהקצה) עם חץ אליו. מחשב (≥1024): בצד הפונה למרכז, ממורכז אנכית לעיגול.
          טאבלט/טלפון: מתחת לעיגול. הצד נשמר ב-data-side, מיקום החץ ב---lm-arrow (CSS בסוף style.css).
          position: fixed; מקזזים את ראשית ה-containing block (אב עם backdrop-filter/transform) במדידה,
          כולל ה-scale של אנימציית הפתיחה.
     --------------------------------------------------------------- */
  var lmMenu = document.getElementById('langMenu');
  if (lgBtn && lmMenu && 'MutationObserver' in window) {
    var LM_M = 12, LM_GAP = 10, LM_ARROW_MIN = 16;
    var placeLangMenu = function () {
      if (lmMenu.hidden) { return; }
      lmMenu.style.left = '0px'; lmMenu.style.top = '0px';
      var o = lmMenu.getBoundingClientRect(), b = lgBtn.getBoundingClientRect();
      var w = lmMenu.offsetWidth, h = lmMenu.offsetHeight;          // גודל אמיתי, בלי ה-scale של האנימציה
      var s = w ? o.width / w : 1;
      var tOrig = getComputedStyle(lmMenu).transformOrigin.split(' ');
      var ox = o.left - parseFloat(tOrig[0]) * (1 - s), oy = o.top - parseFloat(tOrig[1]) * (1 - s);
      var vw = document.documentElement.clientWidth, vh = window.innerHeight;
      var cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      var toRight = cx < vw / 2;                                     // העיגול בחצי השמאלי — נפתחים ימינה
      var x, y, side;
      if (window.innerWidth >= 1024) {
        side = toRight ? 'right' : 'left';
        x = toRight ? b.right + LM_GAP : b.left - LM_GAP - w;
        if (x < LM_M || x + w > vw - LM_M) { side = toRight ? 'left' : 'right'; x = toRight ? b.left - LM_GAP - w : b.right + LM_GAP; }   // הפיכה
        y = cy - h / 2;
      } else {
        side = 'bottom';
        x = cx - w / 2;
        y = b.bottom + LM_GAP;
        if (y + h > vh - LM_M) { side = 'top'; y = b.top - LM_GAP - h; }
      }
      x = Math.max(LM_M, Math.min(x, vw - LM_M - w));
      y = Math.max(LM_M, Math.min(y, vh - LM_M - h));
      var arrow = (side === 'left' || side === 'right') ? cy - y : cx - x;
      arrow = Math.max(LM_ARROW_MIN, Math.min(arrow, ((side === 'left' || side === 'right') ? h : w) - LM_ARROW_MIN));
      lmMenu.setAttribute('data-side', side);
      lmMenu.style.setProperty('--lm-arrow', arrow.toFixed(1) + 'px');
      lmMenu.style.left = (x - ox).toFixed(1) + 'px';
      lmMenu.style.top = (y - oy).toFixed(1) + 'px';
    };
    var lmOpen = false;
    new MutationObserver(function () {
      var open = !lmMenu.hidden;
      if (open === lmOpen) { return; }
      lmOpen = open;
      if (open) {
        placeLangMenu();
        window.addEventListener('resize', placeLangMenu);
        window.addEventListener('scroll', placeLangMenu, { passive: true });
      } else {
        window.removeEventListener('resize', placeLangMenu);
        window.removeEventListener('scroll', placeLangMenu);
      }
    }).observe(lmMenu, { attributes: true, attributeFilter: ['hidden'] });
  }


  /* ---------------------------------------------------------------
     13) #about — "מדוע נולד הרעיון..." בשורה אחת (≥768), ובדסקטופ (≥1024) מרכז השורה
         בגובה מרכז גלולת הניווט "אודות הקבוצה" (הגלולה השנייה מימין). הכתב — הגדול ביותר
         שנכנס בשורה; מ-1440 לפחות 20px כשהרוחב מרשה. "מאז ועד היום..." באותו קו.
         מתחת ל-768 השבירה רגילה.
     --------------------------------------------------------------- */
  var ideaEl = document.querySelector('#about .about-grid > .about-sub--idea');
  var fitIdea = function () {};
  var alignIdea = function () {};
  if (ideaEl) {
    var IDEA_MIN = 6;
    var ideaGrid = ideaEl.parentElement;
    var ideaTitle = document.querySelector('#about .about-media-title');
    var placeIdeaSpan = function (nav) {
      var tiles = document.querySelector('#about .about-tiles');
      var textCol = ideaGrid.querySelector('.about-text');
      if (!tiles || !textCol || window.innerWidth < 1024) {
        ideaEl.style.marginInlineStart = '';
        ideaEl.style.marginInlineEnd = '';
        ideaEl.style.width = '';
        ideaEl.style.maxWidth = '';
        return;
      }
      var rtl0 = document.documentElement.getAttribute('dir') !== 'ltr';
      var tile0 = tiles.getBoundingClientRect();
      var pill0 = nav.getBoundingClientRect();
      var wantRight = rtl0 ? pill0.left - 20 : tile0.left - 10;
      var wantLeft = textCol.getBoundingClientRect().left;                 // קצה שמאלי = קצה שמאלי של הפסקה
      var now = ideaEl.getBoundingClientRect();
      if (Math.abs(now.right - wantRight) <= 1.5 && Math.abs(now.left - wantLeft) <= 1.5 && ideaEl.style.width) return;
      textCol.style.marginInlineStart = '0px';
      textCol.style.width = '';
      textCol.style.maxWidth = '';
      textCol.style.justifySelf = '';
      ideaEl.style.marginInlineStart = '0px';
      ideaEl.style.marginInlineEnd = '0px';
      ideaEl.style.width = '100%';
      ideaEl.style.maxWidth = 'none';
      var cell = textCol.getBoundingClientRect();
      var tile = tiles.getBoundingClientRect();
      var pill = nav.getBoundingClientRect();
      var rtl = document.documentElement.getAttribute('dir') !== 'ltr';
      var GAP_PILL = 20;
      var GAP_PHOTO = 10;
      var left, right;
      if (rtl) {
        right = pill.left - GAP_PILL;
        left = cell.left;                                                     // ה-"!" מסתיים בקצה שמאל הפסקה (לא נכנס לעמודת התמונות)
      } else {
        left = cell.left;
        right = tile.left - GAP_PHOTO;
      }
      var width = Math.max(80, right - left);
      var anchor = rtl ? cell.right : cell.left;
      var shift = rtl ? (right - anchor) : (anchor - left);
      ideaEl.style.marginInlineStart = (-shift).toFixed(1) + 'px';
      ideaEl.style.width = width.toFixed(1) + 'px';
    };
    var fitIdeaFont = function () {
      ideaEl.style.fontSize = '';
      if (window.innerWidth < 768) return;
      if (ideaEl.clientWidth < 40) return;
      var size = window.innerWidth >= 1366 ? 28 : 22;
      ideaEl.style.fontSize = size.toFixed(1) + 'px';
      var guard = 0;
      while (ideaEl.scrollWidth > ideaEl.clientWidth + 0.5 && size > IDEA_MIN && guard < 80) {
        size = Math.round((size - 0.5) * 10) / 10;
        ideaEl.style.fontSize = size.toFixed(1) + 'px';
        guard++;
      }
      while (ideaEl.scrollWidth > ideaEl.clientWidth + 0.5 && size > IDEA_MIN) {
        size = Math.round((size - 0.1) * 10) / 10;
        ideaEl.style.fontSize = size.toFixed(1) + 'px';
      }
      // כוונון סופי: הטקסט ממלא את רוחב הפסקה במדויק (שורה אחת, משנים רק את גודל הכתב)
      var rgI = document.createRange(); rgI.selectNodeContents(ideaEl);
      var wI = rgI.getBoundingClientRect().width;
      if (wI > 20 && ideaEl.clientWidth > 40 && size > IDEA_MIN) {
        var fine = Math.floor(size * ideaEl.clientWidth / wI * 100) / 100;
        if (fine < size + 1.5 && fine >= IDEA_MIN) { ideaEl.style.fontSize = fine.toFixed(2) + 'px'; }
      }
    };
    fitIdea = function () {
      if (window.innerWidth < 768) {
        ideaEl.style.marginInlineStart = '';
        ideaEl.style.marginInlineEnd = '';
        ideaEl.style.width = '';
        ideaEl.style.fontSize = '';
        alignIdea();
        return;
      }
      if (window.innerWidth < 1024) {
        ideaEl.style.marginInlineStart = '';
        ideaEl.style.marginInlineEnd = '';
        ideaEl.style.width = '';
        fitIdeaFont();
        return;
      }
      alignIdea();
    };
    var ideaLock = false;
    var ideaShiftY = function (el) {
      var ty = 0;
      for (var n = el; n && n !== document.body; n = n.parentElement) {
        var tr = getComputedStyle(n).transform;
        if (!tr || tr === 'none') continue;
        var mx = tr.match(/matrix\(([^)]+)\)/);
        if (!mx) continue;
        var parts = mx[1].split(',');
        if (parts.length === 6) ty += parseFloat(parts[5]) || 0;
      }
      return ty;
    };
    var alignTextToIdea = function () {
      var text = ideaGrid && ideaGrid.querySelector('.about-text');
      var more = ideaGrid && ideaGrid.querySelector('.about-more-link');
      if (!text) return;
      if (window.innerWidth < 1024) return;
      var rtl = document.documentElement.getAttribute('dir') !== 'ltr';
      var ideaR = ideaEl.getBoundingClientRect();
      var textR = text.getBoundingClientRect();
      var ideaStart = rtl ? ideaR.right : ideaR.left;
      var textStart = rtl ? textR.right : textR.left;
      var delta = rtl ? (ideaStart - textStart) : (textStart - ideaStart);
      if (Math.abs(delta) > 0.5) {
        var curM = parseFloat(text.style.marginInlineStart) || 0;
        text.style.maxWidth = 'none';
        text.style.justifySelf = 'start';
        text.style.marginInlineStart = (curM - delta).toFixed(2) + 'px';
        text.style.width = (textR.width + delta).toFixed(2) + 'px';
      }
      if (more) more.style.marginInlineStart = text.style.marginInlineStart;
    };
    alignIdea = function () {
      var title = ideaTitle;
      var text = ideaGrid && ideaGrid.querySelector('.about-text');
      var nav = document.querySelector('.site-header .main-nav a[data-i18n="nav_about"]');
      if (ideaLock) return;
      if (window.innerWidth < 1024 || !nav || !ideaGrid || window.scrollY > 2) {
        if (window.innerWidth < 1024 && ideaGrid) {
          ideaGrid.style.removeProperty('padding-top');
          if (title) title.style.removeProperty('margin-top');
          if (text) {
            text.style.marginTop = '';
            text.style.marginInlineStart = '';
            text.style.width = '';
            text.style.maxWidth = '';
            text.style.justifySelf = '';
          }
          var moreOff = ideaGrid.querySelector('.about-more-link');
          if (moreOff) moreOff.style.marginInlineStart = '';
        }
        return;
      }
      ideaLock = true;
      placeIdeaSpan(nav);
      fitIdeaFont();
      // sidePillDrop מזיז את הגלולה ב-translateY בזמן הנפילה. מחשבים את מקום המנוחה
      // (בלי לגעת ב-animation, כדי לא להפעיל אותה מחדש).
      var homePill = document.querySelector('.site-header .main-nav a[data-i18n="nav_home"]') || nav;   // מרכז = מרכז הגלולה "דף הבית"
      var pill = homePill.getBoundingClientRect();
      var ty = 0;
      var tr = getComputedStyle(homePill).transform;
      if (tr && tr !== 'none') {
        var mx = tr.match(/matrix\(([^)]+)\)/);
        if (mx) {
          var parts = mx[1].split(',');
          if (parts.length === 6) ty = parseFloat(parts[5]) || 0;
        }
      }
      var pillCY = pill.top - ty + pill.height / 2;
      var idea = ideaEl.getBoundingClientRect();
      var err = pillCY - (idea.top + idea.height / 2);
      if (Math.abs(err) > 0.5) {
        var cur = parseFloat(ideaGrid.style.paddingTop) || 0;
        ideaGrid.style.setProperty('padding-top', Math.max(0, cur + err).toFixed(2) + 'px', 'important');
      }
      var firstP = text && text.querySelector('p');
      if (firstP) {
        var ib = ideaEl.getBoundingClientRect();
        var gap = (firstP.getBoundingClientRect().top - ideaShiftY(firstP)) - ib.bottom;
        if (Math.abs(gap - 18) > 1) {
          var curM = parseFloat(text.style.marginTop) || 0;
          text.style.marginTop = (curM + (18 - gap)).toFixed(2) + 'px';
        }
      }
      if (title) {                                 // מרכז "מאז ועד היום..." = מרכז המשפט (= מרכז "דף הבית"); כל עמודת התמונות עולה יחד
        var i2 = ideaEl.getBoundingClientRect();
        var t = title.getBoundingClientRect();
        var d2 = (i2.top + i2.height / 2) - (t.top - ideaShiftY(title) + t.height / 2);
        if (Math.abs(d2) > 0.5) {
          var curT = parseFloat(title.style.marginTop) || 0;
          title.style.setProperty('margin-top', (curT + d2).toFixed(2) + 'px', 'important');
        }
      }
      alignTextToIdea();
      ideaLock = false;
    };
    fitIdea();
    var ideaNav = document.querySelector('.site-header .main-nav a[data-i18n="nav_about"]');
    if (ideaNav) ideaNav.addEventListener('animationend', function () { alignIdea(); });
    if ('ResizeObserver' in window) {
      var ideaWatch = new ResizeObserver(function () { alignIdea(); });
      var ideaEye = document.querySelector('#about .page-eyebrow');
      var ideaSec = document.getElementById('about');
      var ideaLogo = document.querySelector('.site-header .logo-img');
      if (ideaEye) ideaWatch.observe(ideaEye);
      if (ideaSec) ideaWatch.observe(ideaSec);
      if (ideaLogo) ideaWatch.observe(ideaLogo);
    }
    window.addEventListener('load', fitIdea);
    window.addEventListener('pageshow', function (e) { if (e.persisted) { fitIdea(); } });
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(fitIdea); }
    var ideaW = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth !== ideaW) { ideaW = window.innerWidth; fitIdea(); }
    });
    if ('MutationObserver' in window) {
      var ideaT = 0;
      var ideaRefit = function () { clearTimeout(ideaT); ideaT = setTimeout(fitIdea, 40); };
      new MutationObserver(ideaRefit).observe(ideaEl, { childList: true, characterData: true, subtree: true });
      new MutationObserver(ideaRefit).observe(document.documentElement, { attributes: true, attributeFilter: ['dir', 'lang'] });
    }
  }

  /* ---------------------------------------------------------------
     14) #about — הכותרת "מאז ועד היום..." כשורה נעה אינסופית (אותו מנוע initMarquee כמו שאר הפסים); התמונות סטטיות.
         הכותרת האמיתית נשארת פעם אחת ב-.about-hmq__src (מוסתרת ויזואלית); העותקים הנעים aria-hidden ונבנים מחדש
         בהחלפת שפה ורק בשינוי רוחב אמיתי. אחרי הבנייה מריצים מחדש את fitIdea (סעיף 13).
     --------------------------------------------------------------- */
  var hmqBox = document.querySelector('.about-hmq');
  var hmqTrack = hmqBox ? hmqBox.querySelector('.about-hmq__track') : null;
  var hmqSrc = document.querySelector('.about-hmq__src');
  if (hmqBox && hmqTrack && hmqSrc) {
    var hmqE = initMarquee(hmqBox, hmqTrack, {});
    var hmqBuild = function () {
      var html = hmqSrc.innerHTML.trim();
      if (!html) { return; }
      var mk = function () { var it = document.createElement('span'); it.className = 'about-hmq__item'; it.innerHTML = html; return it; };
      hmqTrack.innerHTML = '';
      var one = mk(); hmqTrack.appendChild(one);
      var w = one.getBoundingClientRect().width || 200;
      var vw = hmqBox.clientWidth || window.innerWidth;
      var reps = Math.max(1, Math.ceil((vw * 2) / w));
      hmqTrack.innerHTML = '';
      for (var k = 0; k < reps * 2; k++) { hmqTrack.appendChild(mk()); }
      hmqE.measure(reps);
      hmqBox.classList.add('is-ready');
      if (hmqBox.parentNode) { hmqBox.parentNode.classList.add('has-hmq'); }
      if (typeof fitIdea === 'function') { fitIdea(); }
    };
    hmqBuild();
    window.addEventListener('load', hmqBuild);
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(hmqBuild); }
    var hmqW = window.innerWidth, hmqT;
    window.addEventListener('resize', function () {
      if (window.innerWidth === hmqW) { return; }
      hmqW = window.innerWidth; clearTimeout(hmqT); hmqT = setTimeout(hmqBuild, 200);
    });
    if ('MutationObserver' in window) {
      new MutationObserver(function () { clearTimeout(hmqT); hmqT = setTimeout(hmqBuild, 50); })
        .observe(hmqSrc, { childList: true, subtree: true, characterData: true });
    }
  }


  /* ---------------------------------------------------------------
     15) #about — אריחי "מאז" ו"היום": כל תמונה ממלאת את האריח בדיוק ורצה כלפי מעלה.
         שני האריחים נעים כיחידה אחת: מנוע initMarquee אחד (axis:'y') עם offset אחד מניע את שתי הרצועות
         (אותה מהירות, אותו כיוון, אותה התחלה, אותו גובה תמונה ורווח) — גבולות התמונות תמיד באותו גובה.
         ריחוף/גרירה על אחד האריחים (המכל .about-tiles) עוצרים את שניהם; מחוץ למסך — שניהם נעצרים.
         ב-DOM של כל אריח רק 3 פריימים (קודם / נוכחי / הבא) שממוחזרים לפי אינדקס — לכן גם אם בכל אריח מספר תמונות שונה
         (ב"מאז" 102, ב"היום" 14) הלולאה נשארת מיושרת. התמונות עולות רק כשהאריחים קרובים למסך.
         המקור ב-.about-reel__src (התמונה הראשונה סטטית לפני המוכנות וב"עצירת אנימציות").
         רשימה ארוכה: data-src-base + data-count. לחיצה פותחת לייטבוקס על כל התמונות; גרירה לא נחשבת ללחיצה.
     --------------------------------------------------------------- */
  var RL_GAP = 10;                                           // הרווח בין תמונות (מראה את רקע הסקשן) — זהה ל-gap ב-CSS
  var rlTilesBox = document.querySelector('#about .about-tiles');
  var rlReels = [];
  Array.prototype.forEach.call(document.querySelectorAll('.about-tile--reel'), function (rlTile) {
    var rlTrack = rlTile.querySelector('.about-reel__track');
    var rlSrc = rlTile.querySelector('.about-reel__src');
    if (!rlTrack || !rlSrc || !rlTile.querySelector('.about-reel')) { return; }

    var rlList = [];
    Array.prototype.forEach.call(rlSrc.querySelectorAll('img'), function (im) {
      var u = im.getAttribute('src') || im.getAttribute('data-src');
      if (u) { rlList.push({ src: u, alt: im.getAttribute('alt') || '' }); }
    });
    var rlBase = rlSrc.getAttribute('data-src-base');
    var rlTotal = parseInt(rlSrc.getAttribute('data-count') || '0', 10);
    var rlExt = rlSrc.getAttribute('data-ext') || '.jpg';
    if (rlBase && rlTotal > rlList.length) {
      var rlAlt = (rlList[0] && rlList[0].alt) || 'GAD MIVNIM';
      for (var n = rlList.length + 1; n <= rlTotal; n++) {
        rlList.push({ src: rlBase + n + rlExt, alt: rlAlt });
      }
    }
    if (!rlList.length) { return; }

    var rlIndex = 0;
    function rlMod(i) {
      var len = rlList.length;
      return ((i % len) + len) % len;
    }
    var rlPre = {}, rlPreQ = [];
    function rlPreload(i) {
      var u = rlList[rlMod(i)].src;
      if (rlPre[u]) { return; }
      var im = new Image();
      im.decoding = 'async';
      im.src = u;
      rlPre[u] = im;
      rlPreQ.push(u);
      while (rlPreQ.length > 8) { delete rlPre[rlPreQ.shift()]; }
    }
    function rlWarm(idxs, done) {
      var left = idxs.length;
      if (!left) { done(); return; }
      idxs.forEach(function (i) {
        var im = new Image();
        var fin = function () {
          if (fin.did) { return; }
          fin.did = true;
          if (--left === 0) { done(); }
        };
        im.decoding = 'async';
        im.onload = im.onerror = fin;
        im.src = rlList[rlMod(i)].src;
        if (im.complete) { fin(); }
      });
    }
    function rlAssign(el, i) {
      if (!el) { return; }
      var rec = rlList[rlMod(i)];
      var im = el.querySelector('img');
      if (!im || im.getAttribute('src') === rec.src) { return; }
      im.alt = '';
      im.decoding = 'async';
      im.src = rec.src;
    }
    // סיבוב ה-DOM (לא החלפת src של הפריים שנראה) — הלולאה נשארת בלי קפיצה
    function rlStep(dir) {
      if (dir > 0) {
        rlTrack.appendChild(rlTrack.firstElementChild);
        rlIndex = rlMod(rlIndex + 1);
        rlAssign(rlTrack.children[2], rlIndex + 1);
      } else {
        rlTrack.insertBefore(rlTrack.lastElementChild, rlTrack.firstElementChild);
        rlIndex = rlMod(rlIndex - 1);
        rlAssign(rlTrack.children[0], rlIndex - 1);
      }
      rlPreload(rlIndex + 2);
      rlPreload(rlIndex - 2);
    }

    rlTrack.innerHTML = '';
    for (var s = 0; s < 3; s++) {
      var it = document.createElement('span');
      it.className = 'about-reel__item';
      var cl = document.createElement('img');
      cl.alt = '';
      cl.decoding = 'async';
      cl.draggable = false;
      it.appendChild(cl);
      rlTrack.appendChild(it);
    }

    var reel = {
      tile: rlTile, track: rlTrack, step: rlStep, ready: false, armed: false, tries: 0,
      // גובה האריח המדויק (כולל שברי פיקסל) — כל פריים בגובה האריח בדיוק
      height: function () { return rlTile.getBoundingClientRect().height; },
      size: function (h) {
        Array.prototype.forEach.call(rlTrack.children, function (el) { el.style.height = h + 'px'; });
      },
      reveal: function () {
        var kids = rlTrack.children;
        rlAssign(kids[0], rlIndex - 1);
        rlAssign(kids[1], rlIndex);
        rlAssign(kids[2], rlIndex + 1);
        rlPreload(rlIndex + 2);
        var h = reel.height();
        if (!h) {
          if (reel.tries++ < 90) { requestAnimationFrame(reel.reveal); }
          return;
        }
        reel.size(h);
        rlTile.classList.add('is-ready');
        reel.ready = true;
        rlLayout();
      },
      arm: function () {
        if (reel.armed) { return; }
        reel.armed = true;
        rlWarm([0, 1, 2, rlList.length - 1], reel.reveal);
      }
    };
    rlReels.push(reel);

    rlTile.addEventListener('click', function (e) {
      var it = e.target.closest ? e.target.closest('.about-reel__item') : null;
      if (!it || !window.openImageLightbox) { return; }
      var kids = Array.prototype.slice.call(rlTrack.children);
      var slot = kids.indexOf(it);
      if (slot < 0) { return; }
      window.openImageLightbox(rlList, rlMod(rlIndex + (slot - 1)));
    });
  });

  if (rlTilesBox && rlReels.length) {
    // "רצועה" וירטואלית אחת: מנוע אחד כותב את אותו transform לשתי הרצועות
    var rlProxy = { style: {}, children: rlReels[0].track.children };
    Object.defineProperty(rlProxy.style, 'transform', {
      set: function (v) { rlReels.forEach(function (r) { r.track.style.transform = v; }); },
      get: function () { return rlReels[0].track.style.transform; }
    });
    var rlE = initMarquee(rlTilesBox, rlProxy, {
      axis: 'y',
      speed: 40,
      place: function (st, prevW, prevOff) {
        var f = 0;                                  // שני האריחים מתחילים יחד, בלי הזזה זה ביחס לזה
        if (prevW) {
          f = (-prevOff / prevW) - 1;
          f = ((f % 1) + 1) % 1;
          if (f > 0.999) { f = 0; }
        }
        st.offset = -st.W * (1 + f);                // -W = תמונה מלאה; עד -2W = המעבר. W כולל את הרווח
      },
      wrap: function (st) {
        if (!st.W) { return; }
        var guard = 0;
        while (st.offset <= -2 * st.W && guard++ < 40) {
          st.offset += st.W;
          rlReels.forEach(function (r) { r.step(1); });
        }
        while (st.offset > -st.W && guard++ < 80) {
          st.offset -= st.W;
          rlReels.forEach(function (r) { r.step(-1); });
        }
      }
    });
    // מידות + מדידה מחדש לשני האריחים יחד: גובה תמונה = גובה האריח, צעד הלולאה = גובה + רווח
    var rlLayout = function () {
      var hs = rlReels.filter(function (r) { return r.ready; }).map(function (r) { return r.height(); }).filter(Boolean);
      if (!hs.length) { return false; }
      var h = hs[0];
      rlReels.forEach(function (r) { if (r.ready) { r.size(h); } });
      rlE.measure(1, h + RL_GAP);
      return true;
    };
    var rlT;
    var rlStart = function () {
      window.addEventListener('resize', function () {
        clearTimeout(rlT);
        rlT = setTimeout(rlLayout, 200);
      });
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (ents) {
          if (ents.some(function (e) { return e.isIntersecting; })) {
            io.disconnect();
            rlReels.forEach(function (r) { r.arm(); });        // שני האריחים נטענים ומתחילים יחד
          }
        }, { rootMargin: '600px 0px' });
        io.observe(rlTilesBox);
      } else {
        rlReels.forEach(function (r) { r.arm(); });
      }
      rlLayout();
    };
    if (document.readyState === 'complete') { rlStart(); }
    else { window.addEventListener('load', rlStart); }
  }


});

/* קנה המידה של הכרטיסים בפסים הנעים (#partners, #podcast) — מ---card-scale ב-CSS (דסקטופ 0.85) */
function cardScale() {
  var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--card-scale'));
  return v > 0 ? v : 1;
}

/* ---------------------------------------------------------------
   האתר כבר לא PWA (הוסר 2026-11-12): ניקוי חד-פעמי של Service Worker ישן אם נשאר רשום בדפדפן.
   רק מבטל רישום — בלי טעינה מחדש (אין לולאה). המחיקה של ה-Cache נעשית ב-/sw.js (kill-switch).
   --------------------------------------------------------------- */
(function () {
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.getRegistrations) { return; }
  navigator.serviceWorker.getRegistrations().then(function (regs) {
    regs.forEach(function (reg) { reg.unregister(); });
  }).catch(function () {});
  // Cache ישן של ה-PWA שנשאר בלי Service Worker (למשל התקנה שנכשלה) — האתר לא משתמש ב-Cache Storage בכלל
  if (window.caches && caches.keys) {
    caches.keys().then(function (keys) {
      keys.forEach(function (k) { if (k.indexOf('gad-') === 0) { caches.delete(k); } });
    }).catch(function () {});
  }
})();

/* Hero (דסקטופ >768): הכותרת הנעה "בכל מקום במפה" + הלוגו העגול שבמרכזה — מרכז אנכי = מרכז שורת הגלולות הראשונה ("דף הבית" / "מידע לאזרח ולבונה").
   מזיזים רק את הכותרת (position:relative; top:-lift) — שאר ה-Hero נשאר במקומו. ה-lift מחושב כאן ומוזן ל-CSS כמשתנה --hero-title-lift. */
(function () {
  var title = document.querySelector('.hero .hero-title');
  var nav = document.querySelector('.site-header .main-nav');
  if (!title || !nav) { return; }
  var root = document.documentElement;
  var mq = window.matchMedia('(min-width: 769px)');
  function restY(el) {                                   // מרכז אנכי בלי הזזות transform (אנימציית הנפילה של הגלולות)
    var r = el.getBoundingClientRect(), ty = 0;
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      var t = getComputedStyle(n).transform;
      var m = t && t !== 'none' && t.match(/matrix\(([^)]+)\)/);
      if (m) { var a = m[1].split(','); if (a.length === 6) { ty += parseFloat(a[5]) || 0; } }
    }
    return (r.top + r.bottom) / 2 - ty;
  }
  function fitTitle() {
    if (!mq.matches) { root.style.removeProperty('--hero-title-lift'); return; }
    var pills = nav.querySelectorAll('ul li a');
    var home = nav.querySelector('a[data-i18n="nav_home"]') || pills[0];
    if (!home || !home.getBoundingClientRect().height) { return; }
    var cur = parseFloat(getComputedStyle(title).top) || 0;               // ההזזה הנוכחית (top) — נכללת במדידה
    var logo = title.querySelector('.hero-mq__item .hero-title__logo') || title;   // מרכז הלוגו = מרכז הכותרת
    var base = restY(logo) - cur;                                         // מקום הלוגו כש-top = 0
    var lift = base - restY(home);                                        // כמה למעלה כדי להגיע למרכז הגלולה
    root.style.setProperty('--hero-title-lift', lift.toFixed(2) + 'px');
  }
  /* קבוצת אולם התצוגה ("בקרוב" + "לרשותכם…" + "הרצליה ישראל" + המסגרת/מסך הפרסומות) עולה למעלה: ראש "בקרוב" = 28px מתחת לתחתית הכותרת הנעה
     (כולל הלוגו העגול). הזזה ויזואלית בלבד (top:-lift) — הזרימה, הכותרת והניווט לא זזים; המסך הגדל נמדד מחדש (js/promo-window.js) לפי האירוע gm:herofit. */
  var GRP_GAP = 28;
  function restBottom(el) {
    var r = el.getBoundingClientRect(), ty = 0;
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      var t = getComputedStyle(n).transform;
      var m = t && t !== 'none' && t.match(/matrix\(([^)]+)\)/);
      if (m) { var a = m[1].split(','); if (a.length === 6) { ty += parseFloat(a[5]) || 0; } }
    }
    return { top: r.top - ty, bottom: r.bottom - ty };
  }
  function fitGroup() {
    var badge = document.querySelector('.hero .hero-badge');
    var logo = title.querySelector('.hero-mq__item .hero-title__logo') || title.querySelector('.hero-title__logo') || title;
    if (!badge || !badge.getBoundingClientRect().height) { return; }
    var cur = parseFloat(root.style.getPropertyValue('--hero-grp-lift')) || 0;
    var d = restBottom(badge).top - (restBottom(logo).bottom + GRP_GAP);     // כמה הבאדג' רחוק מהמקום הרצוי
    var next = Math.max(0, cur + d);
    if (Math.abs(next - cur) < 0.05) { return; }
    root.style.setProperty('--hero-grp-lift', next.toFixed(2) + 'px');
  }
  /* שורת "הרצליה ישראל" (והמסך שמתחתיה) עולה קרוב יותר ל"לרשותכם…": רווח של 12px (דסקטופ) / 8px (מובייל) בין תחתית הכתב של "לרשותכם" לראש הכתב של "הרצליה". הזזה ויזואלית (--hero-loc-lift). */
  function restRange(el) {
    var rg = document.createRange(); rg.selectNodeContents(el);
    var r = rg.getBoundingClientRect(), ty = 0;
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      var t = getComputedStyle(n).transform;
      var m = t && t !== 'none' && t.match(/matrix\(([^)]+)\)/);
      if (m) { var a = m[1].split(','); if (a.length === 6) { ty += parseFloat(a[5]) || 0; } }
    }
    return { top: r.top - ty, bottom: r.bottom - ty };
  }
  function fitLoc() {
    var sh = document.querySelector('.hero .hero-showroom'), loc = document.querySelector('.hero .hero-location');
    if (!sh || !loc) { return; }
    var want = window.matchMedia('(max-width: 768px)').matches ? 8 : 12;
    var cur = parseFloat(root.style.getPropertyValue('--hero-loc-lift')) || 0;
    var gap = restRange(loc).top - restRange(sh).bottom;
    var next = Math.max(0, cur + (gap - want));
    if (Math.abs(next - cur) < 0.05) { return; }
    root.style.setProperty('--hero-loc-lift', next.toFixed(2) + 'px');
  }
  function fit() {
    fitTitle();
    fitGroup();
    fitLoc();
    try { window.dispatchEvent(new Event('gm:herofit')); } catch (e) { /* ignore */ }
  }
  var tm;
  var refit = function () { clearTimeout(tm); tm = setTimeout(fit, 60); };
  fit();
  window.addEventListener('load', function () { fit(); setTimeout(fit, 1200); });
  window.addEventListener('resize', refit);
  if (mq.addEventListener) { mq.addEventListener('change', fit); }
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(fit); }
  if ('MutationObserver' in window) { new MutationObserver(refit).observe(root, { attributes: true, attributeFilter: ['lang', 'dir'] }); }
})();

/* Hero: גודל הכתב של "לרשותכם אולם תצוגה…" נקבע ב-CSS בלבד (1.62rem דסקטופ / 1.25rem מובייל). */
