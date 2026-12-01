/* ==========================================================================
   GAD MIVNIM — inquiries.js: "מערכת ניהול פניות" (inquiries.html; הכניסה והמעטפת ב-js/inquiries-page.js)
   כרטיס סיכום, רשימה + סינון + ייצוא CSV, מגירת פנייה (פעולות, סטטוס, שיוך, עדיפות, יומן),
   ובדיקת פניות חדשות כל 60 שניות (הודעה בדף וצליל שאפשר להדליק; כבוי כברירת מחדל). אין דוא"ל.
   הנתונים דרך dataStore.inquiries; מה מותר לכל משתמש נקבע במסד (RLS) — לא כאן.
   ========================================================================== */
(function () {
  'use strict';

  var STATUS = { new: 'חדשה', in_progress: 'בטיפול', waiting_customer: 'ממתין ללקוח', visit_scheduled: 'ביקור נקבע', closed: 'נסגרה', spam: 'ספאם' };
  var OPEN = ['new', 'in_progress', 'waiting_customer', 'visit_scheduled'];
  var RESPONSE = { confirmed: 'הלקוח אישר', change_requested: 'בקשה לשינוי' };
  var CHANNEL = { email: 'מייל', whatsapp: 'וואטסאפ' };
  var NOTICE = { scheduled: 'ביקור נקבע', rescheduled: 'שינוי מועד', cancelled: 'ביטול', reminder: 'תזכורת' };
  var SENT = { sent: 'נשלח', demo: 'הדגמה', failed: 'נכשל' };
  var WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var DURATIONS = [30, 45, 60, 90, 120, 180, 240];
  // מתי נוח ללקוח שהיועץ יגיע — אותם חלקי יום ביומן
  var PARTS = [
    { key: 'morning', label: 'שעות הבוקר', from: '09:00', to: '12:00' },
    { key: 'noon', label: 'צהריים', from: '12:00', to: '15:00' },
    { key: 'afternoon', label: 'אחר הצהריים', from: '15:00', to: '18:00' }
  ];
  var partByKey = function (key) { return PARTS.filter(function (p) { return p.key === key; })[0] || null; };
  var partRange = function (p) { return '\u2066' + p.from + '–' + p.to + '\u2069'; };
  var preferredText = function (key) { var p = partByKey(key); return p ? p.label + ' ' + partRange(p) : ''; };
  // ביקור לפני 09:00 מוצג בבוקר, ואחרי 18:00 אחר הצהריים (השעה עצמה כתובה עליו)
  var partOf = function (time) { return time < '12:00' ? 'morning' : time < '15:00' ? 'noon' : 'afternoon'; };
  var minutes = function (t) { return Number(t.slice(0, 2)) * 60 + Number(t.slice(3)); };
  var clock = function (m) { return (m < 600 ? '0' : '') + Math.floor(m / 60) + ':' + (m % 60 < 10 ? '0' : '') + (m % 60); };
  var ilParts = function (iso) {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(iso)).forEach(function (x) { p[x.type] = x.value; });
    return { day: p.year + '-' + p.month + '-' + p.day, time: p.hour + ':' + p.minute };
  };
  var addDays = function (day, n) { var d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  var weekdayOf = function (day) { return new Date(day + 'T12:00:00Z').getUTCDay(); };
  var shortDay = function (day) { return day.slice(8) + '/' + day.slice(5, 7); };
  var visitWhen = function (v) {
    var a = ilParts(v.startsAt), end = ilParts(new Date(new Date(v.startsAt).getTime() + v.duration * 60000).toISOString());
    return 'יום ' + WEEKDAYS[weekdayOf(a.day)] + ', ' + shortDay(a.day) + '/' + a.day.slice(0, 4) + ' · ' + '\u2066' + a.time + '–' + end.time + '\u2069';
  };
  var isLive = function (v) { return v.status === 'scheduled' || v.status === 'rescheduled'; };
  var signature = function (all) { return (all || []).map(function (v) { return v.id + v.updatedAt + v.status + v.response; }).join('|'); };
  var CLIENT = { private: 'לקוח פרטי', business: 'לקוח עסקי', 'house-committee': 'וועד בית' };
  var PAYMENT = { card: 'כרטיס אשראי', 'bank-transfer': 'העברה בנקאית' };
  var PRIORITY = { normal: 'רגילה', high: 'גבוהה' };
  var KIND = { note: 'הערה', call: 'שיחה', email: 'מייל', status: 'עדכון' };
  var PAGE = 25, POLL_MS = 60 * 1000, SOUND_KEY = 'gm:inq-sound';
  // בעל המערכת — ברירת המחדל לשיוך (טריגר במסד) — מוצג בשם החברה
  var OWNER_NAME = 'GAD MIVNIM', OWNER_MAIL = 'gadmivnim.website@gmail.com', UNASSIGNED = 'לא משויך';

  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var dayOf = function (iso) { var d = new Date(iso); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var dateOf = function (iso) { var d = new Date(iso); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); };
  var timeOf = function (iso) { var d = new Date(iso); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var stamp = function (iso) { return iso ? dateOf(iso) + ' ' + timeOf(iso) : '—'; };
  var phoneText = function (p) { return /^05\d{8}$/.test(p || '') ? p.slice(0, 3) + '-' + p.slice(3) : (p || ''); };
  var waLink = function (p) { return 'https://wa.me/972' + String(p || '').replace(/\D/g, '').replace(/^0/, ''); };
  var fullName = function (q) { return (q.firstName + ' ' + q.lastName).trim(); };

  window.GMAdminInquiries = function (ctx) {
    var store = ctx.store, api = store.inquiries, esc = ctx.esc, toast = ctx.toast, content = ctx.content;
    var $ = function (id) { return document.getElementById(id); };
    var list = null, staff = [], me = null, lastNumber = null, timer = 0, openId = '', page = 1;
    var emptyFilter = function () { return { q: '', status: '', client: '', service: '', from: '', to: '', assigned: '', mine: false }; };
    var filter = emptyFilter();
    var visits = [], visitsFailed = false, view = 'list', weekStart = '', editVisit = '';
    var planFor = '', slot = null;       // קביעה מתוך היומן: לאיזו פנייה, ומה נבחר
    var catalog = [], catalogAt = 0;                    // היועצים מהמחירון (לסינון); מתרענן אחת ל-5 דקות

    var byId = function (id) { return (list || []).filter(function (q) { return q.id === id; })[0] || null; };
    var isOwnerRow = function (s) { return String(s.name).toLowerCase() === OWNER_MAIL || s.name === OWNER_NAME || !!(ctx.isOwner() && me && s.id === me.id); };
    var staffName = function (id) {
      if (!id) { return ''; }
      var s = staff.filter(function (x) { return x.id === id; })[0];
      return s ? (isOwnerRow(s) ? OWNER_NAME : s.name) : 'משתמש';
    };
    // לרשימות הבחירה: בעל המערכת ראשון
    var staffList = function () { return staff.slice().sort(function (a, b) { return (isOwnerRow(b) ? 1 : 0) - (isOwnerRow(a) ? 1 : 0); }); };
    var statusChip = function (s) { return '<span class="adm-chip adm-chip-inq-' + esc(s) + '">' + esc(STATUS[s] || s) + '</span>'; };
    var prioChip = function (p) { return p === 'high' ? '<span class="adm-chip adm-chip-inq-high">גבוהה</span>' : '<span class="adm-muted">רגילה</span>'; };

    /* ---------- טעינה ---------- */
    // לא מעכב את הרשימה: כשהמחירון מגיע, הסינון והשמות מתעדכנים
    function loadCatalog() {
      if (!api.consultants || Date.now() - catalogAt < 5 * 60 * 1000) { return; }
      catalogAt = Date.now();
      api.consultants().then(function (all) {
        catalog = all;
        if ($('iqService') && list) { fillServices(); results(); }
      }, function () { catalogAt = 0; });              // ניסיון נוסף בטעינה הבאה; בינתיים לפי הפניות עצמן
    }
    // פנייה שנשמרה עם מזהה (כשהמחירון לא היה זמין בשליחה) מוצגת בשם היועץ
    function serviceName(value) {
      var found = catalog.filter(function (c) { return c.id === value; })[0];
      return found ? found.label : value || '';
    }
    function load() {
      if (!api) { return Promise.resolve(); }
      loadCatalog();
      return Promise.all([api.list(), api.staff().catch(function () { return staff; }), api.visits().catch(function () { return null; })]).then(function (r) {
        list = r[0]; staff = r[1] || [];
        visitsFailed = r[2] === null; visits = r[2] || visits;
        var top = list.length ? list[0].number : 0;
        if (lastNumber === null || top > lastNumber) { lastNumber = top; }
        badge();
      }, function () { badge(); });                     // כשל כאן לא עוצר את שאר מערכת הניהול
    }
    function badge() {
      var b = $('admInqBadge');
      if (!b) { return; }
      var n = (list || []).filter(function (q) { return q.status === 'new'; }).length;
      b.hidden = !n;
      b.textContent = n;
    }

    var activeVisit = function (inquiryId) { return visits.filter(function (v) { return v.inquiryId === inquiryId && isLive(v); })[0] || null; };
    var visitsOf = function (inquiryId) { return visits.filter(function (v) { return v.inquiryId === inquiryId; }); };
    var responseChip = function (v) { return v && RESPONSE[v.response] ? ' <span class="adm-chip adm-chip-visit-' + v.response + '">' + RESPONSE[v.response] + '</span>' : ''; };
    var preferredChip = function (q) { return partByKey(q.preferredTime) ? ' <span class="adm-chip adm-chip-pref" title="הלקוח מעדיף">' + preferredText(q.preferredTime) + '</span>' : ''; };

    /* ---------- מועד פנוי: בתוך טווח השעות, בלי חפיפה לביקור אחר ביומן (בקפיצות של 30 דקות) ---------- */
    function freeSlot(day, part, duration, skip) {
      var now = ilParts(new Date().toISOString());
      if (day < now.day || weekdayOf(day) === 6) { return ''; }
      var busy = visits.filter(function (v) { return isLive(v) && v.id !== skip && ilParts(v.startsAt).day === day; })
        .map(function (v) { var start = minutes(ilParts(v.startsAt).time); return [start, start + v.duration]; });
      for (var m = minutes(part.from); m + duration <= minutes(part.to); m += 30) {
        if (day === now.day && m <= minutes(now.time)) { continue; }
        if (!busy.some(function (b) { return m < b[1] && m + duration > b[0]; })) { return clock(m); }
      }
      return '';
    }
    // המועד הפנוי הראשון מהמחר, בטווח שהלקוח ביקש (עד 60 יום)
    function firstFree(part, duration, skip) {
      var today = ilParts(new Date().toISOString()).day;
      for (var n = 1; n <= 60; n++) {
        var day = addDays(today, n), time = freeSlot(day, part, duration, skip);
        if (time) { return { day: day, time: time }; }
      }
      return null;
    }
    var channelsText = function (q) { return [q.notifyEmail ? 'מייל' : '', q.notifyWhatsapp ? 'וואטסאפ' : '', q.notifySms ? 'SMS' : ''].filter(Boolean).join(' + ') || '—'; };

    /* ---------- סינון ---------- */
    function filtered() {
      var words = filter.q.trim().toLowerCase().replace(/^#/, '').split(/\s+/).filter(Boolean);
      return (list || []).filter(function (q) {
        if (filter.status === 'open') { if (OPEN.indexOf(q.status) === -1) { return false; } }
        else if (filter.status === 'nospam') { if (q.status === 'spam') { return false; } }
        else if (filter.status && q.status !== filter.status) { return false; }
        if (filter.client && q.clientType !== filter.client) { return false; }
        if (filter.service && (filter.service === '-' ? q.serviceType : serviceName(q.serviceType) !== filter.service)) { return false; }
        var day = dayOf(q.createdAt);
        if (filter.from && day < filter.from) { return false; }
        if (filter.to && day > filter.to) { return false; }
        if (filter.assigned && (filter.assigned === 'none' ? q.assignedTo : q.assignedTo !== filter.assigned)) { return false; }
        if (filter.mine && (!me || q.assignedTo !== me.id)) { return false; }
        if (!words.length) { return true; }
        var hay = (fullName(q) + ' ' + q.city + ' ' + q.number + ' ' + q.phone + ' ' + phoneText(q.phone)).toLowerCase();
        return words.every(function (w) {
          if (hay.indexOf(w) !== -1) { return true; }
          var digits = w.replace(/[^\d]/g, '').replace(/^972/, '0');            // 050-123 / +972501…
          return /^[+\d\-().]+$/.test(w) && digits.length > 2 && q.phone.indexOf(digits) !== -1;
        });
      });
    }

    /* ---------- רשימה ---------- */
    var options = function (map, selected, all) {
      return '<option value="">' + all + '</option>' + Object.keys(map).map(function (k) {
        return '<option value="' + esc(k) + '"' + (selected === k ? ' selected' : '') + '>' + esc(map[k]) + '</option>';
      }).join('');
    };
    // כל היועצים מהמחירון; אחריהם שמות שמופיעים בפניות ישנות וכבר לא ברשימה
    function serviceOptions() {
      var seen = {};
      catalog.forEach(function (c) { seen[c.label] = c.label; });
      (list || []).forEach(function (q) { var n = serviceName(q.serviceType); if (n) { seen[n] = n; } });
      if (filter.service && filter.service !== '-') { seen[filter.service] = filter.service; }
      seen['-'] = 'לא נבחר';
      return options(seen, filter.service, 'כל סוגי היועץ');
    }
    // "לא משויך" מופיע בסינון רק אם יש פנייה שמישהו ביטל לה את השיוך
    function assignedOptions() {
      var seen = {};
      staffList().forEach(function (s) { seen[s.id] = staffName(s.id); });
      (list || []).forEach(function (q) { if (q.assignedTo && !seen[q.assignedTo]) { seen[q.assignedTo] = staffName(q.assignedTo); } });
      if (filter.assigned === 'none' || (list || []).some(function (q) { return !q.assignedTo; })) { seen.none = UNASSIGNED; }
      return options(seen, filter.assigned, 'משויך אל: הכל');
    }
    // ממלא רק כשמשהו השתנה, כדי לא לסגור רשימה פתוחה
    function fill(id, html, value) {
      var el = $(id);
      if (el.gmHtml !== html) { el.innerHTML = html; el.gmHtml = html; el.value = value; }
    }
    function fillServices() { fill('iqService', serviceOptions(), filter.service); }

    function render() {
      if (list === null) {
        content.innerHTML = '<div class="adm-card adm-empty">טעינת הפניות נכשלה. <button type="button" class="adm-btn adm-btn-sm" data-iq="retry">ניסיון נוסף</button></div>';
        return;
      }
      if (view === 'calendar') { renderCalendar(); return; }
      if (!content.querySelector('.adm-inq')) {
        var statuses = { open: 'פתוחות (לא נסגרו)', nospam: 'הכול חוץ מספאם' };
        Object.keys(STATUS).forEach(function (k) { statuses[k] = STATUS[k]; });
        content.innerHTML =
          '<div class="adm-inq">' +
            '<div id="iqDash"></div>' +
            '<div class="adm-toolbar adm-inq-bar">' +
              '<input type="search" id="iqQ" class="adm-input" data-f="q" placeholder="חיפוש: שם, טלפון, מספר או עיר" aria-label="חיפוש לפי שם, טלפון, מספר או עיר" value="' + esc(filter.q) + '">' +
              '<select class="adm-input" data-f="status" aria-label="סינון לפי סטטוס">' + options(statuses, filter.status, 'כל הסטטוסים') + '</select>' +
              '<select class="adm-input" data-f="client" aria-label="סינון לפי סוג לקוח">' + options(CLIENT, filter.client, 'כל סוגי הלקוח') + '</select>' +
              '<select class="adm-input" data-f="service" id="iqService" aria-label="סינון לפי סוג יועץ"></select>' +
              '<select class="adm-input" data-f="assigned" id="iqAssigned" aria-label="סינון לפי משויך אל"></select>' +
              '<label class="adm-inq-date">מתאריך<input type="date" class="adm-input" data-f="from" value="' + esc(filter.from) + '"></label>' +
              '<label class="adm-inq-date">עד תאריך<input type="date" class="adm-input" data-f="to" value="' + esc(filter.to) + '"></label>' +
              '<label class="adm-check"><input type="checkbox" data-f="mine"' + (filter.mine ? ' checked' : '') + '> משויכות אליי</label>' +
            '</div>' +
            '<div class="adm-toolbar adm-inq-tools">' +
              '<p class="adm-count" id="iqCount" role="status"></p>' +
              '<label class="adm-check adm-inq-sound"><input type="checkbox" id="iqSound"' + (soundOn() ? ' checked' : '') + '> צליל לפנייה חדשה</label>' +
              '<button type="button" class="adm-btn adm-btn-ghost adm-btn-sm" data-iq="clear">ניקוי סינון</button>' +
              '<button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-iq="csv">ייצוא ל-CSV</button>' +
            '</div>' +
            '<div id="iqResults"></div>' +
          '</div>';
      }
      fillServices();
      results();
    }

    function results() {
      var box = $('iqResults');
      if (!box) { return; }
      var dash = $('iqDash'), had = document.activeElement && dash.contains(document.activeElement) ? document.activeElement.getAttribute('data-status') : null;
      dash.innerHTML = dashboardCard();
      if (had !== null) { var tile = dash.querySelector('[data-status="' + had + '"]'); if (tile) { tile.focus(); } }
      fill('iqAssigned', assignedOptions(), filter.assigned);
      var rows = filtered(), pages = Math.max(1, Math.ceil(rows.length / PAGE));
      page = Math.min(Math.max(1, page), pages);
      var shown = rows.slice((page - 1) * PAGE, page * PAGE);
      $('iqCount').textContent = rows.length === list.length ? 'סה״כ ' + list.length + ' פניות' : 'מוצגות ' + rows.length + ' מתוך ' + list.length;
      var held = document.activeElement && box.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      box.innerHTML = (shown.length ? '<div class="adm-table-wrap"><table class="adm-table adm-inq-table"><thead><tr>' +
        '<th>מספר</th><th>תאריך ושעה</th><th>שם</th><th>טלפון</th><th>עיר</th><th>סוג לקוח</th><th>סוג יועץ</th><th>סטטוס</th><th>משויך אל</th><th>עדיפות</th>' +
        '</tr></thead><tbody>' + shown.map(function (q) {
          return '<tr data-inq="' + esc(q.id) + '"' + (q.status === 'new' ? ' class="is-new"' : '') + '>' +
            '<td data-label="מספר"><button type="button" class="adm-inq-open" data-key="o' + q.number + '" aria-label="פתיחת פנייה ' + q.number + '"><bdi dir="ltr">#' + q.number + '</bdi></button></td>' +
            '<td data-label="תאריך ושעה"><span>' + dateOf(q.createdAt) + ' <small class="adm-muted">' + timeOf(q.createdAt) + '</small></span></td>' +
            '<td data-label="שם"><span class="adm-inq-name"><strong>' + esc(fullName(q)) + '</strong>' + preferredChip(q) + '</span></td>' +
            '<td data-label="טלפון"><a class="adm-link adm-inq-tel" data-iqlink="call" data-key="t' + q.number + '" href="tel:' + esc(q.phone) + '"><bdi dir="ltr">' + esc(phoneText(q.phone)) + '</bdi></a></td>' +
            '<td data-label="עיר"><span>' + esc(q.city) + '</span></td>' +
            '<td data-label="סוג לקוח"><span>' + esc(CLIENT[q.clientType] || q.clientType) + '</span></td>' +
            '<td data-label="סוג יועץ"><span>' + esc(serviceName(q.serviceType) || '—') + '</span></td>' +
            '<td data-label="סטטוס">' + statusChip(q.status) + responseChip(activeVisit(q.id)) + '</td>' +
            '<td data-label="משויך אל"><span>' + esc(staffName(q.assignedTo) || UNASSIGNED) + '</span></td>' +
            '<td data-label="עדיפות">' + prioChip(q.priority) + '</td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<p class="adm-empty adm-card">' + (list.length ? 'לא נמצאו פניות בסינון הזה' : 'עדיין אין פניות') + '</p>') +
        (pages > 1 ? '<nav class="adm-inq-pages" aria-label="עמודים">' +
          '<button type="button" class="adm-btn adm-btn-sm" data-iq="prev" data-key="prev"' + (page === 1 ? ' disabled' : '') + '>הקודם</button>' +
          '<span>עמוד ' + page + ' מתוך ' + pages + '</span>' +
          '<button type="button" class="adm-btn adm-btn-sm" data-iq="next" data-key="next"' + (page === pages ? ' disabled' : '') + '>הבא</button></nav>' : '');
      if (held) { var again = box.querySelector('[data-key="' + held + '"]'); if (again) { again.focus(); } }
    }

    /* ---------- יומן ביקורים: שבוע, ראשון–שישי ---------- */
    function renderCalendar() {
      var now = ilParts(new Date().toISOString()), today = now.day;
      var plan = planFor && byId(planFor);
      var current = plan && activeVisit(plan.id), skip = current ? current.id : '', length = current ? current.duration : 60;
      var wished = plan && partByKey(plan.preferredTime), suggested = wished ? firstFree(wished, length, skip) : null;
      if (!weekStart) {                                  // בקביעה: השבוע של המועד הפנוי הראשון
        var from = suggested ? suggested.day : plan ? addDays(today, 1) : today;
        weekStart = weekdayOf(from) === 6 ? addDays(from, 1) : addDays(from, -weekdayOf(from));
      }
      var held = document.activeElement && content.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null;
      var days = [0, 1, 2, 3, 4, 5].map(function (n) { return addDays(weekStart, n); });
      var entry = function (v) {
        var q = byId(v.inquiryId);
        return '<li><button type="button" class="adm-cal-visit' + (v.status === 'cancelled' ? ' is-cancelled' : '') + '" data-iq="cal-open" data-id="' + esc(v.inquiryId) + '" data-key="v' + esc(v.id) + '">' +
          '<strong><bdi dir="ltr">' + ilParts(v.startsAt).time + '</bdi> · ' + esc(q ? fullName(q) : 'פנייה') + '</strong>' +
          '<span>' + esc(v.consultant) + (q ? ' · ' + esc(q.city) : '') + '</span>' +
          (v.status === 'cancelled' ? '<span class="adm-chip adm-chip-inq-spam">בוטל</span>' : responseChip(v)) + '</button></li>';
      };
      var columns = days.map(function (day) {
        var mine = visits.filter(function (v) { return ilParts(v.startsAt).day === day; });
        return '<section class="adm-cal-day' + (day === today ? ' is-today' : '') + '" data-day="' + day + '">' +
          '<h3>' + WEEKDAYS[weekdayOf(day)] + ' <bdi dir="ltr">' + shortDay(day) + '</bdi></h3>' +
          PARTS.map(function (p) {
            var here = mine.filter(function (v) { return partOf(ilParts(v.startsAt).time) === p.key; });
            var coming = plan && (day > today || (day === today && p.to > now.time));
            var free = coming ? freeSlot(day, p, length, skip) : '';
            var isWished = coming && plan.preferredTime === p.key;
            var first = isWished && suggested && suggested.day === day;
            return '<div class="adm-cal-part' + (isWished ? ' is-wished' : '') + '" data-part="' + p.key + '"><h4>' + p.label + ' <bdi dir="ltr">' + p.from + '–' + p.to + '</bdi></h4>' +
              (here.length ? '<ul>' + here.map(entry).join('') + '</ul>' : '<p class="adm-muted">—</p>') +
              (!coming ? '' : free
                ? '<button type="button" class="adm-cal-pick' + (first ? ' is-first' : '') + '" data-iq="cal-pick" data-day="' + day + '" data-part="' + p.key + '" data-key="p' + day + p.key + '" aria-label="קביעה ביום ' + WEEKDAYS[weekdayOf(day)] + ' ' + shortDay(day) + ' בשעה ' + free + (isWished ? ' (בטווח שהלקוח ביקש)' : '') + '">' +
                  (first ? 'הראשון הפנוי · ' : 'קביעה ב-') + '<bdi dir="ltr">' + free + '</bdi></button>'
                : '<p class="adm-cal-full">אין מועד פנוי</p>') +
              '</div>';
          }).join('') + '</section>';
      }).join('');
      content.innerHTML = '<div class="adm-cal">' +
        (plan ? '<div class="adm-cal-plan" role="status"><p><strong>קביעת ביקור: ' + esc(fullName(plan)) + ' <bdi dir="ltr">#' + plan.number + '</bdi></strong> · ' +
          (wished ? 'הלקוח מעדיף: ' + preferredText(plan.preferredTime) + (suggested ? '' : ' · אין מועד פנוי בטווח הזה ב-60 הימים הקרובים') : 'הלקוח לא ציין העדפה') + '</p>' +
          '<button type="button" class="adm-btn adm-btn-sm adm-btn-ghost" data-iq="cal-plan-stop" data-key="stop">ביטול</button></div>' : '') +
        '<div class="adm-toolbar adm-cal-bar">' +
          '<button type="button" class="adm-btn adm-btn-sm" data-iq="cal-prev" data-key="prev">שבוע קודם</button>' +
          '<button type="button" class="adm-btn adm-btn-sm adm-btn-ghost" data-iq="cal-today" data-key="today">השבוע</button>' +
          '<button type="button" class="adm-btn adm-btn-sm" data-iq="cal-next" data-key="next">שבוע הבא</button>' +
          '<h2 class="adm-cal-range" role="status"><bdi dir="ltr">' + shortDay(days[0]) + ' – ' + shortDay(days[5]) + '/' + days[5].slice(0, 4) + '</bdi></h2>' +
        '</div>' +
        (visitsFailed ? '<p class="adm-error">טעינת הביקורים נכשלה. רעננו את הדף.</p>' : '') +
        '<div class="adm-cal-week">' + columns + '</div></div>';
      if (held) { var again = content.querySelector('[data-key="' + held + '"]'); if (again) { again.focus(); } }
    }

    function onFilter(e) {
      var el = e.target.closest('[data-f]');
      if (!el || !content.contains(el)) { return; }
      var k = el.getAttribute('data-f'), v = el.type === 'checkbox' ? el.checked : el.value;
      if (filter[k] === v) { return; }
      filter[k] = v; page = 1; results();
    }
    content.addEventListener('input', onFilter);
    content.addEventListener('change', function (e) {
      if (e.target.id === 'iqSound') { setSound(e.target.checked); return; }
      onFilter(e);
    });
    content.addEventListener('click', function (e) {
      var link = e.target.closest('[data-iqlink]');
      if (link) { var row = link.closest('[data-inq]'); if (row) { logContact(row.getAttribute('data-inq'), link.getAttribute('data-iqlink')); } return; }
      var b = e.target.closest('[data-iq]');
      if (b) {
        var act = b.getAttribute('data-iq');
        if (act === 'retry') { content.innerHTML = '<p class="adm-empty adm-card">טוען…</p>'; load().then(render); }
        if (act === 'clear') { filter = emptyFilter(); page = 1; content.innerHTML = ''; render(); }
        if (act === 'csv') { exportCsv(); }
        if (act === 'prev' || act === 'next') { page += act === 'next' ? 1 : -1; results(); }
        if (act === 'cal-prev' || act === 'cal-next') { weekStart = addDays(weekStart, act === 'cal-next' ? 7 : -7); renderCalendar(); }
        if (act === 'cal-today') { weekStart = ''; renderCalendar(); }
        if (act === 'cal-open') { open(b.getAttribute('data-id')); }
        if (act === 'cal-plan-stop') { planFor = ''; slot = null; renderCalendar(); }
        if (act === 'cal-pick' && planFor) {
          var part = partByKey(b.getAttribute('data-part')), existing = activeVisit(planFor), day = b.getAttribute('data-day');
          var time = freeSlot(day, part, existing ? existing.duration : 60, existing ? existing.id : '');
          if (!time) { renderCalendar(); return; }
          slot = { id: planFor, day: day, time: time };
          openId = editVisit = planFor;                // כדי שהמגירה תיפתח ישר על הטופס
          open(planFor);
          var date = $('vDate'); if (date) { date.focus(); }
        }
        if (act === 'goto') { filter = emptyFilter(); filter.status = b.getAttribute('data-status') || ''; if (b.getAttribute('data-today')) { filter.from = filter.to = dayOf(new Date().toISOString()); } page = 1; content.innerHTML = ''; render(); }
        return;
      }
      var tr = e.target.closest('tr[data-inq]');
      if (tr && !String(window.getSelection && window.getSelection())) { open(tr.getAttribute('data-inq')); }
    });

    /* ---------- ייצוא CSV (Excel: UTF-8 עם BOM, כותרות בעברית) ---------- */
    function cell(v) {
      var s = String(v == null ? '' : v);
      if (/^[=+\-@\t\r]/.test(s)) { s = "'" + s; }                 // שלא ייפתח כנוסחה בגיליון
      return '"' + s.replace(/"/g, '""') + '"';
    }
    function csvText(rows) {
      var head = ['מספר', 'תאריך', 'שעה', 'שם', 'שם משפחה', 'טלפון', 'דוא"ל', 'עיר', 'כתובת', 'בניין', 'קומה', 'דירה', 'סוג לקוח', 'סוג יועץ', 'אמצעי תשלום',
        'איש קשר', 'תפקיד', 'מהות הפנייה', 'סטטוס', 'משויך אל', 'עדיפות', 'נסגרה', 'עדכונים ללקוח', 'מועד ביקור', 'תשובת הלקוח'];
      return '﻿' + [head].concat(rows.map(function (q) {
        return [q.number, dateOf(q.createdAt), timeOf(q.createdAt), q.firstName, q.lastName, phoneText(q.phone), q.email, q.city, q.street, q.building, q.floor, q.apartment,
          CLIENT[q.clientType] || q.clientType, serviceName(q.serviceType), PAYMENT[q.paymentMethod] || '', q.contactPerson, q.contactRole, q.message,
          STATUS[q.status] || q.status, staffName(q.assignedTo) || UNASSIGNED, PRIORITY[q.priority] || q.priority, q.closedAt ? stamp(q.closedAt) : '',
          channelsText(q), activeVisit(q.id) ? visitWhen(activeVisit(q.id)).replace(/[\u2066\u2069]/g, '') : '', activeVisit(q.id) ? RESPONSE[activeVisit(q.id).response] || '' : ''];
      })).map(function (r) { return r.map(cell).join(','); }).join('\r\n') + '\r\n';
    }
    function exportCsv() {
      var rows = filtered();
      if (!rows.length) { toast('אין פניות לייצוא בסינון הזה'); return; }
      var blob = new Blob([csvText(rows)], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'inquiries-' + dayOf(new Date().toISOString()) + '.csv';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast('יוצאו ' + rows.length + ' פניות');
    }

    /* ---------- מגירת פנייה ---------- */
    var row = function (label, html) { return '<div><dt>' + label + '</dt><dd>' + html + '</dd></div>'; };
    var text = function (v) { return '<bdi>' + esc(v || '—') + '</bdi>'; };
    /* ---------- ביקור (במגירה) ---------- */
    function visitForm(q, v, canGoBack) {
      var today = ilParts(new Date().toISOString()).day;
      var wished = partByKey(q.preferredTime);
      var at = slot && slot.id === q.id ? slot : v ? ilParts(v.startsAt)
        : (wished && firstFree(wished, 60, '')) || { day: addDays(today, 1), time: wished ? wished.from : '10:00' };
      var names = catalog.map(function (c) { return c.label; });
      var chosen = v ? v.consultant : serviceName(q.serviceType);
      if (v && names.indexOf(v.consultant) === -1) { names.push(v.consultant); }
      var durations = DURATIONS.slice();
      if (v && durations.indexOf(v.duration) === -1) { durations.push(v.duration); }
      return '<form class="adm-visit-form" id="iqdVisitForm" novalidate>' +
        '<div class="adm-field"><label for="vDate">תאריך</label><input type="date" id="vDate" min="' + ilParts(new Date().toISOString()).day + '" value="' + at.day + '" required></div>' +
        '<div class="adm-field"><label for="vTime">שעה</label><input type="time" id="vTime" step="900" value="' + at.time + '" required></div>' +
        '<div class="adm-field"><label for="vDuration">משך</label><select id="vDuration">' + durations.map(function (m) {
          return '<option value="' + m + '"' + ((v ? v.duration : 60) === m ? ' selected' : '') + '>' + m + ' דקות</option>';
        }).join('') + '</select></div>' +
        '<div class="adm-field"><label for="vConsultant">יועץ</label><select id="vConsultant" required><option value="">בחרו יועץ</option>' + names.map(function (n) {
          return '<option value="' + esc(n) + '"' + (chosen === n ? ' selected' : '') + '>' + esc(n) + '</option>';
        }).join('') + '</select></div>' +
        '<p class="adm-error" id="vErr" role="alert" hidden></p>' +
        '<div class="adm-form-actions"><button type="submit" class="adm-btn adm-btn-primary">' + (v ? 'שמירת המועד החדש' : 'שמירה וקביעת ביקור') + '</button>' +
        '<button type="button" class="adm-btn adm-btn-ghost" data-iqd="visit-plan">בחירה ביומן</button>' +
        (canGoBack ? '<button type="button" class="adm-btn adm-btn-ghost" data-iqd="visit-back">חזרה</button>' : '') + '</div>' +
        '<p class="adm-note">עם השמירה הלקוח מעודכן לפי בחירתו: ' + esc(channelsText(q)) + '.</p></form>';
    }
    function visitSection(q) {
      var v = activeVisit(q.id), manage = ctx.canManage();
      var over = !!v && new Date(v.startsAt).getTime() <= Date.now();       // המועד עבר: אפשר רק לקבוע ביקור נוסף
      var past = visitsOf(q.id).filter(function (x) { return !isLive(x); });
      var wished = partByKey(q.preferredTime);
      var body = '';
      if (visitsFailed) { body = '<p class="adm-error">טעינת הביקורים נכשלה. רעננו את הדף.</p>'; }
      else if (v && editVisit !== q.id) {
        body = '<div class="adm-visit-card"><p><strong>' + esc(visitWhen(v)) + '</strong></p>' +
          '<p>' + esc(v.consultant) + ' · ' + v.duration + ' דקות</p><p>' + esc(v.address) + '</p>' +
          '<p><span class="adm-chip adm-chip-inq-visit_scheduled">' + (over ? 'המועד עבר' : v.status === 'rescheduled' ? 'מועד עודכן' : 'נקבע') + '</span>' +
            (responseChip(v) || (over ? '' : ' <span class="adm-muted">הלקוח עוד לא השיב</span>')) + '</p>' +
          (v.customerNote ? '<p class="adm-visit-said" dir="auto"><strong>הערת הלקוח:</strong> ' + esc(v.customerNote) + '</p>' : '') + '</div>' +
          (manage ? '<div class="adm-form-actions"><button type="button" class="adm-btn adm-btn-sm" data-iqd="visit-edit">' + (over ? 'קביעת ביקור נוסף' : 'שינוי מועד') + '</button>' +
            (over ? '' : '<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-iqd="visit-cancel">ביטול ביקור</button>') + '</div>' : '');
      } else if (manage && q.status !== 'spam') { body = visitForm(q, over ? null : v, !!v); }
      else { body = '<p class="adm-muted">לא נקבע ביקור</p>'; }
      return '<section class="adm-rsec adm-visit" id="iqdVisitSec"><h3 class="adm-h3">ביקור</h3>' +
        '<p class="adm-muted">עדכונים ללקוח: ' + esc(channelsText(q)) + '</p>' +
        (wished ? '<p class="adm-visit-wish"><strong>הלקוח מעדיף:</strong> ' + preferredText(q.preferredTime) + '</p>' : '') + body +
        (past.length ? '<ul class="adm-visit-past">' + past.map(function (x) { return '<li>' + (x.status === 'cancelled' ? 'בוטל' : 'בוצע') + ': ' + esc(visitWhen(x)) + '</li>'; }).join('') + '</ul>' : '') +
        '<div id="iqdVisitNotice"></div></section>';
    }
    function loadNotices(id) {
      if (!drawerFor(id)) { return; }
      var q = byId(id), ids = visitsOf(id).map(function (v) { return v.id; });
      var empty = '<li class="adm-muted">עדיין לא נשלחו עדכונים</li>';
      if (!ids.length) { $('iqdNotices').innerHTML = empty; return; }
      api.visitNotifications(ids).then(function (all) {
        if (!drawerFor(id)) { return; }
        $('iqdNotices').innerHTML = all.length ? all.map(function (n) {
          return '<li><span>' + CHANNEL[n.channel] + ' · ' + NOTICE[n.kind] + '</span><span class="adm-chip adm-chip-notice-' + n.status + '">' + SENT[n.status] + '</span>' +
            '<span class="adm-who">' + stamp(n.createdAt) + '</span>' + (n.error ? '<span class="adm-notice-error">' + esc(n.error) + '</span>' : '') + '</li>';
        }).join('') : empty;
        // ההודעה האחרונה בכל ערוץ: כשל במייל — אזהרה; וואטסאפ — הנוסח וכפתור שליחה ידנית
        var latest = function (channel) { return all.filter(function (n) { return n.channel === channel; })[0]; };
        var mail = latest('email'), wa = latest('whatsapp'), out = '';
        if (mail && mail.status === 'failed') { out += '<p class="adm-error" role="alert">המייל ללקוח לא נשלח: ' + esc(mail.error) + ' הביקור שמור.</p>'; }
        if (wa) {
          out += '<div class="adm-wa"><h4>הודעת וואטסאפ (הדגמה) · ' + NOTICE[wa.kind] + '</h4><p class="adm-wa-text" dir="auto">' + esc(wa.text) + '</p>' +
            (ctx.canManage() ? '<a class="adm-btn adm-btn-primary" data-iqlink="visitwa" href="' + esc(waLink(q.phone) + '?text=' + encodeURIComponent(wa.text)) + '" target="_blank" rel="noopener noreferrer">שליחה בוואטסאפ</a>' : '') +
            '<p class="adm-note">ההודעה לא נשלחה אוטומטית. שלחו אותה מהוואטסאפ שלכם.</p></div>';
        }
        $('iqdVisitNotice').innerHTML = out;
      }, function () { if (drawerFor(id)) { $('iqdNotices').innerHTML = '<li class="adm-muted">טעינת העדכונים נכשלה</li>'; } });
    }
    function outcome(res) {
      var what = { scheduled: 'הביקור נקבע', rescheduled: 'המועד עודכן', cancelled: 'הביקור בוטל' }[res.kind] || 'נשמר';
      return [what].concat((res.notifications || []).map(function (n) { return CHANNEL[n.channel] + ': ' + SENT[n.status]; })).join(' · ');
    }
    function afterVisit(id, res) {
      editVisit = '';
      if (planFor === id) { planFor = ''; }
      slot = null;
      toast(outcome(res));
      return load().then(function () { rerender(); if (drawerFor(id)) { reopen(id); } });
    }
    var visitError = function (err) { return err && err.he ? err.he : 'הפעולה נכשלה, נסו שוב'; };

    function open(id) {
      var q = byId(id);
      if (!q) { return; }
      if (openId !== id) { editVisit = ''; }
      if (slot && slot.id !== id) { slot = null; }
      openId = id;
      var staffOpts = staffList().map(function (s) {
        return '<option value="' + esc(s.id) + '"' + (q.assignedTo === s.id ? ' selected' : '') + '>' + esc(staffName(s.id)) + '</option>';
      }).join('') + (q.assignedTo && !staff.some(function (s) { return s.id === q.assignedTo; }) ? '<option value="' + esc(q.assignedTo) + '" selected>משתמש</option>' : '') +
        '<option value=""' + (q.assignedTo ? '' : ' selected') + '>' + UNASSIGNED + '</option>';       // רק לביטול ידני של השיוך
      var choice = function (map, sel) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (sel === k ? ' selected' : '') + '>' + map[k] + '</option>'; }).join(''); };
      ctx.openDrawer('פנייה ' + '⁦#' + q.number + '⁩ – ' + fullName(q),
        '<div class="adm-inqd" data-inqid="' + esc(q.id) + '">' +
          '<div class="adm-rstatus">' + statusChip(q.status) + (q.priority === 'high' ? prioChip('high') : '') + '<span class="adm-muted">התקבלה ' + stamp(q.createdAt) + '</span></div>' +
          '<div class="adm-inqd-actions">' +
            '<a class="adm-btn adm-btn-primary" data-iqlink="call" href="tel:' + esc(q.phone) + '">התקשרות</a>' +
            '<a class="adm-btn" data-iqlink="whatsapp" href="' + esc(waLink(q.phone)) + '" target="_blank" rel="noopener noreferrer">וואטסאפ</a>' +
            '<a class="adm-btn" data-iqlink="email" href="mailto:' + esc(encodeURIComponent(q.email).replace('%40', '@')) + '?subject=' + encodeURIComponent('פנייה #' + q.number + ' – GAD MIVNIM') + '">מייל</a>' +
          '</div>' +
          '<div class="adm-inqd-set">' +
            '<div class="adm-field"><label for="iqdStatus">סטטוס</label><select id="iqdStatus" data-set="status">' + choice(STATUS, q.status) + '</select></div>' +
            '<div class="adm-field"><label for="iqdAssign">משויך אל</label><select id="iqdAssign" data-set="assignedTo">' + staffOpts + '</select></div>' +
            '<div class="adm-field"><label for="iqdPrio">עדיפות</label><select id="iqdPrio" data-set="priority">' + choice(PRIORITY, q.priority) + '</select></div>' +
          '</div>' +
          visitSection(q) +
          '<section class="adm-rsec"><h3 class="adm-h3">עדכונים שנשלחו ללקוח</h3><ol class="adm-notices" id="iqdNotices"><li class="adm-muted">טוען…</li></ol></section>' +
          '<section class="adm-rsec"><h3 class="adm-h3">פרטי הפנייה</h3><dl class="adm-dl">' +
            row('מהות הפנייה', '<p class="adm-inqd-msg" dir="auto">' + esc(q.message) + '</p>') +
            row('שם', text(fullName(q))) +
            row('טלפון', '<bdi dir="ltr">' + esc(phoneText(q.phone)) + '</bdi>') +
            row('דוא"ל', '<bdi dir="ltr">' + esc(q.email) + '</bdi>') +
            row('עיר', text(q.city)) +
            row('כתובת', text(q.street)) +
            row('בניין / קומה / דירה', text(q.building + ' / ' + q.floor + ' / ' + q.apartment)) +
            row('סוג לקוח', text(CLIENT[q.clientType] || q.clientType)) +
            row('איש קשר', text(q.contactPerson)) +
            row('תפקיד', text(q.contactRole)) +
            row('סוג יועץ', text(serviceName(q.serviceType))) +
            row('אמצעי תשלום', text(PAYMENT[q.paymentMethod])) +
            row('הסכמה לפרטיות', q.consentPrivacy ? 'אושרה' : 'לא אושרה') +
            row('עמוד מקור', '<bdi dir="ltr">' + esc(q.sourcePage || '—') + '</bdi>') +
            row('כתובת IP', '<bdi dir="ltr">' + esc(q.ip || '—') + '</bdi>') +
            row('דפדפן', '<small dir="ltr" class="adm-hash">' + esc(q.userAgent || '—') + '</small>') +
            row('עודכנה', text(stamp(q.updatedAt))) +
            (q.closedAt ? row('נסגרה', text(stamp(q.closedAt))) : '') +
          '</dl></section>' +
          '<section class="adm-rsec"><h3 class="adm-h3">יומן טיפול (פנימי)</h3>' +
            '<ol class="adm-inqd-log" id="iqdLog"><li class="adm-muted">טוען…</li></ol>' +
            '<form class="adm-inqd-add" id="iqdAdd">' +
              '<select class="adm-input" id="iqdKind" aria-label="סוג הרישום"><option value="note">הערה</option><option value="call">תיעוד שיחה</option></select>' +
              '<textarea class="adm-input" id="iqdBody" rows="3" maxlength="4000" placeholder="מה נאמר / מה צריך לעשות" aria-label="תוכן ההערה"></textarea>' +
              '<button type="submit" class="adm-btn adm-btn-primary adm-btn-sm">הוספה ליומן</button>' +
            '</form></section>' +
          '<div class="adm-inqd-end">' +
            '<button type="button" class="adm-btn adm-btn-ghost" data-iqd="spam">' + (q.status === 'spam' ? 'ביטול סימון ספאם' : 'סימון כספאם') + '</button>' +
            '<button type="button" class="adm-btn adm-btn-danger" data-iqd="delete" hidden>מחיקה</button>' +
          '</div>' +
        '</div>');
      var del = ctx.body.querySelector('[data-iqd="delete"]');
      del.hidden = !ctx.isOwner();
      if (!ctx.canManage()) {                       // צפייה בלבד: בלי שינויים (המסד חוסם בכל מקרה)
        Array.prototype.forEach.call(ctx.body.querySelectorAll('.adm-inqd [data-set], [data-iqd="spam"]'), function (el) { el.disabled = true; });
        $('iqdAdd').hidden = true;
      }
      loadLog(id);
      loadNotices(id);
    }

    var drawerFor = function (id) { var r = ctx.body.querySelector('.adm-inqd'); return r && r.getAttribute('data-inqid') === id ? r : null; };
    function loadLog(id) {
      if (!drawerFor(id)) { return Promise.resolve(); }
      return api.notes(id).then(function (notes) {
        if (!drawerFor(id)) { return; }
        $('iqdLog').innerHTML = notes.length ? notes.map(function (n) {
          return '<li class="is-' + esc(n.kind) + '"><p dir="auto"><strong>' + esc(KIND[n.kind] || n.kind) + '</strong> ' + esc(n.body) + '</p>' +
            '<span class="adm-who">' + esc(staffName(n.authorId) || 'המערכת') + ' · ' + stamp(n.createdAt) + '</span></li>';
        }).join('') : '<li class="adm-muted">אין רישומים עדיין</li>';
      }, function () { if (drawerFor(id)) { $('iqdLog').innerHTML = '<li class="adm-muted">טעינת היומן נכשלה</li>'; } });
    }

    // פתיחת חיוג / וואטסאפ / מייל — נרשמת ביומן לבד
    var logged = {};
    function logContact(id, how) {
      var q = byId(id);
      if (!q || !ctx.canManage() || Date.now() - (logged[id + how] || 0) < 5000) { return; }
      logged[id + how] = Date.now();
      var body = how === 'visitwa' ? 'נפתחה הודעת הביקור בוואטסאפ אל ' + phoneText(q.phone) : how === 'email' ? 'נפתח מייל אל ' + q.email : how === 'whatsapp' ? 'נפתחה שיחת וואטסאפ אל ' + phoneText(q.phone) : 'נפתח חיוג אל ' + phoneText(q.phone);
      api.addNote(id, body, how === 'email' ? 'email' : 'call').then(function () { return loadLog(id); },
        function () { toast('הפעולה לא נרשמה ביומן'); });
    }

    var errorText = function (err) { return err && err.message === 'not_allowed' ? 'אין לכם הרשאה לפעולה הזו' : 'הפעולה נכשלה, נסו שוב'; };
    function change(id, patch, msg, focusId) {
      return api.update(id, patch).then(function () {
        toast(msg);
        return load().then(function () {
          rerender();
          if (drawerFor(id)) { reopen(id, focusId); }
        });
      }, function (err) { toast(errorText(err)); if (drawerFor(id)) { reopen(id, focusId); } });
    }
    // רענון המגירה בלי לאבד את מקום הגלילה והמיקוד
    function reopen(id, focusId) {
      var top = ctx.box.scrollTop;
      open(id);
      var el = focusId && $(focusId);
      if (el) { el.focus({ preventScroll: true }); }
      ctx.box.scrollTop = top;
    }

    ctx.body.addEventListener('click', function (e) {
      var root = e.target.closest('.adm-inqd');
      if (!root) { return; }
      var id = root.getAttribute('data-inqid'), q = byId(id);
      if (!q) { return; }
      var link = e.target.closest('[data-iqlink]');
      if (link) { logContact(id, link.getAttribute('data-iqlink')); return; }
      var b = e.target.closest('[data-iqd]');
      if (!b) { return; }
      var what = b.getAttribute('data-iqd');
      if (what === 'visit-plan') {                      // עוברים ליומן; החלק המועדף מודגש
        planFor = id; slot = null; weekStart = ''; editVisit = '';
        ctx.closeDrawer();
        ctx.showCalendar();
        return;
      }
      if (what === 'visit-back') { slot = null; }
      if (what === 'visit-edit' || what === 'visit-back') { editVisit = what === 'visit-edit' ? id : ''; reopen(id, what === 'visit-edit' ? 'vDate' : ''); return; }
      if (what === 'visit-cancel') {
        var v = activeVisit(id);
        if (!v || !window.confirm('לבטל את הביקור ' + visitWhen(v).replace(/[\u2066\u2069]/g, '') + '?\nהלקוח יעודכן.')) { return; }
        b.disabled = true;
        api.visitCancel(v.id).then(function (res) { return afterVisit(id, res); }, function (err) { b.disabled = false; toast(visitError(err)); });
        return;
      }
      if (b.getAttribute('data-iqd') === 'spam') {
        b.disabled = true;
        change(id, { status: q.status === 'spam' ? 'new' : 'spam' }, q.status === 'spam' ? 'הפנייה הוחזרה ל"חדשה"' : 'הפנייה סומנה כספאם');
        return;
      }
      if (!window.confirm('למחוק לצמיתות את פנייה #' + q.number + ' של ' + fullName(q) + ', כולל היומן?\nלא ניתן לבטל.')) { return; }
      b.disabled = true;
      api.remove(id).then(function () { toast('הפנייה נמחקה'); ctx.closeDrawer(); openId = ''; return load().then(rerender); },
        function (err) { b.disabled = false; toast(errorText(err)); });
    });
    ctx.body.addEventListener('change', function (e) {
      var el = e.target.closest('.adm-inqd [data-set]');
      if (!el) { return; }
      var id = el.closest('.adm-inqd').getAttribute('data-inqid'), patch = {};
      patch[el.getAttribute('data-set')] = el.value;
      el.disabled = true;
      change(id, patch, { status: 'הסטטוס עודכן', assignedTo: 'השיוך עודכן', priority: 'העדיפות עודכנה' }[el.getAttribute('data-set')], el.id);
    });
    ctx.body.addEventListener('submit', function (e) {
      if (e.target.id !== 'iqdVisitForm') { return; }
      e.preventDefault();
      var id = e.target.closest('.adm-inqd').getAttribute('data-inqid');
      var send = e.target.querySelector('button[type="submit"]'), err = $('vErr');
      var fail = function (message, field) { err.textContent = message; err.hidden = false; if (field) { $(field).focus(); } };
      var data = { inquiryId: id, date: $('vDate').value, time: $('vTime').value, duration: Number($('vDuration').value), consultant: $('vConsultant').value };
      err.hidden = true;
      if (!data.date) { fail('בחרו תאריך', 'vDate'); return; }
      if (!data.time) { fail('בחרו שעה', 'vTime'); return; }
      if (!data.consultant) { fail('בחרו יועץ', 'vConsultant'); return; }
      var label = send.textContent;
      send.disabled = true;
      send.textContent = 'שומר ושולח…';
      api.visitSave(data).then(function (res) { return afterVisit(id, res); }, function (problem) {
        if (!drawerFor(id)) { toast(visitError(problem)); return; }
        send.disabled = false;
        send.textContent = label;
        var field = /^bad_field:(date|duration|consultant)$/.exec(problem && problem.message || '');
        fail(visitError(problem), field ? { date: 'vDate', duration: 'vDuration', consultant: 'vConsultant' }[field[1]] : '');
      });
    });
    ctx.body.addEventListener('submit', function (e) {
      if (e.target.id !== 'iqdAdd') { return; }
      e.preventDefault();
      var id = e.target.closest('.adm-inqd').getAttribute('data-inqid');
      var box = $('iqdBody'), value = box.value.trim(), send = e.target.querySelector('button');
      if (!value) { toast('יש לכתוב הערה'); box.focus(); return; }
      send.disabled = true;
      api.addNote(id, value, $('iqdKind').value).then(function () { box.value = ''; toast('נוסף ליומן'); return loadLog(id); },
        function (err) { toast(errorText(err)); }).then(function () { send.disabled = false; });
    });

    /* ---------- כרטיס הסיכום ---------- */
    function dashboardCard() {
      if (list === null) { return ''; }
      var today = dayOf(new Date().toISOString());
      var tiles = [
        ['חדשות היום', list.filter(function (q) { return q.status !== 'spam' && dayOf(q.createdAt) === today; }).length, 'nospam', '1'],
        ['פתוחות', list.filter(function (q) { return OPEN.indexOf(q.status) !== -1; }).length, 'open', ''],
        ['ממתינות ללקוח', list.filter(function (q) { return q.status === 'waiting_customer'; }).length, 'waiting_customer', '']
      ];
      return '<div class="adm-card adm-inq-dash"><h2 class="adm-h2">לוח בקרה</h2><div class="adm-inq-tiles">' + tiles.map(function (t) {
        return '<button type="button" class="adm-inq-tile" data-iq="goto" data-status="' + t[2] + '" data-today="' + t[3] + '"><span class="adm-stat-num">' + t[1] + '</span><span class="adm-stat-label">' + t[0] + '</span></button>';
      }).join('') + '</div></div>';
    }

    /* ---------- פנייה חדשה: בדיקה כל 60 שניות ---------- */
    var soundOn = function () { try { return localStorage.getItem(SOUND_KEY) === '1'; } catch (e) { return false; } };
    var audio = null;
    function wakeAudio() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { return null; }
      if (!audio) { audio = new AC(); }
      if (audio.state === 'suspended') { audio.resume(); }
      return audio;
    }
    function chime() {
      var a = soundOn() && wakeAudio();
      if (!a) { return; }
      [[660, 0], [880, .16]].forEach(function (n) {
        var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + n[1];
        o.type = 'sine'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + .03); g.gain.exponentialRampToValueAtTime(0.0001, t + .35);
        o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + .4);
      });
    }
    function setSound(on) {
      try { localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
      if (on) { chime(); }                                          // לחיצה = אישור הדפדפן לנגן, והשמעת דוגמה
    }
    // אחרי רענון הדף הדפדפן מרשה צליל רק אחרי לחיצה ראשונה
    document.addEventListener('pointerdown', function () { if (soundOn()) { wakeAudio(); } }, { once: true });

    var note = document.createElement('div'), noteTimer = 0;
    note.className = 'adm-inq-toast';
    note.setAttribute('role', 'status');
    note.setAttribute('aria-live', 'polite');
    document.body.appendChild(note);
    function announce(numbers) {
      var last = numbers[numbers.length - 1], q = (list || []).filter(function (x) { return x.number === last; })[0];
      note.innerHTML = '<button type="button">' + (numbers.length > 1 ? numbers.length + ' פניות חדשות, האחרונה ' : 'פנייה חדשה ') + '<bdi dir="ltr">#' + last + '</bdi></button>';
      note.firstChild.addEventListener('click', function () { note.classList.remove('is-on'); if (q) { open(q.id); } });
      note.classList.add('is-on');
      clearTimeout(noteTimer);
      noteTimer = setTimeout(function () { note.classList.remove('is-on'); note.innerHTML = ''; }, 10000);
      chime();
    }
    function rerender() { if (ctx.active()) { render(); } }
    var polling = false;
    function poll() {
      if (polling || !ctx.active() || lastNumber === null) { return Promise.resolve(); }
      polling = true;
      var since = lastNumber;
      // גם תשובות של לקוחות על ביקורים
      return Promise.all([api.newerThan(since), api.visits().catch(function () { return null; })]).then(function (r) {
        var numbers = r[0], moved = r[1] !== null && signature(r[1]) !== signature(visits);
        if (!numbers.length && !moved) { return; }
        if (numbers.length) { lastNumber = numbers[numbers.length - 1]; }
        var shown = openId && drawerFor(openId) ? openId : '';
        var before = shown ? signature(visitsOf(shown)) : '';
        return load().then(function () {
          rerender();
          if (numbers.length) { announce(numbers); }
          // המגירה מתרעננת רק אם הביקור שלה השתנה ואין טופס פתוח באמצע מילוי
          if (shown && drawerFor(shown) && signature(visitsOf(shown)) !== before && !$('iqdVisitForm')) { reopen(shown); }
        });
      }).catch(function () { /* ניסיון נוסף בסבב הבא */ }).then(function () { polling = false; });
    }

    return {
      load: load,
      render: render,
      setView: function (name) {
        if (name === view) { if (name === 'calendar' && list !== null) { render(); } return; }
        view = name;
        if (name !== 'calendar') { planFor = ''; slot = null; }
        content.innerHTML = '';
        if (list !== null) { render(); }
      },
      start: function (profile) { me = profile; if (!timer && api) { timer = setInterval(poll, POLL_MS); } },
      stop: function () { clearInterval(timer); timer = 0; list = null; lastNumber = null; filter = emptyFilter(); visits = []; weekStart = ''; editVisit = ''; openId = ''; planFor = ''; slot = null; note.classList.remove('is-on'); note.innerHTML = ''; }
    };
  };
})();
