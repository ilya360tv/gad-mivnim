/* GAD MIVNIM — מוזיקת רקע (opt-in בלבד, אף פעם לא מתחיל לבד). נטען מתוך a11y.js, רק בדפים הציבוריים.
   רשימת השמעה: הטבלה music_tracks (פעילים, לפי sort_order) דרך cms_public — מנוהלת בלשונית "מוזיקה" ב-content.html.
   גיבוי: media/music/playlist.json (נבנה ע"י node tools/build-playlist.js) — רק אם המסד לא ענה / הטבלה עוד לא קיימת. אין שירים — אין כפתור.
   מקור הקובץ: file_path שמתחיל ב-media/ = Vercel; אחרת media/music/music-map.json (נכתב ע"י ה-Action השעתי) → Vercel, ועד אז הבאקט site-music. */
(function () {
  function init() {
  'use strict';
  if (window.__gadMusic) { return; }
  window.__gadMusic = true;
  var KEY = 'gad-music', DEF_VOL = 0.35, DUCK = 0.2;
  var root = document.documentElement;
  var st = { on: false, vol: DEF_VOL, idx: 0, t: 0 };
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw) { st.on = !!raw.on; st.vol = isFinite(raw.vol) ? Math.min(1, Math.max(0, +raw.vol)) : DEF_VOL; st.idx = raw.idx | 0; st.t = +raw.t || 0; } } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  var list = [], audio = null, btn, arrow, panel, slider, nameEl, nameBox, pctEl, playBtn, ducked = false, fadeTimer = 0, blocked = false, skipRun = 0;

  /* ---------- הצהרת נגישות: שורה על המוזיקה ---------- */
  function addStatement() {
    var p4 = document.querySelector('.a11y-modal__content [data-i18n="a11y_p4"]');
    if (!p4 || document.getElementById('musicStmt')) { return; }
    var p = document.createElement('p'); p.id = 'musicStmt';
    var en = (root.lang || '').indexOf('he') !== 0;
    p.textContent = en ? 'Background music is off by default and can be stopped at any time using the speaker button.' : 'מוזיקת הרקע באתר כבויה כברירת מחדל, ואפשר לעצור אותה בכל רגע באמצעות כפתור הרמקול.';
    p4.parentNode.insertBefore(p, p4);
  }

  /* ---------- CSS ---------- */
  function css() {
    var s = document.createElement('style');
    s.textContent =
      '.music-fab{position:fixed;z-index:2000;right:22px;bottom:22px;width:56px;height:56px;border:none;border-radius:50%;background:#1e5aa8;color:#fff;font-size:26px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px rgba(22,163,74,.55),0 0 18px rgba(22,163,74,.4),0 10px 18px rgba(0,0,0,.5);font-family:"Segoe UI Emoji","Apple Color Emoji",sans-serif;padding:0}' +
      '.music-fab:hover{background:#17497f}.music-fab:focus-visible,.music-arrow:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
      '.music-fab.is-on{background:#15803d}' +
      '.music-fab::after{content:attr(data-tip);position:absolute;white-space:nowrap;bottom:calc(100% + 8px);right:0;background:#111418;color:#fff;font:600 .78rem Heebo,Assistant,sans-serif;padding:4px 9px;border-radius:8px;opacity:0;pointer-events:none;transform:translateY(3px);transition:opacity .15s,transform .15s}' +
      '.music-fab:hover::after,.music-fab:focus-visible::after{opacity:1;transform:none}' +
      '.music-fab .music-go{display:none;position:absolute;top:-30px;white-space:nowrap;background:#111418;color:#fff;font:700 .78rem Heebo,Assistant,sans-serif;padding:4px 9px;border-radius:999px}' +
      '.music-fab.is-blocked .music-go{display:block}' +
      '.music-arrow{position:fixed;z-index:2001;width:22px;height:22px;border-radius:50%;border:2px solid #fff;background:#111418;color:#fff;font-size:11px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}' +
      '.music-panel{position:fixed;z-index:2002;width:300px;max-width:calc(100vw - 28px);box-sizing:border-box;background:linear-gradient(160deg,rgba(18,40,32,.82),rgba(14,28,52,.82));-webkit-backdrop-filter:blur(16px) saturate(1.3);backdrop-filter:blur(16px) saturate(1.3);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:18px;box-shadow:0 14px 40px rgba(0,0,0,.45),0 0 0 1px rgba(22,163,74,.35);padding:12px 14px 14px;direction:rtl;text-align:right;font-family:Heebo,Assistant,Rubik,sans-serif;display:none}' +
      '.music-panel.is-open{display:block}.music-panel__head{display:flex;align-items:center;gap:8px;margin:0 0 10px}' +
      '.music-panel__name{flex:1;min-width:0;overflow:hidden;white-space:nowrap;font-weight:700;font-size:.92rem;margin:0}.music-panel__name span{display:inline-block;padding-inline-end:2px}' +
      '.music-panel__name.is-long span{animation:musicName var(--mdur,12s) linear infinite alternate}' +
      '@keyframes musicName{0%,12%{transform:translateX(0)}88%,100%{transform:translateX(var(--mov,0))}}' +
      'html.a11y-no-motion .music-panel__name.is-long span{animation:none}@media (prefers-reduced-motion:reduce){.music-panel__name.is-long span{animation:none}}' +
      '.music-panel__row{display:flex;align-items:center;justify-content:center;gap:10px}.music-panel__row+.music-panel__row{margin-top:10px}' +
      '.music-panel button{border:none;background:rgba(255,255,255,.14);color:#fff;border-radius:50%;width:44px;height:44px;min-width:44px;font-size:18px;line-height:1;cursor:pointer;padding:0;font-family:"Segoe UI Emoji","Apple Color Emoji",sans-serif}' +
      '.music-panel button.music-main{background:#16a34a;width:52px;height:52px;min-width:52px;font-size:22px}.music-panel button.music-x{width:40px;height:40px;min-width:40px;font-size:15px;background:transparent}' +
      '.music-panel button:hover{background:rgba(255,255,255,.26)}.music-panel button.music-main:hover{background:#15803d}' +
      '.music-panel button:focus-visible,.music-panel input[type=range]:focus-visible{outline:3px solid #7dd3fc;outline-offset:2px}' +
      '.music-panel input[type=range]{flex:1;min-width:0;height:40px;accent-color:#22c55e;cursor:pointer}.music-pct{min-width:42px;text-align:center;font-weight:700;font-size:.85rem;direction:ltr}' +
      /* אנימציית הדגשה ("▶ להמשך") — רק אם התנועה מותרת */
      '@keyframes musicPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}' +
      'html:not(.a11y-no-motion) .music-fab.is-blocked{animation:musicPulse 1.1s ease-in-out infinite}' +
      '@media (prefers-reduced-motion:reduce){.music-fab.is-blocked{animation:none!important}}' +
      /* מובייל / טאבלט: הנגישות ו"חזרה למעלה" עולים 68px כדי לפנות מקום לכפתור המוזיקה מתחתיהם */
      '@media (max-width:1023.98px){' +
      '.music-arrow{right:14px;bottom:62px}.music-panel{right:22px;left:auto;bottom:calc(22px + 56px + 10px)}}' +
      '@media (max-width:560px){.music-fab{width:48px;height:48px;bottom:16px;font-size:22px}.music-arrow{bottom:54px}.music-panel{right:14px;bottom:calc(16px + 48px + 10px)}}' +
      /* דסקטופ: בעמודה השמאלית, ישר מתחת לכפתור הנגישות; כל הערימה עולה 68px כדי להישאר בתוך המסך */
      '@media (min-width:1024px){' +
      '.music-fab{left:calc((var(--side-w) - 56px)/2);right:auto;bottom:auto;top:calc(var(--fab-top) + 56px + 14px)}' +
      '.music-fab::after{bottom:auto;right:auto;left:calc(100% + 10px);top:50%;transform:translateY(-50%)}.music-fab:hover::after,.music-fab:focus-visible::after{transform:translateY(-50%)}' +
      '.music-fab .music-go{top:auto;left:calc(100% + 8px)}' +
      '.music-arrow{left:calc((var(--side-w) - 56px)/2 + 40px);right:auto;bottom:auto;top:calc(var(--fab-top) + 56px + 14px + 38px)}' +
      '.music-panel{left:calc(var(--side-w) + 12px);right:auto;top:auto;bottom:max(16px,calc(100vh - var(--fab-top) - 56px - 14px - 56px))}}' +
      'html.nav-open .music-fab,html.nav-open .music-arrow{visibility:hidden}';
    document.head.appendChild(s);
  }

  /* ---------- שמע ---------- */
  function target() { return st.vol * (ducked ? DUCK : 1); }
  function ramp(to, ms, done) {
    clearInterval(fadeTimer);
    if (!audio) { return; }
    var from = audio.volume, t0 = Date.now();
    if (!ms) { audio.volume = to; if (done) { done(); } return; }
    fadeTimer = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / ms);
      audio.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k >= 1) { clearInterval(fadeTimer); if (done) { done(); } }
    }, 40);
  }
  function load(i, t) {
    st.idx = ((i % list.length) + list.length) % list.length;
    audio.src = list[st.idx].src;
    if (t > 0) { audio.addEventListener('loadedmetadata', function f() { audio.removeEventListener('loadedmetadata', f); try { audio.currentTime = t; } catch (e) {} }); }
    nameEl.textContent = list[st.idx].title; fitName();
  }
  function ensureAudio() {
    if (audio) { return; }
    audio = new Audio(); audio.preload = 'none'; audio.volume = 0;
    audio.addEventListener('ended', function () { skipRun = 0; st.t = 0; next(true); });
    audio.addEventListener('error', function () { if (st.on && ++skipRun < list.length) { next(true); } else { setOn(false); } });
    audio.addEventListener('playing', function () { skipRun = 0; });
    load(st.idx, st.t);
  }
  function next(autoplay) { st.t = 0; load(st.idx + 1, 0); save(); if (autoplay || st.on) { play(false); } }
  function play(fade) {
    ensureAudio();
    var p = audio.play();
    var ok = function () { blocked = false; st.on = true; sync(); save(); ramp(target(), fade === false ? 300 : 1200); };
    if (p && p.then) { p.then(ok, function () { if (st.on) { blocked = true; sync(); } }); } else { ok(); }
  }
  function setOn(on) {
    if (on) { st.on = true; play(true); }
    else { st.on = false; blocked = false; if (audio) { ramp(0, 400, function () { audio.pause(); }); } sync(); save(); }
  }
  function setVolUI() { if (slider) { slider.value = Math.round(st.vol * 100); slider.setAttribute('aria-valuetext', Math.round(st.vol * 100) + '%'); } if (pctEl) { pctEl.textContent = Math.round(st.vol * 100) + '%'; } }
  function fitName() {
    if (!nameBox) { return; }
    nameBox.classList.remove('is-long');
    requestAnimationFrame(function () {
      var ov = nameEl.offsetWidth - nameBox.clientWidth;
      if (ov > 2) { nameBox.style.setProperty('--mov', ov + 'px'); nameBox.style.setProperty('--mdur', Math.max(6, ov / 25) + 's'); nameBox.classList.add('is-long'); }
    });
  }
  function prev() {
    ensureAudio();
    if (audio.currentTime > 3) { audio.currentTime = 0; st.t = 0; save(); return; }
    st.t = 0; load(st.idx - 1, 0); save(); if (st.on) { play(false); }
  }
  function sync() {
    var playing = st.on && !blocked;
    btn.classList.toggle('is-on', playing);
    btn.classList.toggle('is-blocked', st.on && blocked);
    btn.firstChild.nodeValue = blocked && st.on ? '▶' : (playing ? '🔊' : '🔇');
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    btn.setAttribute('aria-label', playing ? 'השתקת מוזיקת רקע' : (blocked && st.on ? 'המשך מוזיקת רקע' : 'הפעלת מוזיקת רקע'));
    if (playBtn) { playBtn.textContent = playing ? '⏸' : '▶'; playBtn.setAttribute('aria-label', playing ? 'השהיה' : 'ניגון'); }
  }

  /* ---------- Ducking: וידאו (פרסומות) עם קול → המוזיקה ל-20% ---------- */
  function checkDuck() {
    var any = false, vs = document.getElementsByTagName('video');
    for (var i = 0; i < vs.length; i++) { var v = vs[i]; if (!v.paused && !v.ended && !v.muted && v.volume > 0) { any = true; break; } }
    if (any !== ducked) { ducked = any; if (audio && st.on && !blocked) { ramp(target(), 500); } }
  }
  ['play', 'playing', 'pause', 'ended', 'volumechange', 'emptied'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.target && e.target.tagName === 'VIDEO') { checkDuck(); } }, true); });

  /* ---------- UI ---------- */
  function build() {
    css();
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'music-fab'; btn.id = 'musicFab';
    btn.setAttribute('aria-label', 'הפעלת מוזיקת רקע'); btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('data-tip', 'מוזיקת רקע');
    btn.appendChild(document.createTextNode('🔇'));
    var go = document.createElement('span'); go.className = 'music-go'; go.setAttribute('aria-hidden', 'true'); go.textContent = '▶ להמשך'; btn.appendChild(go);
    arrow = document.createElement('button');
    arrow.type = 'button'; arrow.className = 'music-arrow'; arrow.textContent = '▾';
    arrow.setAttribute('aria-label', 'בקרי מוזיקה'); arrow.setAttribute('aria-expanded', 'false'); arrow.setAttribute('aria-controls', 'musicPanel');
    panel = document.createElement('div');
    panel.className = 'music-panel'; panel.id = 'musicPanel'; panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', 'נגן מוזיקת רקע');
    panel.innerHTML = '<div class="music-panel__head"><p class="music-panel__name" id="musicName" aria-live="polite"><span></span></p><button type="button" class="music-x" id="musicClose" aria-label="סגירת בקרי המוזיקה">✕</button></div>' +
      '<div class="music-panel__row"><button type="button" id="musicPrev" aria-label="שיר קודם">⏮</button><button type="button" class="music-main" id="musicPlay" aria-label="ניגון">▶</button><button type="button" id="musicNext" aria-label="שיר הבא">⏭</button></div>' +
      '<div class="music-panel__row"><button type="button" id="musicVolDn" aria-label="הנמכת עוצמה">🔉</button><input type="range" id="musicVol" min="0" max="100" step="1" aria-label="עוצמת קול"><button type="button" id="musicVolUp" aria-label="הגברת עוצמה">🔊</button><span class="music-pct" id="musicPct" aria-hidden="true"></span></div>';
    document.body.appendChild(btn); document.body.appendChild(arrow); document.body.appendChild(panel);
    nameEl = panel.querySelector('#musicName span'); nameBox = panel.querySelector('#musicName'); playBtn = panel.querySelector('#musicPlay'); slider = panel.querySelector('#musicVol');
    nameEl.textContent = list[Math.min(Math.max(st.idx, 0), list.length - 1)].title;
    pctEl = panel.querySelector('#musicPct'); setVolUI();

    var pressTimer = 0, longDone = false;
    function togglePanel(open, viaKey) { var o = open === undefined ? !panel.classList.contains('is-open') : open; panel.classList.toggle('is-open', o); arrow.setAttribute('aria-expanded', o ? 'true' : 'false'); if (o) { fitName(); if (viaKey) { playBtn.focus(); } } }
    btn.addEventListener('pointerdown', function () { longDone = false; pressTimer = setTimeout(function () { longDone = true; togglePanel(true); }, 600); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { btn.addEventListener(ev, function () { clearTimeout(pressTimer); }); });
    btn.addEventListener('contextmenu', function (e) { if (longDone) { e.preventDefault(); } });
    btn.addEventListener('click', function () {
      if (longDone) { longDone = false; return; }
      if (st.on && blocked) { play(true); return; }
      setOn(!(st.on && !blocked));
    });
    arrow.addEventListener('click', function (e) { togglePanel(undefined, e.detail === 0); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('is-open')) { togglePanel(false); arrow.focus(); } });
    document.addEventListener('click', function (e) { if (panel.classList.contains('is-open') && !panel.contains(e.target) && e.target !== arrow && e.target !== btn && !btn.contains(e.target)) { togglePanel(false); } });
    playBtn.addEventListener('click', function () { if (st.on && !blocked) { setOn(false); } else { setOn(true); } });
    panel.querySelector('#musicNext').addEventListener('click', function () { ensureAudio(); st.on = true; next(true); });
    function setVol(v) { st.vol = Math.min(1, Math.max(0, Math.round(v * 100) / 100)); setVolUI(); if (audio) { ramp(target(), 0); } save(); }
    slider.addEventListener('input', function () { setVol(slider.value / 100); });
    panel.querySelector('#musicVolDn').addEventListener('click', function () { setVol(st.vol - 0.1); });
    panel.querySelector('#musicVolUp').addEventListener('click', function () { setVol(st.vol + 0.1); });
    panel.querySelector('#musicPrev').addEventListener('click', function () { prev(); });
    panel.querySelector('#musicClose').addEventListener('click', function () { togglePanel(false); arrow.focus(); });

    /* שמירת מיקום, וחידוש אחרי מעבר דף */
    setInterval(function () { if (audio && st.on && !blocked && !audio.paused) { st.t = audio.currentTime; save(); } }, 500);
    var keep = function () { if (audio && st.on && !blocked) { st.t = audio.currentTime; } save(); };
    window.addEventListener('pagehide', keep); document.addEventListener('visibilitychange', function () { if (document.hidden) { keep(); } });
    sync();
    if (st.on) {
      play(false); /* ננסה לחדש; אם הדפדפן חוסם — הכפתור מפעפע "▶ להמשך" */
      var evs = ['click', 'touchend', 'keydown'];
      var kick = function () { if (!st.on) { evs.forEach(function (ev) { document.removeEventListener(ev, kick, true); }); return; } if (blocked) { evs.forEach(function (ev) { document.removeEventListener(ev, kick, true); }); play(false); } };
      evs.forEach(function (ev) { document.addEventListener(ev, kick, true); });
    }
    addStatement();
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.js-a11y-statement')) { setTimeout(addStatement, 0); } });
  }

  var CFG = window.GM_SUPABASE || { url: 'https://sihttuieondsukpjdsvv.supabase.co', key: 'sb_publishable_LHWYdDvkw_uK83ZE8RyxPQ_1G5vClXN' };   // מפתח ציבורי, כמו ב-cms-data.js
  function fromFallback() {
    return fetch('media/music/playlist.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (j) {
      return (Array.isArray(j) ? j : []).filter(function (x) { return x && x.file; }).map(function (x) { return { title: String(x.title || x.file), src: 'media/music/' + encodeURIComponent(String(x.file)) }; });
    });
  }
  function fromDb() {
    if (!CFG || !CFG.url || !CFG.key) { return Promise.reject(new Error('no config')); }
    var rpc = fetch(CFG.url + '/rest/v1/rpc/cms_public', {
      method: 'POST', cache: 'no-store', headers: { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key, 'Content-Type': 'application/json' }, body: '{}'
    }).then(function (r) { if (!r.ok) { throw new Error('rpc'); } return r.json(); });
    var map = fetch('media/music/music-map.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
    return Promise.all([rpc, map]).then(function (res) {
      var rows = res[0] && res[0].music_tracks, map2 = res[1] || {};
      if (!Array.isArray(rows)) { throw new Error('no music_tracks'); }      // הטבלה עוד לא קיימת → גיבוי
      return rows.filter(function (x) { return x && x.file_path; }).map(function (x) {
        var p = String(x.file_path), src;
        if (/^media\//.test(p)) { src = p.split('/').map(encodeURIComponent).join('/'); }
        else if (map2[p] && /^media\/music\//.test(map2[p])) { src = map2[p].split('/').map(encodeURIComponent).join('/'); }
        else { src = CFG.url.replace(/\/+$/, '') + '/storage/v1/object/public/site-music/' + p; }
        return { title: String(x.title || ''), src: src };
      });
    });
  }
  fromDb().catch(fromFallback).then(function (l) {
    list = l;
    if (!list.length) { return; }
    if (st.idx >= list.length || st.idx < 0) { st.idx = 0; st.t = 0; }
    if (document.body) { build(); } else { document.addEventListener('DOMContentLoaded', build); }
  }).catch(function () {});
  }
  /* עמוד שנטען מראש (prerender) מחכה להפעלה, כדי לקרוא את מצב המוזיקה העדכני (שיר/שנייה) ולא ישן */
  if (document.prerendering) { document.addEventListener('prerenderingchange', init, { once: true }); } else { init(); }
})();
