/* ==========================================================================
   GAD MIVNIM — music-admin.js: לשונית "מוזיקה" בסטודיו (content.html) — ניהול רשימת מוזיקת הרקע של האתר.
   הנתונים בטבלה music_tracks (RLS + שרת /api/upload-url בודקים הכול; כאן רק מציגים). הנגן באתר קורא את הרשימה מ-cms_public.
   שיר חדש: MP3 / M4A עד 15MB + שם + חובה לאשר זכות השמעה. אחרי ההעלאה ה-Action השעתי מכווץ אותו ל-128kbps ומעביר ל-Vercel.
   ========================================================================== */
(function () {
  'use strict';
  var M = window.StudioMusic = {};
  var ctx, store, panel, rows = [], audio = null, playingId = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (id) { return document.getElementById(id); };
  var chip = function (cls, text) { return '<span class="adm-chip adm-chip-' + cls + '">' + esc(text) + '</span>'; };
  var extOf = function (n) { var m = /\.([a-z0-9]+)$/i.exec(n || ''); return m ? m[1].toLowerCase() : ''; };
  var MAX = 15 * 1024 * 1024;
  var fmtLen = function (s) { return s > 0 ? Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) : '—'; };
  var byId = function (id) { return rows.filter(function (r) { return r.id === id; })[0] || null; };

  M.stop = function () {
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
    playingId = null;
  };

  M.render = function (container, c) {
    ctx = c; store = c.store; panel = container;
    M.stop();
    panel.innerHTML =
      '<div class="ct-bar"><h2 class="adm-h2" id="muTitle" tabindex="-1">מוזיקת רקע</h2>' +
      '<button type="button" class="adm-btn adm-btn-primary ct-big" id="muAdd">+ הוספת שיר</button></div>' +
      '<p class="adm-note">כך מנהלים את המוזיקה שהגולשים יכולים להפעיל באתר (היא לא מתנגנת לבד). המתג מפעיל או מכבה שיר, ' +
      'גרירה (⠿) או החצים ↑↓ משנים את הסדר. שיר חדש עולה ראשית בקובץ זמני, ובתוך שעה בערך מכווץ אוטומטית ועובר לשרת האתר.</p>' +
      '<div id="muBody"><p class="adm-empty adm-card">טוען…</p></div>';
    $('muAdd').addEventListener('click', addForm);
    panel.onclick = onClick;
    load();
  };

  function load() {
    store.music.list().then(function (r) { rows = r || []; draw(); fillLengths(); }, function () {
      $('muBody').innerHTML = '<p class="adm-error" role="alert">טעינת רשימת השירים נכשלה. ייתכן שהמערכת עדיין לא הוגדרה במסד הנתונים.</p>';
    });
  }

  function draw() {
    var body = $('muBody');
    if (!body) { return; }
    body.innerHTML = rows.length ? '<ul class="st-list" id="muList">' + rows.map(function (r, i) {
      var moved = /^media\//.test(r.file_path);
      return '<li class="st-row mu-row adm-card' + (r.id === playingId ? ' is-playing' : '') + '" data-id="' + esc(r.id) + '" draggable="true">' +
        '<span class="st-grip" aria-hidden="true" title="גרירה">⠿</span>' +
        '<span class="st-main"><strong>' + esc(r.title) + '</strong><span class="adm-muted"><span data-len>' + esc(fmtLen(r.duration_sec)) + '</span>' +
          (moved ? '' : ' · ממתין לכיווץ') + '</span>' +
          (r.rights_confirmed ? '' : '<span class="mu-warn">⚠ לא אושרה זכות השמעה — צריך לוודא שמותר להשמיע את השיר</span>') + '</span>' +
        '<label class="adm-switch"><input type="checkbox" data-act="active"' + (r.active ? ' checked' : '') + ' aria-label="פעיל באתר: ' + esc(r.title) + '"><span>' + (r.active ? 'פעיל' : 'כבוי') + '</span></label>' +
        '<span class="adm-acts">' +
          '<button type="button" class="adm-btn adm-btn-sm" data-act="play" aria-label="' + (r.id === playingId ? 'עצירת' : 'השמעת') + ' ' + esc(r.title) + '">' + (r.id === playingId ? '⏸' : '▶') + '</button>' +
          '<button type="button" class="adm-btn adm-btn-sm adm-btn-ghost" data-act="up" aria-label="העלאה למעלה"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
          '<button type="button" class="adm-btn adm-btn-sm adm-btn-ghost" data-act="down" aria-label="הורדה למטה"' + (i === rows.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button type="button" class="adm-btn adm-btn-sm" data-act="edit">שם</button>' +
          '<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-act="delete" aria-label="מחיקת ' + esc(r.title) + '">✕</button></span></li>';
    }).join('') + '</ul>' : '<p class="adm-empty adm-card">אין שירים עדיין. לחצו על "הוספת שיר".</p>';
  }

  // שירים שאין להם אורך שמור — מודדים בדפדפן ומציגים (לא נשמר)
  function fillLengths() {
    rows.filter(function (r) { return !r.duration_sec; }).forEach(function (r) {
      var a = new Audio(); a.preload = 'metadata';
      a.addEventListener('loadedmetadata', function () {
        var li = panel && panel.querySelector('[data-id="' + r.id + '"] [data-len]');
        if (li && isFinite(a.duration)) { li.textContent = fmtLen(Math.round(a.duration)); }
      });
      a.src = store.music.url(r.file_path);
    });
  }

  /* ---------- השמעה לדוגמה ---------- */
  function togglePlay(r) {
    if (!audio) {
      audio = new Audio();
      audio.addEventListener('ended', function () { playingId = null; draw(); });
      audio.addEventListener('timeupdate', function () { if (!document.body.contains($('muList'))) { M.stop(); } });
      audio.addEventListener('error', function () { if (playingId) { playingId = null; draw(); ctx.toast('אי אפשר להשמיע את הקובץ'); } });
    }
    if (playingId === r.id) { M.stop(); draw(); return; }
    audio.src = store.music.url(r.file_path);
    playingId = r.id;
    audio.play().then(draw, function () { playingId = null; draw(); ctx.toast('אי אפשר להשמיע את הקובץ'); });
    draw();
  }

  /* ---------- פעולות ברשימה ---------- */
  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b) { return; }
    var li = b.closest('.mu-row'); if (!li) { return; }
    var id = li.getAttribute('data-id'), r = byId(id), act = b.getAttribute('data-act');
    if (!r) { return; }
    if (act === 'play') { togglePlay(r); }
    else if (act === 'edit') { editForm(r); }
    else if (act === 'delete') { remove(r); }
    else if (act === 'up' || act === 'down') {
      var i = rows.indexOf(r), j = act === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= rows.length) { return; }
      rows.splice(j, 0, rows.splice(i, 1)[0]);
      saveOrder(id, act);
    }
  }
  panelChange();
  function panelChange() {
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.matches || !t.matches('.mu-row [data-act="active"]')) { return; }
      var r = byId(t.closest('.mu-row').getAttribute('data-id'));
      if (r) { setActive(r, t.checked, t); }
    });
  }
  function setActive(r, on, box) {
    if (on && !r.rights_confirmed) {
      box.checked = false;
      confirmRights(r);
      return;
    }
    box.disabled = true;
    store.music.update(r.id, { active: on }).then(function (row) {
      Object.assign(r, row); ctx.toast(on ? 'השיר פעיל באתר ✓' : 'השיר כובה'); draw();
    }, function () { box.checked = !on; box.disabled = false; ctx.toast('אין הרשאה או שהפעולה נכשלה, נסו שוב'); });
  }
  function confirmRights(r) {
    ctx.openModal('אישור זכות השמעה',
      '<p class="adm-p">לפני שמפעילים את "' + esc(r.title) + '" באתר, צריך לאשר שמותר להשמיע אותו.</p>' +
      '<div class="adm-field"><label class="adm-check"><input type="checkbox" id="muRights"><span>אני מאשר/ת שיש לנו זכות להשמיע את השיר באתר (שיר חופשי / רישיון)</span></label></div>' +
      '<div class="adm-form-actions"><button type="button" class="adm-btn adm-btn-primary" id="muRightsGo" disabled>אישור והפעלה</button><button type="button" class="adm-btn adm-btn-ghost" data-close>ביטול</button></div>');
    $('muRights').addEventListener('change', function () { $('muRightsGo').disabled = !this.checked; });
    $('muRightsGo').addEventListener('click', function () {
      this.disabled = true;
      store.music.update(r.id, { rights_confirmed: true, active: true }).then(function (row) {
        Object.assign(r, row); ctx.closeModal(); ctx.toast('השיר פעיל באתר ✓'); draw();
      }, function () { $('muRightsGo').disabled = false; ctx.toast('אין הרשאה או שהפעולה נכשלה, נסו שוב'); });
    });
  }
  function remove(r) {
    ctx.confirmBox('מחיקת שיר', 'למחוק את "' + r.title + '" לצמיתות? השיר יפסיק להתנגן באתר.', 'מחיקה', true).then(function (yes) {
      if (!yes) { return; }
      if (playingId === r.id) { M.stop(); }
      store.music.del(r.id).then(function () {
        rows = rows.filter(function (x) { return x.id !== r.id; });
        if (/^music\//.test(r.file_path)) { store.music.removeFiles([r.file_path]).catch(function () {}); }
        ctx.toast('השיר נמחק'); draw();
      }, function () { ctx.toast('המחיקה נכשלה או שאין הרשאה'); });
    });
  }
  function editForm(r) {
    ctx.openModal('שם השיר',
      '<div class="adm-field"><label for="muName">שם השיר (מוצג בנגן באתר)</label><input id="muName" class="adm-input" maxlength="120" value="' + esc(r.title) + '"></div>' +
      '<p class="adm-error" id="muNameErr" role="alert" hidden></p>' +
      '<div class="adm-form-actions"><button type="button" class="adm-btn adm-btn-primary" id="muNameGo">שמירה</button><button type="button" class="adm-btn adm-btn-ghost" data-close>ביטול</button></div>');
    $('muNameGo').addEventListener('click', function () {
      var v = $('muName').value.trim();
      if (!v) { $('muNameErr').textContent = 'יש לכתוב שם לשיר'; $('muNameErr').hidden = false; return; }
      this.disabled = true;
      store.music.update(r.id, { title: v }).then(function (row) { Object.assign(r, row); ctx.closeModal(); ctx.toast('נשמר ✓'); draw(); },
        function () { $('muNameGo').disabled = false; $('muNameErr').textContent = 'השמירה נכשלה, נסו שוב'; $('muNameErr').hidden = false; });
    });
  }

  /* ---------- סדר: חצים וגרירה ---------- */
  function saveOrder(focusId, act) {
    draw();
    if (focusId) {
      var nb = panel.querySelector('[data-id="' + focusId + '"] [data-act="' + act + '"]');
      if (nb && !nb.disabled) { nb.focus(); } else { var o = panel.querySelector('[data-id="' + focusId + '"] [data-act="edit"]'); if (o) { o.focus(); } }
    }
    store.music.reorder(rows.map(function (x) { return x.id; })).then(function () { ctx.toast('הסדר נשמר'); }, function () { ctx.toast('שמירת הסדר נכשלה'); load(); });
  }
  var dragId = null;
  document.addEventListener('dragstart', function (e) {
    var li = e.target.closest && e.target.closest('.mu-row'); if (!li) { return; }
    dragId = li.getAttribute('data-id'); li.classList.add('is-dragging'); e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', dragId); } catch (x) { /* ignore */ }
  });
  document.addEventListener('dragover', function (e) { if (dragId && e.target.closest && e.target.closest('.mu-row')) { e.preventDefault(); } });
  document.addEventListener('drop', function (e) {
    var li = e.target.closest && e.target.closest('.mu-row');
    if (!dragId || !li) { return; }
    e.preventDefault();
    var ids = rows.map(function (x) { return x.id; }), from = ids.indexOf(dragId), to = ids.indexOf(li.getAttribute('data-id'));
    dragId = null;
    if (from < 0 || to < 0 || from === to) { draw(); return; }
    rows.splice(to, 0, rows.splice(from, 1)[0]);
    saveOrder();
  });
  document.addEventListener('dragend', function () { dragId = null; var d = document.querySelector('.mu-row.is-dragging'); if (d) { d.classList.remove('is-dragging'); } });

  /* ---------- הוספת שיר ---------- */
  function measure(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file), a = new Audio(), done = false;
      function fin(v) { if (done) { return; } done = true; URL.revokeObjectURL(url); resolve(v); }
      a.preload = 'metadata';
      a.addEventListener('loadedmetadata', function () { fin(isFinite(a.duration) && a.duration > 0 ? Math.round(a.duration) : null); });
      a.addEventListener('error', function () { fin(null); });
      setTimeout(function () { fin(null); }, 8000);
      a.src = url;
    });
  }
  function addForm() {
    ctx.openModal('הוספת שיר',
      '<div class="adm-field"><label for="muFile">קובץ שיר (MP3 או M4A, עד 15MB)</label><input id="muFile" class="adm-input" type="file" accept=".mp3,.m4a,audio/mpeg,audio/mp4"></div>' +
      '<div class="adm-field"><label for="muNew">שם השיר (מוצג בנגן באתר)</label><input id="muNew" class="adm-input" maxlength="120"></div>' +
      '<div class="adm-field"><label class="adm-check"><input type="checkbox" id="muRights2" required><span>אני מאשר/ת שיש לנו זכות להשמיע את השיר באתר (שיר חופשי / רישיון)</span></label></div>' +
      '<p class="adm-error" id="muErr" role="alert" hidden></p><p class="adm-note" id="muProg" role="status" hidden></p>' +
      '<div class="adm-form-actions"><button type="button" class="adm-btn adm-btn-primary" id="muGo" disabled>העלאה והוספה</button><button type="button" class="adm-btn adm-btn-ghost" data-close>ביטול</button></div>');
    var file = $('muFile'), name = $('muNew'), ok = $('muRights2'), go = $('muGo'), err = $('muErr'), prog = $('muProg');
    function showErr(t) { err.textContent = t; err.hidden = !t; }
    function check() {
      var f = file.files[0], t = '';
      if (f) {
        if (['mp3', 'm4a'].indexOf(extOf(f.name)) === -1) { t = 'יש לבחור קובץ MP3 או M4A'; }
        else if (f.size > MAX) { t = 'הקובץ גדול מדי — המקסימום 15MB'; }
      }
      showErr(t);
      go.disabled = !(f && !t && name.value.trim() && ok.checked);
    }
    file.addEventListener('change', function () {
      var f = file.files[0];
      if (f && !name.value.trim()) { name.value = f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim().slice(0, 120); }
      check();
    });
    name.addEventListener('input', check); ok.addEventListener('change', check);
    go.addEventListener('click', function () {
      var f = file.files[0]; if (!f) { return; }
      go.disabled = true; file.disabled = name.disabled = ok.disabled = true;
      prog.hidden = false; prog.textContent = 'מעלה ובודק את הקובץ… (לא לסגור את החלון)';
      var title = name.value.trim(), canPublish = true, path;
      measure(f).then(function (len) {
        return store.music.upload(f).then(function (r) { path = r.path; return len; });
      }).then(function (len) {
        var next = rows.reduce(function (m, x) { return Math.max(m, x.sort_order || 0); }, 0) + 1;
        return store.music.add({ title: title, file_path: path, duration_sec: len, sort_order: next, active: canPublish, rights_confirmed: true });
      }).then(function (row) {
        rows.push(row); ctx.closeModal(); ctx.toast('השיר נוסף ✓'); draw();
      }, function (e2) {
        // השורה לא נשמרה (למשל אין הרשאה לפרסם) — מנסים שוב כטיוטה כבויה, ואם גם זה נכשל מנקים את הקובץ
        if (path && !(e2 && e2.he)) {
          return store.music.add({ title: title, file_path: path, duration_sec: null, sort_order: rows.length + 1, active: false, rights_confirmed: true }).then(function (row) {
            rows.push(row); ctx.closeModal(); ctx.toast('השיר נוסף כטיוטה כבויה'); draw();
          }, function () { store.music.removeFiles([path]).catch(function () {}); fail(e2); });
        }
        fail(e2);
      });
      function fail(e3) {
        prog.hidden = true; showErr((e3 && e3.he) || 'ההוספה נכשלה, נסו שוב');
        file.disabled = name.disabled = ok.disabled = false; check();
      }
    });
    file.focus();
  }
})();
