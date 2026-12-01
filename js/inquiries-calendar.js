/* ==========================================================================
   GAD MIVNIM — inquiries-calendar.js: "יומן ביקורים" (לשונית ב-inquiries.html).
   תצוגות יום / שבוע / חודש (ראשון–שישי; בנייד: יום ורשימה), שעון ישראל, צבע לכל יועץ,
   קביעה ממשבצת ריקה, גרירה (שינוי מועד) ומשיכה (שינוי משך), שעות עבודה, "ביקורים להיום" וקובץ יומן (.ics).
   הנתונים וההרשאות — דרך js/inquiries.js; כל שמירה עוברת בשרת (visit-save), כמו מהמגירה.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- זמן (תאריך 'YYYY-MM-DD', שעה 'HH:MM', תמיד לפי שעון ישראל) ---------- */
  var WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var DURATIONS = [30, 45, 60, 90, 120, 180, 240];
  // מתי נוח ללקוח שהיועץ יגיע — אותם חלקי יום ביומן
  var PARTS = [
    { key: 'morning', label: 'שעות הבוקר', short: 'בוקר', from: '09:00', to: '12:00' },
    { key: 'noon', label: 'צהריים', short: 'צהריים', from: '12:00', to: '15:00' },
    { key: 'afternoon', label: 'אחר הצהריים', short: 'אחר הצהריים', from: '15:00', to: '18:00' }
  ];
  var partByKey = function (key) { return PARTS.filter(function (p) { return p.key === key; })[0] || null; };
  var ltr = function (s) { return '\u2066' + s + '\u2069'; };
  var plain = function (s) { return String(s).replace(/[\u2066\u2069]/g, ''); };
  var preferredText = function (key) { var p = partByKey(key); return p ? p.label + ' ' + ltr(p.from + '–' + p.to) : ''; };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var minutes = function (t) { return Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)); };
  var clock = function (m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
  var formatter = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  var ilParts = function (iso) {
    var p = {};
    formatter.formatToParts(iso ? new Date(iso) : new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { day: p.year + '-' + p.month + '-' + p.day, time: p.hour + ':' + p.minute };
  };
  var addDays = function (day, n) { var d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  var weekdayOf = function (day) { return new Date(day + 'T12:00:00Z').getUTCDay(); };
  var shortDay = function (day) { return day.slice(8) + '/' + day.slice(5, 7); };
  var longDay = function (day) { return 'יום ' + WEEKDAYS[weekdayOf(day)] + ' ' + shortDay(day) + '/' + day.slice(0, 4); };
  var range = function (time, duration) { return time + '–' + clock((minutes(time) + duration) % 1440); };
  var noSaturday = function (day) { return weekdayOf(day) === 6 ? addDays(day, 1) : day; };
  var sundayOf = function (day) { var d = noSaturday(day); return addDays(d, -weekdayOf(d)); };
  var isLive = function (v) { return v.status === 'scheduled' || v.status === 'rescheduled'; };

  window.GMVisitTime = {
    WEEKDAYS: WEEKDAYS, DURATIONS: DURATIONS, PARTS: PARTS, partByKey: partByKey, preferredText: preferredText,
    ilParts: ilParts, addDays: addDays, weekdayOf: weekdayOf, shortDay: shortDay, ltr: ltr, plain: plain, isLive: isLive
  };

  /* ---------- סטטוס ביקור ---------- */
  var STATE = { set: 'נקבע', ok: 'הלקוח אישר', change: 'בקשה לשינוי', cancelled: 'בוטל', done: 'בוצע' };
  var PATHS = {
    set: '<circle cx="8" cy="8" r="6.2"/><path d="M8 4.6V8l2.4 1.6"/>',
    ok: '<circle cx="8" cy="8" r="6.2"/><path d="M5 8.2l2.1 2.1L11.2 6"/>',
    change: '<path d="M13.4 6.6A5.6 5.6 0 0 0 3.2 5.4M2.6 9.4a5.6 5.6 0 0 0 10.2 1.2"/><path d="M3 2.4v3.2h3.2M13 13.6v-3.2H9.8"/>',
    cancelled: '<circle cx="8" cy="8" r="6.2"/><path d="M5.7 5.7l4.6 4.6M10.3 5.7l-4.6 4.6"/>',
    done: '<path d="M1.8 8.6l2.8 2.8 5.6-6.2M8 11.2l.4.2 5.8-6.4"/>'
  };
  var stateOf = function (v) {
    if (v.status === 'cancelled') { return 'cancelled'; }
    if (v.status === 'done') { return 'done'; }
    return v.response === 'confirmed' ? 'ok' : v.response === 'change_requested' ? 'change' : 'set';
  };
  var icon = function (state) {
    return '<svg class="cal-ico is-' + state + '" viewBox="0 0 16 16" role="img" aria-label="' + STATE[state] + '"><title>' + STATE[state] + '</title>' + PATHS[state] + '</svg>';
  };

  var COLORS = ['#38bdf8', '#4ade80', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c', '#2dd4bf', '#f87171', '#a3e635', '#818cf8', '#e879f9', '#fde047'];
  var OPEN = ['new', 'in_progress', 'waiting_customer', 'visit_scheduled'];
  var DEFAULT_HOURS = [0, 1, 2, 3, 4, 5].map(function (d) { return { weekday: d, opens: '08:00', closes: d === 5 ? '13:00' : '19:00' }; });

  window.GMVisitCalendar = function (ctx) {
    var api = ctx.api, content = ctx.content, body = ctx.body, esc = ctx.esc, toast = ctx.toast;
    var $ = function (id) { return document.getElementById(id); };
    var phone = window.matchMedia('(max-width: 899.98px)');
    var hours = DEFAULT_HOURS, mode = '', cursor = '', planFor = '';
    var drag = null, suppressClick = false, saving = false;

    var hoursOf = function (day) {
      var wd = weekdayOf(day), row = hours.filter(function (h) { return h.weekday === wd; })[0];
      return row && row.opens ? { from: minutes(row.opens), to: minutes(row.closes) } : null;
    };
    var visitById = function (id) { return ctx.visits().filter(function (v) { return v.id === id; })[0] || null; };
    var byDay = function () {
      var map = {};
      ctx.visits().forEach(function (v) {
        var at = ilParts(v.startsAt);
        (map[at.day] = map[at.day] || []).push({ v: v, start: minutes(at.time), end: minutes(at.time) + v.duration });
      });
      Object.keys(map).forEach(function (d) { map[d].sort(function (a, b) { return a.start - b.start || a.end - b.end; }); });
      return map;
    };
    var nameOf = function (v) { var q = ctx.byId(v.inquiryId); return q ? ctx.fullName(q) : 'פנייה'; };
    var cityOf = function (v) { var q = ctx.byId(v.inquiryId); return q ? q.city : ''; };

    /* ---------- צבע לכל יועץ: לפי סדר המחירון, ואחריו שמות ישנים ---------- */
    function colorOf(consultant) {
      var names = ctx.consultants().slice(), extra = [];
      ctx.visits().forEach(function (v) { if (names.indexOf(v.consultant) === -1 && extra.indexOf(v.consultant) === -1) { extra.push(v.consultant); } });
      var i = names.concat(extra.sort()).indexOf(consultant);
      return COLORS[(i < 0 ? 0 : i) % COLORS.length];
    }

    /* ---------- מועד פנוי, חפיפה ושעות עבודה ---------- */
    // עם יועץ — בודקים רק את הביקורים שלו; בלי יועץ — את כל היומן
    function busyOn(day, skip, consultant) {
      return ctx.visits().filter(function (v) {
        return isLive(v) && v.id !== skip && (!consultant || v.consultant === consultant) && ilParts(v.startsAt).day === day;
      });
    }
    function overlaps(day, time, duration, consultant, skip) {
      if (!consultant || !day || !time) { return []; }
      var from = minutes(time), to = from + duration;
      return busyOn(day, skip, consultant).filter(function (v) { var s = minutes(ilParts(v.startsAt).time); return from < s + v.duration && to > s; });
    }
    function overlapText(day, time, duration, consultant, skip) {
      var list = overlaps(day, time, duration, consultant, skip);
      return list.length ? 'ליועץ ' + consultant + ' כבר יש ביקור בזמן הזה: ' + list.map(function (v) {
        return ltr(range(ilParts(v.startsAt).time, v.duration)) + ' (' + nameOf(v) + ')';
      }).join(', ') : '';
    }
    var outside = function (day, time, duration) { var h = hoursOf(day); return !h || minutes(time) < h.from || minutes(time) + duration > h.to; };
    // הראשון הפנוי בחלק היום, בתוך שעות העבודה (בקפיצות של 30 דקות)
    function freeSlot(day, part, duration, skip, consultant) {
      var now = ilParts(), h = hoursOf(day);
      if (!h || day < now.day || weekdayOf(day) === 6) { return ''; }
      var start = minutes(part.from), end = minutes(part.to);
      var limit = Math.min(duration > end - start ? h.to : end, h.to);      // ביקור ארוך מחלק היום: רק ההתחלה בתוכו
      var busy = busyOn(day, skip, consultant).map(function (v) { var s = minutes(ilParts(v.startsAt).time); return [s, s + v.duration]; });
      for (var m = Math.ceil(Math.max(start, h.from) / 30) * 30; m < end && m + duration <= limit; m += 30) {
        if (day === now.day && m <= minutes(now.time)) { continue; }
        if (!busy.some(function (b) { return m < b[1] && m + duration > b[0]; })) { return clock(m); }
      }
      return '';
    }
    // המועד הפנוי הראשון מהמחר, בטווח שהלקוח ביקש (עד 60 יום)
    function firstFree(part, duration, skip, consultant) {
      var today = ilParts().day;
      for (var n = 1; n <= 60; n++) {
        var day = addDays(today, n), time = freeSlot(day, part, duration, skip, consultant);
        if (time) { return { day: day, time: time }; }
      }
      return null;
    }
    var WHOLE_DAY = { from: '00:00', to: '23:59' };
    function anySlot(day, duration, skip) { return freeSlot(day, WHOLE_DAY, duration, skip, '') || (hoursOf(day) ? clock(hoursOf(day).from) : '10:00'); }

    // לשני הטפסים (מגירה / חלון הקביעה): אזהרה על חפיפה. מחזיר false אם המשתמש ביטל
    function confirmOverlap(data, skip) {
      var warn = overlapText(data.date, data.time, data.duration, data.consultant, skip);
      return !warn || window.confirm('⚠ ' + plain(warn) + '\n\nלקבוע בכל זאת?');
    }

    /* ---------- עזרה בטופס: חלקי היום (ההעדפה מודגשת) ואזהרות ---------- */
    function assist(form) {
      var box = form.querySelector('[data-assist]'), warn = form.querySelector('[data-warn]');
      if (!box || !warn) { return; }
      var q = ctx.byId(form.getAttribute('data-inq')), current = q && ctx.activeVisit(q.id), skip = current ? current.id : '';
      var day = $('vDate').value, time = $('vTime').value, duration = Number($('vDuration').value), who = $('vConsultant').value;
      var wished = q && partByKey(q.preferredTime);
      var held = document.activeElement && box.contains(document.activeElement) ? document.activeElement.getAttribute('data-part') : null;
      var html = '';
      if (day) {
        html = '<p class="cal-assist-title">' + (wished ? 'הלקוח מעדיף: <strong>' + preferredText(q.preferredTime) + '</strong>' : q ? 'הלקוח לא ציין העדפה' : 'מועדים פנויים ביום שנבחר') + '</p>' +
          '<div class="cal-parts">' + PARTS.map(function (p) {
            var free = freeSlot(day, p, duration, skip, who), on = time && time >= p.from && time < p.to;
            return '<button type="button" class="cal-part-btn' + (wished === p ? ' is-wished' : '') + (on ? ' is-on' : '') + '" data-part="' + p.key + '" data-pick="' + day + ' ' + free + '"' +
              (free ? '' : ' disabled') + ' aria-pressed="' + (on ? 'true' : 'false') + '"><strong>' + (wished === p ? '★ ' : '') + p.short + '</strong><bdi dir="ltr">' + p.from + '–' + p.to + '</bdi>' +
              '<span>' + (free ? 'פנוי ב-<bdi dir="ltr">' + free + '</bdi>' : 'אין מועד פנוי') + '</span></button>';
          }).join('') + '</div>';
        if (wished && !freeSlot(day, wished, duration, skip, who)) {
          var next = firstFree(wished, duration, skip, who);
          if (next) { html += '<button type="button" class="adm-btn adm-btn-sm cal-next-free" data-part="next" data-pick="' + next.day + ' ' + next.time + '">הראשון הפנוי בטווח: ' + longDay(next.day) + ' · <bdi dir="ltr">' + next.time + '</bdi></button>'; }
        }
      }
      box.innerHTML = html;
      if (held) { var again = box.querySelector('[data-part="' + held + '"]'); if (again) { again.focus(); } }
      var notes = [];
      if (day && time) {
        var clash = overlapText(day, time, duration, who, skip);
        if (clash) { notes.push(clash); }
        if (weekdayOf(day) !== 6 && outside(day, time, duration)) { notes.push('המועד מחוץ לשעות העבודה'); }
      }
      warn.textContent = notes.length ? '⚠ ' + notes.join(' · ') : '';
      warn.hidden = !notes.length;
    }
    var formOf = function (el) { return el.closest('#iqNewVisit, #iqdVisitForm'); };
    body.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pick]');
      if (!b || !formOf(b)) { return; }
      var pick = b.getAttribute('data-pick').split(' '), form = formOf(b);
      $('vDate').value = pick[0]; $('vTime').value = pick[1];
      form.gmTouched = true;
      var note = form.querySelector('[data-moved]'); if (note) { note.hidden = true; }
      assist(form);
    });
    ['input', 'change'].forEach(function (type) {
      body.addEventListener(type, function (e) {
        var form = /^v(Date|Time|Duration|Consultant)$/.test(e.target.id) && formOf(e.target);
        if (!form) { return; }
        if (e.target.id === 'vDate' || e.target.id === 'vTime') { form.gmTouched = true; var note = form.querySelector('[data-moved]'); if (note) { note.hidden = true; } }
        assist(form);
      });
    });

    /* ---------- חלון קביעה (ממשבצת ריקה / מהכפתור / מתוך "בחירה ביומן") ---------- */
    function consultantOptions(chosen, extra) {
      var names = ctx.consultants().slice();
      [extra, chosen].forEach(function (n) { if (n && names.indexOf(n) === -1) { names.push(n); } });
      return '<option value="">בחרו יועץ</option>' + names.map(function (n) {
        return '<option value="' + esc(n) + '"' + (chosen === n ? ' selected' : '') + '>' + esc(n) + '</option>';
      }).join('');
    }
    var found = function (q) { return '<bdi dir="ltr">#' + q.number + '</bdi> · ' + esc(ctx.fullName(q)) + ' · ' + esc(q.city); };
    function matches(text) {
      var words = text.trim().toLowerCase().replace(/#/g, '').split(/\s+/).filter(Boolean);
      return ctx.inquiries().filter(function (q) {
        if (OPEN.indexOf(q.status) === -1) { return false; }
        var hay = (ctx.fullName(q) + ' ' + q.number + ' ' + q.phone + ' ' + q.city).toLowerCase();
        return words.every(function (w) { return hay.indexOf(w.replace(/^(\d{3})-/, '$1')) !== -1; });
      });
    }
    function results() {
      var all = matches($('nvSearch').value), shown = all.slice(0, 8);
      $('nvResults').innerHTML = shown.length ? shown.map(function (q) {
        var v = ctx.activeVisit(q.id);
        return '<li><button type="button" data-nv="' + esc(q.id) + '"><span>' + found(q) + '</span>' + (v ? '<small>כבר נקבע ביקור</small>' : '') + '</button></li>';
      }).join('') + (all.length > shown.length ? '<li class="adm-muted">ועוד ' + (all.length - shown.length) + ' — כתבו שם או מספר</li>' : '')
        : '<li class="adm-muted">לא נמצאה פנייה פתוחה</li>';
    }
    // בחירת פנייה בחלון. auto = להציע את הראשון הפנוי בטווח שהלקוח ביקש
    function choose(form, id, auto) {
      var q = id && ctx.byId(id);
      form.setAttribute('data-inq', q ? q.id : '');
      $('nvPick').hidden = !!q;
      $('nvChosen').hidden = !q;
      if (!q) { assist(form); $('nvSearch').focus(); return; }
      var v = ctx.activeVisit(q.id), future = v && new Date(v.startsAt).getTime() > Date.now();
      $('nvChosenText').innerHTML = found(q);
      $('nvExisting').hidden = !future;
      if (future) {
        var at = ilParts(v.startsAt);
        $('nvExisting').textContent = 'לפנייה הזו כבר נקבע ביקור: ' + longDay(at.day) + ' ' + ltr(range(at.time, v.duration)) + '. השמירה תעביר אותו למועד שכאן.';
        $('vDuration').value = String(v.duration);
        if ($('vDuration').value !== String(v.duration)) { $('vDuration').insertAdjacentHTML('beforeend', '<option value="' + v.duration + '" selected>' + v.duration + ' דקות</option>'); }
      }
      form.querySelector('button[type="submit"]').textContent = future ? 'שמירת המועד החדש' : 'קביעת ביקור';
      var service = ctx.serviceName(q.serviceType), who = future ? v.consultant : (ctx.consultants().indexOf(service) !== -1 ? service : '');
      if (who) { $('vConsultant').innerHTML = consultantOptions(who); }
      var part = partByKey(q.preferredTime), moved = form.querySelector('[data-moved]');
      moved.hidden = true;
      if (auto && part) {
        var duration = Number($('vDuration').value), skip = v ? v.id : '', day = $('vDate').value, time = $('vTime').value, to = null;
        var inside = time >= part.from && time < part.to && !outside(day, time, duration) && !overlaps(day, time, duration, $('vConsultant').value, skip).length;
        if (!form.gmDay && !form.gmTouched) { to = firstFree(part, duration, skip, $('vConsultant').value); }
        else if (!inside) { var same = freeSlot(day, part, duration, skip, $('vConsultant').value); to = same ? { day: day, time: same } : null; }
        if (to && (to.day !== day || to.time !== time)) {
          $('vDate').value = to.day; $('vTime').value = to.time;
          if (form.gmExplicit) {
            moved.hidden = false;
            moved.innerHTML = 'נבחר הראשון הפנוי בטווח שהלקוח ביקש. <button type="button" class="adm-link cal-undo" data-pick="' + day + ' ' + time + '">חזרה ל-<bdi dir="ltr">' + time + '</bdi></button>';
          }
        }
      }
      assist(form);
    }
    function openNew(opts) {
      if (!ctx.canManage()) { return; }
      opts = opts || {};
      var today = ilParts().day;
      var day = opts.day || noSaturday(addDays(today, 1)), time = opts.time || anySlot(day, 60, '');
      ctx.openDialog('קביעת ביקור',
        '<form class="adm-visit-form cal-new" id="iqNewVisit" data-inq="" novalidate>' +
          '<div class="adm-field cal-wide" id="nvPick"><label for="nvSearch">פנייה פתוחה</label>' +
            '<input type="search" id="nvSearch" autocomplete="off" placeholder="חיפוש לפי שם או מספר פנייה"><ul class="cal-results" id="nvResults"></ul></div>' +
          '<div class="cal-wide cal-chosen" id="nvChosen" hidden><p><strong id="nvChosenText"></strong></p>' +
            '<button type="button" class="adm-btn adm-btn-sm adm-btn-ghost" id="nvChange">החלפה</button></div>' +
          '<p class="cal-wide cal-warn" id="nvExisting" hidden></p>' +
          '<div class="adm-field"><label for="vDate">תאריך</label><input type="date" id="vDate" min="' + today + '" value="' + day + '" required></div>' +
          '<div class="adm-field"><label for="vTime">שעה</label><input type="time" id="vTime" step="900" value="' + time + '" required></div>' +
          '<div class="adm-field"><label for="vDuration">משך</label><select id="vDuration">' + DURATIONS.map(function (m) {
            return '<option value="' + m + '"' + (m === 60 ? ' selected' : '') + '>' + m + ' דקות</option>';
          }).join('') + '</select></div>' +
          '<div class="adm-field"><label for="vConsultant">יועץ</label><select id="vConsultant" required>' + consultantOptions('') + '</select></div>' +
          '<p class="cal-wide adm-note" data-moved hidden></p>' +
          '<div class="cal-wide cal-assist" data-assist></div>' +
          '<p class="cal-wide cal-warn" data-warn role="status" hidden></p>' +
          '<p class="adm-error" id="vErr" role="alert" hidden></p>' +
          '<div class="adm-form-actions"><button type="submit" class="adm-btn adm-btn-primary">קביעת ביקור</button>' +
            '<button type="button" class="adm-btn adm-btn-ghost" data-close>ביטול</button></div>' +
          '<p class="adm-note">אחרי השמירה הפנייה עוברת לסטטוס "ביקור נקבע" והלקוח מעודכן בדרכים שבחר.</p>' +
        '</form>');
      var form = $('iqNewVisit');
      form.gmDay = !!opts.day;                              // נבחר יום
      form.gmExplicit = !!opts.time;                        // נלחצה משבצת מסוימת
      results();
      if (opts.inquiryId) { choose(form, opts.inquiryId, !opts.time); } else { assist(form); $('nvSearch').focus(); }
    }
    body.addEventListener('input', function (e) { if (e.target.id === 'nvSearch') { results(); } });
    body.addEventListener('keydown', function (e) {
      if (e.target.id !== 'nvSearch' || e.key !== 'Enter') { return; }
      e.preventDefault();
      var first = $('nvResults').querySelector('[data-nv]');
      if (first) { first.click(); }
    });
    body.addEventListener('click', function (e) {
      var pick = e.target.closest('[data-nv]');
      if (pick) { var form = $('iqNewVisit'); choose(form, pick.getAttribute('data-nv'), true); $('vConsultant').value ? form.querySelector('button[type="submit"]').focus() : $('vConsultant').focus(); return; }
      if (e.target.closest('#nvChange')) { choose($('iqNewVisit'), '', false); }
    });
    body.addEventListener('submit', function (e) {
      var form = e.target;
      if (form.id !== 'iqNewVisit') { return; }
      e.preventDefault();
      var id = form.getAttribute('data-inq'), err = $('vErr'), send = form.querySelector('button[type="submit"]');
      var fail = function (message, field) { err.textContent = message; err.hidden = false; if (field && $(field)) { $(field).focus(); } };
      var data = { inquiryId: id, date: $('vDate').value, time: $('vTime').value, duration: Number($('vDuration').value), consultant: $('vConsultant').value };
      err.hidden = true;
      if (!id) { fail('בחרו פנייה', 'nvSearch'); return; }
      if (!data.date) { fail('בחרו תאריך', 'vDate'); return; }
      if (weekdayOf(data.date) === 6) { fail('לא קובעים ביקורים בשבת', 'vDate'); return; }
      if (!data.time) { fail('בחרו שעה', 'vTime'); return; }
      if (!data.consultant) { fail('בחרו יועץ', 'vConsultant'); return; }
      var current = ctx.activeVisit(id);
      if (!confirmOverlap(data, current ? current.id : '')) { return; }
      var label = send.textContent;
      send.disabled = true;
      send.textContent = 'שומר ושולח…';
      api.visitSave(data).then(function (res) { planFor = ''; return ctx.saved(id, res); }, function (problem) {
        if (!document.contains(form)) { toast(ctx.errorText(problem)); return; }
        send.disabled = false;
        send.textContent = label;
        var field = /^bad_field:(date|duration|consultant)$/.exec(problem && problem.message || '');
        fail(ctx.errorText(problem), field ? { date: 'vDate', duration: 'vDuration', consultant: 'vConsultant' }[field[1]] : '');
      });
    });

    /* ---------- שעות עבודה (הרשאת manage) ---------- */
    function openHours() {
      ctx.openDialog('שעות עבודה',
        '<form class="cal-hours" id="iqHours" novalidate><p class="adm-muted">מחוץ לשעות האלה היומן מוצג באפור. יום לא מסומן = יום חופש.</p>' +
        [0, 1, 2, 3, 4, 5].map(function (d) {
          var row = hours.filter(function (h) { return h.weekday === d; })[0] || { opens: '' };
          var def = DEFAULT_HOURS[d];
          return '<fieldset data-wd="' + d + '"><legend class="cal-sr">יום ' + WEEKDAYS[d] + '</legend>' +
            '<label class="adm-check"><input type="checkbox" data-h="on"' + (row.opens ? ' checked' : '') + '> ' + WEEKDAYS[d] + '</label>' +
            '<label>משעה<input type="time" class="adm-input" data-h="opens" step="900" value="' + (row.opens || def.opens) + '"></label>' +
            '<label>עד שעה<input type="time" class="adm-input" data-h="closes" step="900" value="' + (row.closes || def.closes) + '"></label></fieldset>';
        }).join('') +
        '<p class="adm-error" id="hErr" role="alert" hidden></p><div class="adm-form-actions"><button type="submit" class="adm-btn adm-btn-primary">שמירת שעות העבודה</button>' +
        '<button type="button" class="adm-btn adm-btn-ghost" data-close>ביטול</button></div></form>');
    }
    body.addEventListener('submit', function (e) {
      var form = e.target;
      if (form.id !== 'iqHours') { return; }
      e.preventDefault();
      var err = $('hErr'), send = form.querySelector('button[type="submit"]'), bad = '';
      var rows = Array.prototype.map.call(form.querySelectorAll('fieldset'), function (f) {
        var d = Number(f.getAttribute('data-wd')), on = f.querySelector('[data-h="on"]').checked;
        var opens = f.querySelector('[data-h="opens"]').value, closes = f.querySelector('[data-h="closes"]').value;
        if (on && (!opens || !closes || opens >= closes) && !bad) { bad = 'יום ' + WEEKDAYS[d] + ': שעת הסיום צריכה להיות אחרי שעת ההתחלה'; }
        return { weekday: d, opens: on ? opens : '', closes: on ? closes : '' };
      });
      err.hidden = !bad; err.textContent = bad;
      if (bad) { return; }
      send.disabled = true;
      api.saveCalendarHours(rows).then(function () { hours = rows; ctx.closeDialog(); toast('שעות העבודה נשמרו'); render(); }, function (problem) {
        send.disabled = false;
        err.textContent = problem && problem.message === 'not_allowed' ? 'אין לכם הרשאה לפעולה הזו' : 'השמירה נכשלה, נסו שוב';
        err.hidden = false;
      });
    });

    /* ---------- קובץ יומן של השבוע המוצג (Google / Outlook / טלפון) ---------- */
    function fold(line) {
      var out = [''], size = 0;
      Array.from(line).forEach(function (ch) {
        var n = new TextEncoder().encode(ch).length;
        if (size + n > 73) { out.push(' '); size = 1; }
        out[out.length - 1] += ch; size += n;
      });
      return out.join('\r\n');
    }
    function icsText(list) {
      var clean = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'); };
      var stamp = function (d) { return new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'); };
      var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GAD MIVNIM//Visits//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
      list.forEach(function (v) {
        var q = ctx.byId(v.inquiryId);
        lines.push('BEGIN:VEVENT', 'UID:visit-' + v.id + '@gad-mivnim.vercel.app', 'SEQUENCE:' + (v.sequence || 0), 'DTSTAMP:' + stamp(Date.now()),
          'DTSTART:' + stamp(v.startsAt), 'DTEND:' + stamp(new Date(v.startsAt).getTime() + v.duration * 60000),
          'SUMMARY:' + clean('ביקור: ' + nameOf(v) + ' – ' + v.consultant), 'LOCATION:' + clean(v.address),
          'DESCRIPTION:' + clean((q ? 'פנייה #' + q.number + '\nטלפון: ' + q.phone + '\n' : '') + 'יועץ: ' + v.consultant + '\nסטטוס: ' + STATE[stateOf(v)]),
          'STATUS:CONFIRMED', 'END:VEVENT');
      });
      lines.push('END:VCALENDAR');
      return lines.map(fold).join('\r\n') + '\r\n';
    }
    function download() {
      var from = sundayOf(cursor || ilParts().day), to = addDays(from, 5);
      var list = ctx.visits().filter(function (v) { var d = ilParts(v.startsAt).day; return v.status !== 'cancelled' && d >= from && d <= to; });
      if (!list.length) { toast('אין ביקורים בשבוע ' + shortDay(from) + '–' + shortDay(to)); return; }
      var url = URL.createObjectURL(new Blob([icsText(list)], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
      a.href = url; a.download = 'gad-visits-' + from + '.ics';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast('הורדו ' + list.length + ' ביקורים לקובץ יומן');
    }

    /* ---------- תצוגה ---------- */
    var view = function () { return phone.matches ? (mode === 'list' ? 'list' : 'day') : (mode === 'day' || mode === 'month' ? mode : 'week'); };
    function monthDays(key) {
      var days = [], day = sundayOf(key + '-01');
      while (day.slice(0, 7) <= key) {
        for (var n = 0; n < 6; n++) { days.push(addDays(day, n)); }
        day = addDays(day, 7);
      }
      return days;
    }
    function shownDays() {
      var at = noSaturday(cursor || ilParts().day), how = view();
      if (how === 'day') { return [at]; }
      if (how === 'month') { return monthDays(at.slice(0, 7)); }
      return [0, 1, 2, 3, 4, 5].map(function (n) { return addDays(sundayOf(at), n); });
    }
    function heading(days) {
      var how = view();
      if (how === 'day') { return longDay(days[0]); }
      if (how === 'month') { return new Intl.DateTimeFormat('he-IL', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(noSaturday(cursor || ilParts().day) + 'T12:00:00Z')); }
      return ltr(shortDay(days[0]) + ' – ' + shortDay(days[5]) + '/' + days[5].slice(0, 4));
    }
    function move(step) {
      var at = noSaturday(cursor || ilParts().day), how = view();
      if (how === 'day') { at = addDays(at, step); if (weekdayOf(at) === 6) { at = addDays(at, step); } }
      else if (how === 'month') {
        var d = new Date(at.slice(0, 7) + '-01T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + step);
        at = noSaturday(d.toISOString().slice(0, 10));
      } else { at = addDays(sundayOf(at), step * 7); }
      cursor = at; render();
    }

    var describe = function (v) {
      var at = ilParts(v.startsAt);
      return plain(range(at.time, v.duration)) + ' · ' + nameOf(v) + ' · ' + cityOf(v) + ' · ' + v.consultant + ' · ' + STATE[stateOf(v)];
    };
    var draggable = function (v) { return ctx.canManage() && isLive(v) && new Date(v.startsAt).getTime() > Date.now(); };
    // ביקור כשורה גדולה (רשימה בנייד / ביקורים להיום)
    function card(v, attr) {
      var at = ilParts(v.startsAt), s = stateOf(v);
      return '<button type="button" class="cal-card is-' + s + '" style="--c:' + colorOf(v.consultant) + '" ' + attr + ' data-id="' + esc(v.inquiryId) + '" data-key="c' + esc(v.id) + '">' +
        '<strong><bdi dir="ltr">' + range(at.time, v.duration) + '</bdi> · ' + esc(nameOf(v)) + '</strong>' +
        '<span>' + esc(cityOf(v)) + ' · ' + esc(v.consultant) + '</span><span class="cal-state">' + icon(s) + STATE[s] + '</span></button>';
    }
    // חפיפות באותו יום: זה ליד זה
    function lanes(items) {
      var group = [], ends = [], until = 0;
      var flush = function () { group.forEach(function (x) { x.lanes = ends.length; }); group = []; ends = []; };
      items.forEach(function (x) {
        if (x.start >= until) { flush(); }
        var i = 0; while (i < ends.length && ends[i] > x.start) { i++; }
        ends[i] = x.end; x.lane = i; group.push(x); until = Math.max(until, x.end);
      });
      flush();
      return items;
    }
    function timeGrid(days, map, plan, suggested) {
      var now = ilParts(), px = (phone.matches ? 88 : 64) / 60, lo = 8 * 60, hi = 19 * 60;
      days.forEach(function (d) {
        var h = hoursOf(d);
        if (h) { lo = Math.min(lo, h.from); hi = Math.max(hi, h.to); }
        (map[d] || []).forEach(function (x) { lo = Math.min(lo, x.start); hi = Math.max(hi, Math.min(1440, x.end)); });
      });
      lo = Math.floor(lo / 60) * 60; hi = Math.ceil(hi / 60) * 60;
      var band = function (cls, from, to) { return to > from ? '<div class="' + cls + '" style="top:' + (from - lo) * px + 'px;height:' + (to - from) * px + 'px" aria-hidden="true"></div>' : ''; };
      var times = '';
      for (var m = lo; m <= hi; m += 60) { times += '<span style="top:' + (m - lo) * px + 'px">' + clock(m) + '</span>'; }
      var wished = plan && partByKey(plan.preferredTime);
      var head = '', cols = '';
      days.forEach(function (day) {
        var h = hoursOf(day), items = lanes((map[day] || []).slice());
        head += '<button type="button" class="cal-dayhead' + (day === now.day ? ' is-today' : '') + '" data-cal="goday" data-day="' + day + '" data-key="h' + day + '">' +
          WEEKDAYS[weekdayOf(day)] + ' <bdi dir="ltr">' + shortDay(day) + '</bdi></button>';
        var inner = h ? band('cal-off', lo, h.from) + band('cal-off', h.to, hi) : band('cal-off', lo, hi);
        if (wished && h && day >= now.day) { inner += band('cal-wish', Math.max(lo, minutes(wished.from)), Math.min(hi, minutes(wished.to))); }
        if (day === now.day && minutes(now.time) >= lo && minutes(now.time) <= hi) { inner += '<div class="cal-now" style="top:' + (minutes(now.time) - lo) * px + 'px" aria-hidden="true"></div>'; }
        items.forEach(function (x) {
          var v = x.v, s = stateOf(v), can = draggable(v);
          inner += '<div class="cal-block is-' + s + (can ? ' can-drag' : '') + (x.end - x.start < 50 ? ' is-short' : '') + '" data-visit="' + esc(v.id) + '" style="--c:' + colorOf(v.consultant) +
            ';top:' + (x.start - lo) * px + 'px;height:' + Math.max(24, (Math.min(hi, x.end) - x.start) * px - 2) + 'px;inset-inline-start:calc((100% - var(--gutter)) * ' + (x.lane / x.lanes) + ');width:calc((100% - var(--gutter)) * ' + (1 / x.lanes) + ' - 2px)">' +
            '<button type="button" class="cal-block-main" data-cal="open" data-id="' + esc(v.inquiryId) + '" data-key="v' + esc(v.id) + '" title="' + esc(describe(v)) + '" aria-label="' + esc(describe(v)) + '">' +
              '<span class="cal-line">' + icon(s) + '<bdi dir="ltr">' + clock(x.start) + '</bdi> <strong>' + esc(nameOf(v)) + '</strong></span>' +
              '<span class="cal-line">' + esc(cityOf(v)) + '</span><span class="cal-line">' + esc(v.consultant) + '</span></button>' +
            (can ? '<span class="cal-resize" aria-hidden="true" title="משיכה לשינוי משך הביקור"></span>' : '') + '</div>';
        });
        if (suggested && suggested.day === day) {
          inner += '<button type="button" class="cal-suggest" style="top:' + (minutes(suggested.time) - lo) * px + 'px;height:' + Math.max(36, suggested.duration * px - 2) + 'px" data-cal="suggest" data-key="suggest">' +
            'הראשון הפנוי <bdi dir="ltr">' + range(suggested.time, suggested.duration) + '</bdi></button>';
        }
        cols += '<div class="cal-col cal-drop' + (day === now.day ? ' is-today' : '') + (ctx.canManage() ? ' can-add' : '') + '" data-day="' + day + '" data-lo="' + lo + '" data-hi="' + hi + '" style="height:' + (hi - lo) * px + 'px">' + inner + '</div>';
      });
      return '<div class="cal-grid" style="--cols:' + days.length + ';--hour:' + 60 * px + 'px"><div class="cal-corner"></div>' + head +
        '<div class="cal-times" style="height:' + (hi - lo) * px + 'px" dir="ltr">' + times + '</div>' + cols + '</div>';
    }
    function monthGrid(days, map, plan, suggested) {
      var today = ilParts().day, key = noSaturday(cursor || today).slice(0, 7);
      return '<div class="cal-month">' + [0, 1, 2, 3, 4, 5].map(function (d) { return '<div class="cal-monthhead">' + WEEKDAYS[d] + '</div>'; }).join('') +
        days.map(function (day) {
          var items = map[day] || [], shown = items.length > 4 ? items.slice(0, 3) : items;
          return '<div class="cal-cell cal-drop' + (day.slice(0, 7) !== key ? ' is-other' : '') + (day === today ? ' is-today' : '') + (hoursOf(day) ? '' : ' is-closed') + (ctx.canManage() ? ' can-add' : '') + '" data-day="' + day + '">' +
            '<button type="button" class="cal-daynum" data-cal="goday" data-day="' + day + '" data-key="h' + day + '" aria-label="' + longDay(day) + ', ' + items.length + ' ביקורים">' + Number(day.slice(8)) + '</button>' +
            shown.map(function (x) {
              var v = x.v, s = stateOf(v);
              return '<div class="cal-chip is-' + s + (draggable(v) ? ' can-drag' : '') + '" data-visit="' + esc(v.id) + '" style="--c:' + colorOf(v.consultant) + '">' +
                '<button type="button" class="cal-block-main" data-cal="open" data-id="' + esc(v.inquiryId) + '" data-key="v' + esc(v.id) + '" title="' + esc(describe(v)) + '" aria-label="' + esc(describe(v)) + '">' +
                icon(s) + '<bdi dir="ltr">' + clock(x.start) + '</bdi> ' + esc(nameOf(v)) + '</button></div>';
            }).join('') +
            (items.length > shown.length ? '<button type="button" class="cal-more" data-cal="goday" data-day="' + day + '">עוד ' + (items.length - shown.length) + '</button>' : '') +
            (suggested && suggested.day === day ? '<button type="button" class="cal-suggest" data-cal="suggest" data-key="suggest">פנוי <bdi dir="ltr">' + suggested.time + '</bdi></button>' : '') +
            '</div>';
        }).join('') + '</div>';
    }
    function listView(days, map) {
      var today = ilParts().day;
      return '<div class="cal-list">' + days.map(function (day) {
        var items = map[day] || [];
        return '<section class="cal-listday' + (day === today ? ' is-today' : '') + '"><h3>' + longDay(day) + (day === today ? ' · היום' : '') + '</h3>' +
          (items.length ? items.map(function (x) { return card(x.v, 'data-cal="open"'); }).join('') : '<p class="adm-muted">אין ביקורים</p>') +
          (ctx.canManage() && day >= today ? '<button type="button" class="cal-add" data-cal="new" data-day="' + day + '" data-key="n' + day + '">+ קביעת ביקור ביום הזה</button>' : '') + '</section>';
      }).join('') + '</div>';
    }
    function dayStrip(day, map) {
      var from = sundayOf(day);
      return '<div class="cal-strip">' + [0, 1, 2, 3, 4, 5].map(function (n) {
        var d = addDays(from, n), count = (map[d] || []).filter(function (x) { return x.v.status !== 'cancelled'; }).length;
        return '<button type="button" data-cal="pickday" data-day="' + d + '" data-key="s' + d + '"' + (d === day ? ' class="is-on" aria-current="date"' : '') + '><span>' + WEEKDAYS[weekdayOf(d)] + '</span><bdi dir="ltr">' + shortDay(d) + '</bdi>' +
          '<small>' + (count || '—') + '</small></button>';
      }).join('') + '</div>';
    }
    function legend(days, map) {
      var names = [];
      days.forEach(function (d) { (map[d] || []).forEach(function (x) { if (names.indexOf(x.v.consultant) === -1) { names.push(x.v.consultant); } }); });
      return '<div class="cal-legend"><ul aria-label="צבע לפי יועץ">' + (names.length ? names.sort().map(function (n) {
        return '<li><i style="--c:' + colorOf(n) + '"></i>' + esc(n) + '</li>';
      }).join('') : '<li class="adm-muted">אין ביקורים בטווח המוצג</li>') + '</ul><ul aria-label="סימוני סטטוס">' + ['set', 'ok', 'change', 'cancelled'].map(function (s) {
        return '<li>' + icon(s) + STATE[s] + '</li>';
      }).join('') + '<li><i class="cal-offkey"></i>מחוץ לשעות העבודה</li></ul></div>';
    }
    function planInfo() {
      var q = planFor && ctx.byId(planFor);
      if (!q) { return { q: null, slot: null }; }
      var current = ctx.activeVisit(q.id), duration = current ? current.duration : 60, part = partByKey(q.preferredTime);
      var service = ctx.serviceName(q.serviceType), who = current ? current.consultant : (ctx.consultants().indexOf(service) !== -1 ? service : '');
      var slot = part ? firstFree(part, duration, current ? current.id : '', who) : null;
      if (slot) { slot.duration = duration; }
      return { q: q, part: part, slot: slot };
    }

    function render() {
      if (!ctx.isShown()) { return; }
      if (drag && drag.on) { return; }                       // באמצע גרירה לא מציירים מחדש
      var how = view(), days = shownDays(), map = byDay(), plan = planInfo(), manage = ctx.canManage();
      var held = document.activeElement && content.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      var modes = phone.matches ? [['day', 'יום'], ['list', 'רשימה']] : [['day', 'יום'], ['week', 'שבוע'], ['month', 'חודש']];
      var button = function (act, label, cls, aria) {
        return '<button type="button" class="adm-btn adm-btn-sm ' + (cls || '') + '" data-cal="' + act + '" data-key="' + act + '"' + (aria ? ' aria-label="' + aria + '" title="' + aria + '"' : '') + '>' + label + '</button>';
      };
      content.innerHTML = '<div class="adm-cal">' +
        (plan.q ? '<div class="adm-cal-plan" role="status"><p><strong>קביעת ביקור: ' + esc(ctx.fullName(plan.q)) + ' <bdi dir="ltr">#' + plan.q.number + '</bdi></strong> · ' +
          (plan.part ? 'הלקוח מעדיף: ' + preferredText(plan.q.preferredTime) + (plan.slot ? '' : ' · אין מועד פנוי בטווח הזה ב-60 הימים הקרובים') : 'הלקוח לא ציין העדפה — לחצו על משבצת ריקה') + '</p><span class="cal-planacts">' +
          (plan.slot ? button('suggest', 'הראשון הפנוי: ' + WEEKDAYS[weekdayOf(plan.slot.day)] + ' <bdi dir="ltr">' + shortDay(plan.slot.day) + ' · ' + plan.slot.time + '</bdi>', 'cal-wishbtn') : button('new', 'בחירת מועד', 'adm-btn-primary')) +
          button('plan-stop', 'ביטול', 'adm-btn-ghost') + '</span></div>' : '') +
        '<div class="adm-toolbar cal-bar">' +
          '<div class="cal-nav">' + button('prev', '‹', 'cal-arrow', 'הקודם') + button('today', 'היום', 'adm-btn-ghost') + button('next', '›', 'cal-arrow', 'הבא') + '</div>' +
          '<h2 class="cal-title" role="status">' + heading(days) + '</h2>' +
          '<input type="date" class="adm-input cal-date" id="calDate" data-key="date" aria-label="בחירת תאריך" value="' + noSaturday(cursor || ilParts().day) + '">' +
          '<div class="cal-modes" role="group" aria-label="תצוגה">' + modes.map(function (m) {
            return '<button type="button" data-cal="mode" data-mode="' + m[0] + '" data-key="m' + m[0] + '" aria-pressed="' + (how === m[0]) + '">' + m[1] + '</button>';
          }).join('') + '</div>' +
          '<div class="cal-tools">' + (manage ? button('new', '+ קביעת ביקור', 'adm-btn-primary') : '') + button('ics', 'הורדה ליומן', '', 'הורדת הביקורים של השבוע המוצג לקובץ יומן') +
            (manage ? button('hours', 'שעות עבודה', 'adm-btn-ghost') : '') + '</div>' +
        '</div>' +
        (ctx.failed() ? '<p class="adm-error">טעינת הביקורים נכשלה. רעננו את הדף.</p>' : '') +
        legend(days, map) +
        (phone.matches && how === 'day' ? dayStrip(days[0], map) : '') +
        (how === 'month' ? monthGrid(days, map, plan.q, plan.slot) : how === 'list' ? listView(days, map) : timeGrid(days, map, plan.q, plan.slot)) +
        (manage && how !== 'list' ? '<p class="adm-note">' + (phone.matches ? 'נגיעה במשבצת ריקה קובעת ביקור. לחיצה ארוכה על ביקור מאפשרת לגרור אותו.' :
          'לחיצה על משבצת ריקה קובעת ביקור. גרירה של ביקור משנה את המועד' + (how === 'month' ? '.' : ', ומשיכה מהקצה התחתון משנה את המשך.')) + '</p>' : '') +
        '</div>';
      if (held) { var again = content.querySelector('[data-key="' + held + '"]'); if (again) { again.focus({ preventScroll: true }); } }
    }

    // משבצת שנלחצה: חצאי שעות
    function slotAt(col, y) {
      var rect = col.getBoundingClientRect(), lo = Number(col.getAttribute('data-lo')), hi = Number(col.getAttribute('data-hi'));
      var m = lo + Math.floor((y - rect.top) / rect.height * (hi - lo) / 30) * 30;
      return Math.max(lo, Math.min(hi - 30, m));
    }
    function addAt(day, time) {
      var now = ilParts();
      if (day < now.day || (day === now.day && time && time <= now.time)) { toast('המועד הזה כבר עבר'); return; }
      openNew({ day: day, time: time, inquiryId: planFor });
    }
    content.addEventListener('click', function (e) {
      if (!ctx.isShown()) { return; }
      if (suppressClick) { suppressClick = false; e.preventDefault(); return; }
      var b = e.target.closest('[data-cal]');
      if (!b) {
        var col = ctx.canManage() && e.target.closest('.cal-drop');
        if (!col || e.target.closest('.cal-block, .cal-chip')) { return; }
        if (col.classList.contains('cal-col')) { addAt(col.getAttribute('data-day'), clock(slotAt(col, e.clientY))); }
        else { addAt(col.getAttribute('data-day'), ''); }
        return;
      }
      var act = b.getAttribute('data-cal'), day = b.getAttribute('data-day');
      if (act === 'open') { ctx.open(b.getAttribute('data-id')); }
      if (act === 'prev' || act === 'next') { move(act === 'next' ? 1 : -1); }
      if (act === 'today') { cursor = ''; render(); }
      if (act === 'mode') { mode = b.getAttribute('data-mode'); render(); }
      if (act === 'goday') { cursor = day; mode = 'day'; render(); }
      if (act === 'pickday') { cursor = day; render(); }
      if (act === 'new') { if (day) { addAt(day, ''); } else { openNew({ inquiryId: planFor }); } }
      if (act === 'suggest') { var s = planInfo().slot; if (s) { openNew({ day: s.day, time: s.time, inquiryId: planFor }); } }
      if (act === 'plan-stop') { planFor = ''; render(); }
      if (act === 'ics') { download(); }
      if (act === 'hours') { openHours(); }
    });
    content.addEventListener('change', function (e) {
      if (e.target.id !== 'calDate' || !e.target.value) { return; }
      if (weekdayOf(e.target.value) === 6) { toast('אין ביקורים בשבת — מוצג יום ראשון'); }
      cursor = noSaturday(e.target.value);
      render();
    });

    /* ---------- גרירה (שינוי מועד) ומשיכה (שינוי משך). בנגיעה: לחיצה ארוכה ---------- */
    function proposal(x, y) {
      var cols = content.querySelectorAll('.cal-drop'), target = null;
      Array.prototype.forEach.call(cols, function (c) {
        var r = c.getBoundingClientRect();
        if (x >= r.left && x < r.right && (c.classList.contains('cal-col') || (y >= r.top && y < r.bottom))) { target = c; }
      });
      if (drag.resize) { target = drag.column; }
      if (!target) { return null; }
      var day = target.getAttribute('data-day'), v = drag.visit, start = minutes(ilParts(v.startsAt).time), duration = v.duration;
      if (target.classList.contains('cal-col')) {
        var r = target.getBoundingClientRect(), lo = Number(target.getAttribute('data-lo')), hi = Number(target.getAttribute('data-hi'));
        var at = lo + (y - (drag.resize ? 0 : drag.grab) - r.top) / r.height * (hi - lo);
        if (drag.resize) { duration = Math.max(15, Math.min(480, hi - start, Math.round((at - start) / 15) * 15)); }
        else { start = Math.max(lo, Math.min(hi - Math.min(duration, hi - lo), Math.round(at / 15) * 15)); }
      }
      return { column: target, day: day, time: clock(start), duration: duration };
    }
    function paint(p) {
      var ghost = drag.ghost;
      Array.prototype.forEach.call(content.querySelectorAll('.cal-drop.is-over'), function (c) { c.classList.remove('is-over'); });
      drag.to = p;
      if (!p) { ghost.remove(); return; }
      p.column.classList.add('is-over');
      var clash = overlaps(p.day, p.time, p.duration, drag.visit.consultant, drag.visit.id).length > 0;
      ghost.classList.toggle('is-clash', clash);
      ghost.innerHTML = '<bdi dir="ltr">' + range(p.time, p.duration) + '</bdi>' + (clash ? ' ⚠ היועץ תפוס' : '');
      if (p.column.classList.contains('cal-col')) {
        var r = p.column.getBoundingClientRect(), lo = Number(p.column.getAttribute('data-lo')), px = r.height / (Number(p.column.getAttribute('data-hi')) - lo);
        ghost.style.top = (minutes(p.time) - lo) * px + 'px';
        ghost.style.height = Math.max(24, p.duration * px) + 'px';
      }
      if (ghost.parentNode !== p.column) { p.column.appendChild(ghost); }
    }
    function begin() {
      drag.on = true;
      drag.block.classList.add('is-dragging');
      drag.ghost = document.createElement('div');
      drag.ghost.className = 'cal-ghost';
      drag.ghost.style.setProperty('--c', colorOf(drag.visit.consultant));
      document.documentElement.classList.add('cal-grabbing');
      if (drag.touch && navigator.vibrate) { navigator.vibrate(20); }
      paint(proposal(drag.x, drag.y));
    }
    function end(commit) {
      if (!drag) { return; }
      var d = drag;
      clearTimeout(d.timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKey, true);
      drag = null;
      if (!d.on) { return; }
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 0);
      d.ghost.remove();
      d.block.classList.remove('is-dragging');
      document.documentElement.classList.remove('cal-grabbing');
      Array.prototype.forEach.call(content.querySelectorAll('.cal-drop.is-over'), function (c) { c.classList.remove('is-over'); });
      if (commit && d.moved && d.to) { reschedule(d.visit, d.to, d.resize); } else { render(); }
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.pointer) { return; }
      drag.x = e.clientX; drag.y = e.clientY;
      var distance = Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0);
      if (distance > 5) { drag.moved = true; }                // לחיצה בלי תזוזה לא משנה כלום
      if (!drag.on) {
        if (distance <= (drag.touch ? 12 : 5)) { return; }
        if (drag.touch) { end(false); return; }              // תזוזה לפני הלחיצה הארוכה = גלילה
        begin();
        return;
      }
      if (e.clientY < 60) { window.scrollBy(0, -14); } else if (e.clientY > window.innerHeight - 60) { window.scrollBy(0, 14); }
      paint(proposal(e.clientX, e.clientY));
    }
    function onUp(e) { if (drag && e.pointerId === drag.pointer) { end(true); } }
    function onCancel(e) { if (drag && e.pointerId === drag.pointer) { end(false); } }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); end(false); } }
    content.addEventListener('pointerdown', function (e) {
      if (!ctx.isShown() || drag || saving || e.button !== 0) { return; }
      var block = e.target.closest('.can-drag[data-visit]');
      if (!block) { return; }
      var v = visitById(block.getAttribute('data-visit'));
      if (!v || !draggable(v)) { return; }
      var resize = !!e.target.closest('.cal-resize'), rect = block.getBoundingClientRect();
      drag = { visit: v, block: block, column: block.closest('.cal-drop'), resize: resize, grab: e.clientY - rect.top, pointer: e.pointerId, touch: e.pointerType === 'touch', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('keydown', onKey, true);
      if (resize) { e.preventDefault(); begin(); }
      else if (drag.touch) { drag.timer = setTimeout(begin, 400); }
      else { e.preventDefault(); }                            // בלי סימון טקסט בזמן גרירה
    });
    // בזמן גרירה בנגיעה הדף לא נגלל
    document.addEventListener('touchmove', function (e) { if (drag && drag.on) { e.preventDefault(); } }, { passive: false });
    content.addEventListener('contextmenu', function (e) { if (drag && drag.touch) { e.preventDefault(); } });
    // משבצת שהעכבר מעליה
    content.addEventListener('pointermove', function (e) {
      var old = content.querySelector('.cal-hover');
      var col = !drag && e.pointerType === 'mouse' && e.target.classList && e.target.classList.contains('cal-col') && e.target.classList.contains('can-add') ? e.target : null;
      if (!col) { if (old) { old.remove(); } return; }
      var m = slotAt(col, e.clientY), lo = Number(col.getAttribute('data-lo')), px = col.getBoundingClientRect().height / (Number(col.getAttribute('data-hi')) - lo);
      var hover = old || document.createElement('div');
      hover.className = 'cal-hover';
      hover.style.top = (m - lo) * px + 'px';
      hover.style.height = 30 * px + 'px';
      hover.textContent = '+ ' + clock(m);
      if (hover.parentNode !== col) { col.appendChild(hover); }
    });
    content.addEventListener('pointerleave', function () { var old = content.querySelector('.cal-hover'); if (old) { old.remove(); } });

    function reschedule(v, to, resized) {
      var from = ilParts(v.startsAt), now = ilParts(), q = ctx.byId(v.inquiryId);
      if (to.day === from.day && to.time === from.time && to.duration === v.duration) { render(); return; }
      if (to.day < now.day || (to.day === now.day && to.time <= now.time)) { toast('אי אפשר להעביר ביקור למועד שכבר עבר'); render(); return; }
      var clash = overlapText(to.day, to.time, to.duration, v.consultant, v.id);
      var message = (resized ? 'לשנות את משך הביקור של ' + nameOf(v) + ' מ-' + v.duration + ' ל-' + to.duration + ' דקות?' : 'להעביר את הביקור של ' + nameOf(v) + '?') +
        '\n\nהיה: ' + longDay(from.day) + ', ' + ltr(range(from.time, v.duration)) + '\nיהיה: ' + longDay(to.day) + ', ' + ltr(range(to.time, to.duration)) +
        (clash ? '\n\n⚠ ' + clash : '') + (outside(to.day, to.time, to.duration) ? '\n\n⚠ המועד החדש מחוץ לשעות העבודה' : '') +
        '\n\nהלקוח יעודכן: ' + (q ? ctx.channelsText(q) : '');
      if (!window.confirm(plain(message))) { render(); return; }
      saving = true;
      var block = content.querySelector('[data-visit="' + v.id + '"]'); if (block) { block.classList.add('is-saving'); }
      toast('שומר ושולח…');
      api.visitSave({ inquiryId: v.inquiryId, date: to.day, time: to.time, duration: to.duration, consultant: v.consultant, visitId: v.id, sequence: v.sequence })
        .then(function (res) { return ctx.saved(v.inquiryId, res); }, function (problem) { toast(ctx.errorText(problem)); return ctx.reload(); })
        .then(function () { saving = false; }, function () { saving = false; });
    }

    var onResize = function () { end(false); render(); };
    if (phone.addEventListener) { phone.addEventListener('change', onResize); } else { phone.addListener(onResize); }

    return {
      render: render,
      setHours: function (rows) { if (rows && rows.length) { hours = rows; } },
      // "בחירה ביומן" מהמגירה: קופצים לשבוע של המועד הפנוי הראשון
      plan: function (id) {
        planFor = id;
        var info = planInfo();
        cursor = info.slot ? info.slot.day : noSaturday(addDays(ilParts().day, 1));
        if (mode === 'month') { mode = 'week'; }
        if (phone.matches) { mode = 'day'; }
      },
      clearPlan: function () { planFor = ''; },
      planned: function (id) { if (planFor === id) { planFor = ''; } },
      reset: function () { end(false); planFor = ''; cursor = ''; mode = ''; hours = DEFAULT_HOURS; },
      todayStrip: function () {
        var today = ilParts().day;
        var list = ctx.visits().filter(function (v) { return v.status !== 'cancelled' && ilParts(v.startsAt).day === today; })
          .sort(function (a, b) { return new Date(a.startsAt) - new Date(b.startsAt); });
        return '<section class="adm-card cal-todaystrip"><h2 class="adm-h2">ביקורים להיום' + (list.length ? ' <span class="adm-chip adm-chip-count">' + list.length + '</span>' : '') + '</h2>' +
          (ctx.failed() ? '<p class="adm-error">טעינת הביקורים נכשלה. רעננו את הדף.</p>'
            : list.length ? '<div class="cal-todaylist">' + list.map(function (v) { return card(v, 'data-iq="cal-open"'); }).join('') + '</div>' : '<p class="adm-muted">אין ביקורים היום</p>') + '</section>';
      },
      firstFree: firstFree, assist: assist, confirmOverlap: confirmOverlap, icsText: icsText
    };
  };
})();
