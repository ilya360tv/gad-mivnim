(function () {
  'use strict';

  var store = window.dataStore;
  var catalog = window.GMConsultantPrices;
  var get = function (id) { return document.getElementById(id); };
  var state = get('gmpState');
  var loading = get('gmpLoading');
  var error = get('gmpError');
  var denied = get('gmpDenied');
  var panel = get('gmpPrices');
  var list = get('gmpList');
  var redirect = 'manage.html?next=consultant-pricing.html';
  var loaded = false;
  var accessCheck = 0;

  function showState(view, text) {
    panel.hidden = view !== 'prices';
    state.hidden = view === 'prices';
    loading.hidden = view !== 'loading';
    error.hidden = view !== 'error';
    denied.hidden = view !== 'denied';
    if (view === 'loading') { loading.textContent = text; }
    if (view === 'error') { get('gmpErrorText').textContent = text; }
    if (view === 'denied') { get('gmpDeniedTitle').focus(); }
  }

  function fromShekels(value) {
    var parts = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(value.trim());
    if (!parts) { return null; }
    var fraction = (parts[2] || '').padEnd(2, '0');
    var agorot = Number(parts[1]) * 100 + Number(fraction);
    return Number.isSafeInteger(agorot) ? agorot : null;
  }

  function toShekels(agorot) {
    var fraction = agorot % 100;
    var whole = String((agorot - fraction) / 100);
    return fraction ? whole + '.' + String(fraction).padStart(2, '0') : whole;
  }

  function node(tag, className, text) {
    var element = document.createElement(tag);
    if (className) { element.className = className; }
    if (text) { element.textContent = text; }
    return element;
  }

  function makeRow(consultant, agorot) {
    var item = node('li');
    var form = node('form', 'gmp-row');
    var label = node('label', '', consultant.label);
    var price = node('div', 'gmp-price');
    var input = node('input', 'adm-input');
    var unit = node('span', '', '₪');
    var button = node('button', 'adm-btn adm-btn-primary', 'שמירה');
    var status = node('p', 'gmp-status');
    var saving = false;

    input.id = 'gmp-price-' + consultant.id;
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.dir = 'ltr';
    input.value = toShekels(agorot);
    input.setAttribute('aria-describedby', input.id + '-status');
    label.htmlFor = input.id;
    unit.setAttribute('aria-hidden', 'true');
    button.type = 'submit';
    button.setAttribute('aria-label', 'שמירת מחיר עבור ' + consultant.label);
    status.id = input.id + '-status';
    status.setAttribute('role', 'status');

    function setStatus(text, kind) {
      status.textContent = text;
      status.dataset.kind = kind || '';
    }

    input.addEventListener('input', function () {
      input.removeAttribute('aria-invalid');
      setStatus('');
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (saving) { return; }
      var amount = fromShekels(input.value);
      if (amount === null) {
        input.setAttribute('aria-invalid', 'true');
        setStatus('יש להזין מחיר תקין מ־0 ₪, עם עד שתי ספרות אחרי הנקודה.', 'error');
        input.focus();
        return;
      }

      input.removeAttribute('aria-invalid');
      saving = true;
      input.readOnly = true;
      button.disabled = true;
      setStatus('שומר מחיר…');

      store.consultantPrices.save(consultant.id, amount).then(function (result) {
        if (!result || result.consultant !== consultant.id || result.agorot !== amount) { throw new Error('invalid_price_response'); }
        input.value = toShekels(result.agorot);
        setStatus('המחיר נשמר.', 'success');
      }).catch(function (failure) {
        if (failure && failure.status === 401) { window.location.replace(redirect); return; }
        if (failure && failure.status === 403) {
          accessCheck++;
          setStatus('אין הרשאה לשמירת המחיר.', 'error');
          showState('denied');
          return;
        }
        setStatus('שמירת המחיר נכשלה. אפשר לנסות שוב.', 'error');
      }).finally(function () {
        saving = false;
        input.readOnly = false;
        button.disabled = false;
      });
    });

    price.append(input, unit);
    form.append(label, price, button, status);
    item.append(form);
    return item;
  }

  function renderPrices(result) {
    var prices = result && result.prices;
    if (!prices || typeof prices !== 'object' || Array.isArray(prices)) { throw new Error('invalid_prices'); }

    var rows = catalog.CONSULTANTS.map(function (consultant) {
      var amount = Object.prototype.hasOwnProperty.call(prices, consultant.id) ? prices[consultant.id] : 0;
      if (!Number.isSafeInteger(amount) || amount < 0) { throw new Error('invalid_price'); }
      return makeRow(consultant, amount);
    });

    list.replaceChildren.apply(list, rows);
  }

  function checkAccess() {
    var check = ++accessCheck;
    showState('loading', 'בודק הרשאות…');
    if (!store || !store.consultantPrices || !catalog || !Array.isArray(catalog.CONSULTANTS)) {
      showState('error', 'רכיבי ניהול המחירון לא נטענו. יש לרענן את העמוד.');
      return;
    }

    store.currentEditor().then(function (profile) {
      if (check !== accessCheck) { return; }
      if (!profile) { window.location.replace(redirect); return; }
      if (profile.role !== 'admin' || profile.status !== 'approved') { showState('denied'); return; }
      if (loaded) { showState('prices'); return; }

      showState('loading', 'טוען את מחירון היועצים…');
      return store.consultantPrices.list().then(function (result) {
        if (check !== accessCheck) { return; }
        renderPrices(result);
        loaded = true;
        showState('prices');
      });
    }).catch(function () {
      if (check === accessCheck) { showState('error', 'טעינת המחירון נכשלה. אפשר לנסות שוב.'); }
    });
  }

  get('gmpRetry').addEventListener('click', function () {
    if (!store || !store.consultantPrices || !catalog) { window.location.reload(); return; }
    checkAccess();
  });
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) { checkAccess(); }
  });
  checkAccess();
})();
