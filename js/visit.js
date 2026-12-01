/* ==========================================================================
   GAD MIVNIM — visit.js: דף הלקוח visit.html?t=<קישור אישי>
   מציג את פרטי הביקור בלבד, ושולח "מאשר/ת" או "מבקש/ת לשנות מועד" (עם הערה).
   הכול דרך /api/upload-url (visit-view / visit-respond); התוקף והגבלת הקצב נבדקים בשרת.
   ========================================================================== */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var token = new URLSearchParams(location.search).get('t') || '';
  var visit = null;
  var NETWORK = 'אין חיבור כרגע. בדקו את האינטרנט ונסו שוב.';

  function call(body) {
    return fetch('/api/upload-url', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (res.ok && data.visit) { return data.visit; }
          var err = new Error(data.error || 'error'); err.status = res.status; err.he = data.message || '';
          throw err;
        });
      });
  }
  function problem(text, retry) {
    $('vsLoading').hidden = true;
    $('vsVisit').hidden = true;
    $('vsProblem').hidden = false;
    $('vsProblemText').textContent = text;
    $('vsRetry').hidden = !retry;
  }
  var ANSWER = {
    confirmed: 'תודה! אישרתם את הביקור.',
    change_requested: 'קיבלנו את הבקשה לשינוי מועד. נחזור אליכם בהקדם.'
  };
  function show(v, message) {
    visit = v;
    $('vsLoading').hidden = true;
    $('vsProblem').hidden = true;
    $('vsVisit').hidden = false;
    $('vsDate').textContent = v.dateText;
    $('vsTime').textContent = v.timeText;
    $('vsDuration').textContent = '(כ-' + v.duration + ' דקות)';
    $('vsAddress').textContent = v.address;
    $('vsConsultant').textContent = v.consultant;
    var banner = message || (v.state === 'cancelled' ? 'הביקור בוטל. לקביעת מועד חדש אפשר לפנות אלינו.' :
      v.state === 'done' || !v.canRespond ? 'מועד הביקור עבר.' : ANSWER[v.response] || (v.moved ? 'מועד הביקור עודכן. נשמח לאישור.' : ''));
    $('vsBanner').hidden = !banner;
    $('vsBanner').textContent = banner;
    $('vsBanner').classList.toggle('is-off', v.state === 'cancelled');
    $('vsVisit').classList.toggle('is-cancelled', v.state === 'cancelled');
    $('vsActions').hidden = !v.canRespond;
    $('vsConfirm').hidden = v.response === 'confirmed';
    $('vsChangeForm').hidden = true;
    $('vsChange').setAttribute('aria-expanded', 'false');
  }
  function load(message) {
    $('vsProblem').hidden = true;
    return call({ action: 'visit-view', token: token }).then(function (v) { show(v, message); }, function (err) {
      var known = err.status === 404 || err.status === 410 || err.status === 429;
      problem(known && err.he ? err.he : NETWORK, !known);
    });
  }
  function respond(answer, note) {
    var buttons = [$('vsConfirm'), $('vsChange'), $('vsSend')];
    buttons.forEach(function (b) { b.disabled = true; });
    call({ action: 'visit-respond', token: token, startsAt: visit.startsAt, answer: answer, note: note || '' }).then(function (v) {
      $('vsNote').value = '';
      show(v);
      $('vsTitle').focus();
    }, function (err) {
      if (err.status === 409) { return load(err.he); }
      $('vsBanner').hidden = false;
      $('vsBanner').textContent = err.he || NETWORK;
    }).then(function () { buttons.forEach(function (b) { b.disabled = false; }); });
  }

  $('vsConfirm').addEventListener('click', function () { respond('confirmed'); });
  $('vsChange').addEventListener('click', function () {
    var open = $('vsChangeForm').hidden;
    $('vsChangeForm').hidden = !open;
    this.setAttribute('aria-expanded', String(open));
    if (open) { $('vsNote').focus(); }
  });
  $('vsChangeForm').addEventListener('submit', function (e) { e.preventDefault(); respond('change_requested', $('vsNote').value.trim()); });
  $('vsRetry').addEventListener('click', function () { $('vsLoading').hidden = false; load(); });

  if (!token) { problem('הקישור אינו תקין', false); } else { load(); }
})();
