/* ==========================================================================
   GAD MIVNIM — inquiries.js: "מערכת ניהול פניות" (inquiries.html; הכניסה והמעטפת ב-js/inquiries-page.js)
   כרטיס סיכום, רשימה + סינון + ייצוא CSV, מגירת פנייה (פעולות, סטטוס, שיוך, עדיפות, יומן),
   ובדיקת פניות חדשות כל 60 שניות (הודעה בדף וצליל שאפשר להדליק; כבוי כברירת מחדל). אין דוא"ל.
   הנתונים דרך dataStore.inquiries; מה מותר לכל משתמש נקבע במסד (RLS) — לא כאן.
   ========================================================================== */
(function () {
  'use strict';

  var STATUS = { new: 'חדשה', in_progress: 'בטיפול', waiting_customer: 'ממתין ללקוח', closed: 'נסגרה', spam: 'ספאם' };
  var OPEN = ['new', 'in_progress', 'waiting_customer'];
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
      return Promise.all([api.list(), api.staff().catch(function () { return staff; })]).then(function (r) {
        list = r[0]; staff = r[1] || [];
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
            '<td data-label="שם"><strong>' + esc(fullName(q)) + '</strong></td>' +
            '<td data-label="טלפון"><a class="adm-link adm-inq-tel" data-iqlink="call" data-key="t' + q.number + '" href="tel:' + esc(q.phone) + '"><bdi dir="ltr">' + esc(phoneText(q.phone)) + '</bdi></a></td>' +
            '<td data-label="עיר"><span>' + esc(q.city) + '</span></td>' +
            '<td data-label="סוג לקוח"><span>' + esc(CLIENT[q.clientType] || q.clientType) + '</span></td>' +
            '<td data-label="סוג יועץ"><span>' + esc(serviceName(q.serviceType) || '—') + '</span></td>' +
            '<td data-label="סטטוס">' + statusChip(q.status) + '</td>' +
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
        'איש קשר', 'תפקיד', 'מהות הפנייה', 'סטטוס', 'משויך אל', 'עדיפות', 'נסגרה'];
      return '﻿' + [head].concat(rows.map(function (q) {
        return [q.number, dateOf(q.createdAt), timeOf(q.createdAt), q.firstName, q.lastName, phoneText(q.phone), q.email, q.city, q.street, q.building, q.floor, q.apartment,
          CLIENT[q.clientType] || q.clientType, serviceName(q.serviceType), PAYMENT[q.paymentMethod] || '', q.contactPerson, q.contactRole, q.message,
          STATUS[q.status] || q.status, staffName(q.assignedTo) || UNASSIGNED, PRIORITY[q.priority] || q.priority, q.closedAt ? stamp(q.closedAt) : ''];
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
    function open(id) {
      var q = byId(id);
      if (!q) { return; }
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
      var body = how === 'email' ? 'נפתח מייל אל ' + q.email : how === 'whatsapp' ? 'נפתחה שיחת וואטסאפ אל ' + phoneText(q.phone) : 'נפתח חיוג אל ' + phoneText(q.phone);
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
      return api.newerThan(since).then(function (numbers) {
        if (!numbers.length) { return; }
        lastNumber = numbers[numbers.length - 1];
        return load().then(function () { rerender(); announce(numbers); });
      }).catch(function () { /* ניסיון נוסף בסבב הבא */ }).then(function () { polling = false; });
    }

    return {
      load: load,
      render: render,
      start: function (profile) { me = profile; if (!timer && api) { timer = setInterval(poll, POLL_MS); } },
      stop: function () { clearInterval(timer); timer = 0; list = null; lastNumber = null; filter = emptyFilter(); note.classList.remove('is-on'); note.innerHTML = ''; }
    };
  };
})();
