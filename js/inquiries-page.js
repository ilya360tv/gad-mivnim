/* ==========================================================================
   GAD MIVNIM — inquiries-page.js: הכניסה והמעטפת של "מערכת ניהול פניות" (inquiries.html).
   אותה התחברות כמו manage.html / admin.html / content.html (js/data-store.js) — בלי כניסה שנייה.
   ההרשאה (profiles.inquiries_access: none / view / manage) נאכפת במסד ובשרת — המסך רק מציג.
   הרשימה, המגירה וההתראות ב-js/inquiries.js.
   ========================================================================== */
(function () {
  'use strict';
  var store = window.dataStore;
  if (!store || !window.GMAdminInquiries) { return; }
  var $ = function (id) { return document.getElementById(id); };
  var app = $('iqApp'), content = $('admContent');
  var access = { level: 'none', owner: false };
  var quotesLevel = 'none';                                     // מערכת הצעות מחיר: כפתור "יצירת הצעת מחיר" רק למי שמנהל הצעות

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  var toastEl = $('admToast'), toastTimer;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3000);
  }

  /* ---------- מגירה (חלון צמוד לצד, לכל גובה המסך) ---------- */
  var modal = $('admModal'), box = modal.querySelector('.adm-modal-box'), modalTitle = $('admModalTitle'), modalBody = $('admModalBody'), opener = null;
  function openDrawer(title, html) {
    var wasOpen = !modal.hidden;
    if (!wasOpen) { opener = document.activeElement; }
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modal.classList.add('is-drawer');
    modal.hidden = false;
    document.documentElement.classList.add('iq-locked');
    if (!wasOpen) { box.scrollTop = 0; }
    if (!wasOpen || !modal.contains(document.activeElement)) { modal.querySelector('.adm-modal-x').focus({ preventScroll: true }); }
  }
  // חלון קטן במרכז (קביעת ביקור מהיומן, שעות עבודה)
  function openDialog(title, html) {
    openDrawer(title, html);
    modal.classList.remove('is-drawer');
    box.scrollTop = 0;
  }
  function closeDrawer() {
    modal.hidden = true;
    modalBody.innerHTML = '';
    document.documentElement.classList.remove('iq-locked');
    if (opener && document.body.contains(opener)) { opener.focus(); }
  }
  modal.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) { closeDrawer(); } });
  modal.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeDrawer(); return; }
    if (e.key !== 'Tab') { return; }                              // מלכודת פוקוס
    var f = Array.prototype.filter.call(modal.querySelectorAll('button, input, select, textarea, a[href]'),
      function (el) { return !el.disabled && el.offsetParent !== null; });
    if (!f.length) { return; }
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  var inq = window.GMAdminInquiries({
    store: store, content: content, toast: toast, esc: esc, body: modalBody, box: box,
    openDrawer: openDrawer, openDialog: openDialog, closeDrawer: closeDrawer, active: function () { return !app.hidden; },
    showCalendar: function () { $('iqTabs').querySelector('[data-view="calendar"]').click(); },
    canManage: function () { return access.level === 'manage'; }, canQuote: function () { return quotesLevel === 'manage'; }, isOwner: function () { return access.owner; }
  });

  /* ---------- לשוניות: פניות / יומן ביקורים ---------- */
  $('iqTabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-view]');
    if (!b) { return; }
    Array.prototype.forEach.call($('iqTabs').querySelectorAll('[data-view]'), function (x) {
      var on = x === b;
      x.classList.toggle('is-active', on);
      if (on) { x.setAttribute('aria-current', 'page'); } else { x.removeAttribute('aria-current'); }
    });
    inq.setView(b.getAttribute('data-view'));
  });

  /* ---------- כניסה / יציאה ---------- */
  function state(view) {
    app.hidden = view !== 'app';
    $('iqState').hidden = view === 'app';
    $('iqLoading').hidden = view !== 'loading';
    $('iqError').hidden = view !== 'error';
    $('iqDenied').hidden = view !== 'denied';
  }
  // לא מחוברים: לכניסה המשותפת, ואחריה חזרה לכאן
  function toLogin() { location.replace('manage.html?next=' + encodeURIComponent('inquiries.html')); }
  var checking = 0;
  function check() {
    var ticket = ++checking;
    return store.currentEditor().then(function (p) {
      if (ticket !== checking) { return; }
      if (!p) { toLogin(); return; }
      return store.inquiries.access().then(function (a) {
        if (ticket !== checking) { return; }
        access = a;
        store.quotes.access().then(function (qa) { quotesLevel = qa.level; }, function () { /* בלי כפתור */ });
        if (p.status !== 'approved' || a.level === 'none') {
          inq.stop();
          if (!modal.hidden) { closeDrawer(); }
          state('denied');
          $('iqDeniedTitle').focus();
          return;
        }
        var first = app.hidden;
        state('app');
        $('iqViewOnly').hidden = a.level === 'manage';
        inq.start(p);
        if (first) { content.innerHTML = '<p class="adm-empty adm-card">טוען…</p>'; }
        return inq.load().then(function () {
          inq.render();
          if (first && a.level === 'manage') { store.inquiries.maintenance().catch(function () {}); }   // שמירה לפי מדיניות הפרטיות
        });
      });
    }).catch(function () { if (ticket === checking && app.hidden) { state('error'); } });
  }
  function logout() {
    checking++;
    inq.stop();
    if (!modal.hidden) { closeDrawer(); }
    content.innerHTML = '';
    app.hidden = true;
    store.signOut().then(function () { location.replace('manage.html'); });
  }
  $('iqLogout').addEventListener('click', logout);
  $('iqDeniedOut').addEventListener('click', logout);
  $('iqRetry').addEventListener('click', function () { state('loading'); check(); });

  // חזרה ללשונית / "אחורה": בודקים שוב את ההרשאה ומרעננים
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && !app.hidden && modal.hidden) { check(); }
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { check(); } });

  if (store.adminReset.isRecovery || store.adminReset.linkError) { location.replace('manage.html' + location.hash); }
  else { check(); }
})();
