(function () {
  'use strict';

  var store = window.dataStore;
  var api = store && store.consultantPrices;
  var get = function (id) { return document.getElementById(id); };
  var state = get('gmpState');
  var loading = get('gmpLoading');
  var error = get('gmpError');
  var denied = get('gmpDenied');
  var panel = get('gmpPrices');
  var list = get('gmpList');
  var empty = get('gmpEmpty');
  var listStatus = get('gmpListStatus');
  var addForm = get('gmpAddForm');
  var addName = get('gmpAddName');
  var addButton = get('gmpAddButton');
  var addStatus = get('gmpAddStatus');
  var rows = new Map();
  var pendingIds = new Map();
  var redirect = 'manage.html?next=consultant-pricing.html';
  var hiddenControls = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/;
  var adding = false;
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

  function rejectAccess(failure) {
    if (!failure || (failure.status !== 401 && failure.status !== 403)) { return false; }
    accessCheck++;
    if (failure.status === 401) {
      showState('loading', 'מעביר למסך הכניסה…');
      window.location.replace(redirect);
    } else {
      showState('denied');
    }
    return true;
  }

  function setStatus(element, text, kind) {
    element.textContent = text;
    element.dataset.kind = kind || '';
  }

  function validAmount(agorot) {
    return Number.isSafeInteger(agorot) && agorot >= 0;
  }

  function validConsultant(consultant) {
    return consultant && typeof consultant.id === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(consultant.id) &&
      typeof consultant.label === 'string' && consultant.label.length <= 80 && consultant.label.trim().length > 0;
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

  function newConsultantId() {
    var crypto = window.crypto;
    if (crypto.randomUUID) { return 'custom-' + crypto.randomUUID(); }
    var bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    var hex = Array.from(bytes, function (byte) { return byte.toString(16).padStart(2, '0'); }).join('');
    return 'custom-' + hex.replace(/^(........)(....)(....)(....)(............)$/, '$1-$2-$3-$4-$5');
  }

  function makeRow(consultant, agorot) {
    var item = node('li');
    var form = node('form', 'gmp-row');
    var label = node('label', '', consultant.label);
    var price = node('div', 'gmp-price');
    var input = node('input', 'adm-input');
    var unit = node('span', '', '₪');
    var actions = node('div', 'gmp-actions');
    var save = node('button', 'adm-btn adm-btn-primary', 'שמירה');
    var remove = node('button', 'adm-btn adm-btn-danger gmp-remove', 'הסרה');
    var status = node('p', 'gmp-status');
    var busy = false;

    input.id = 'gmp-price-' + consultant.id;
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.dir = 'ltr';
    input.value = toShekels(agorot);
    input.setAttribute('aria-describedby', input.id + '-status');
    label.htmlFor = input.id;
    unit.setAttribute('aria-hidden', 'true');
    save.type = 'submit';
    save.setAttribute('aria-label', 'שמירת מחיר עבור ' + consultant.label);
    remove.type = 'button';
    remove.setAttribute('aria-label', 'הסרת ' + consultant.label + ' מהמחירון');
    status.id = input.id + '-status';
    status.setAttribute('role', 'status');

    function lock(locked) {
      busy = locked;
      input.readOnly = locked;
      save.disabled = locked;
      remove.disabled = locked;
    }

    function removeRow(message, kind) {
      var neighbor = item.nextElementSibling || item.previousElementSibling;
      var moveFocus = item.contains(document.activeElement) || document.activeElement === document.body;
      item.remove();
      rows.delete(consultant.id);
      empty.hidden = rows.size > 0;
      setStatus(listStatus, message, kind);
      if (moveFocus && !panel.hidden) { (neighbor ? neighbor.querySelector('.gmp-remove') : addName).focus(); }
    }

    function showRowError(failure, message) {
      if (failure && failure.status === 404 && failure.message === 'consultant_not_found') {
        removeRow(consultant.label + ' כבר לא מופיע במחירון.', 'error');
      } else if (!rejectAccess(failure)) {
        setStatus(status, message, 'error');
      }
    }

    input.addEventListener('input', function () {
      input.removeAttribute('aria-invalid');
      setStatus(status, '');
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (busy || panel.hidden) { return; }
      var amount = fromShekels(input.value);
      if (amount === null) {
        input.setAttribute('aria-invalid', 'true');
        setStatus(status, 'יש להזין מחיר תקין מ־0 ₪, עם עד שתי ספרות אחרי הנקודה.', 'error');
        input.focus();
        return;
      }

      input.removeAttribute('aria-invalid');
      lock(true);
      setStatus(status, 'שומר מחיר…');

      api.save(consultant.id, amount).then(function (result) {
        if (!result || result.consultant !== consultant.id || result.agorot !== amount) { throw new Error('invalid_price_response'); }
        input.value = toShekels(result.agorot);
        setStatus(status, 'המחיר נשמר.', 'success');
      }).catch(function (failure) {
        showRowError(failure, 'שמירת המחיר נכשלה. אפשר לנסות שוב.');
      }).finally(function () { lock(false); });
    });

    remove.addEventListener('click', function () {
      if (busy || panel.hidden || !window.confirm('להסיר את „' + consultant.label + '” מהמחירון שמוצג ללקוחות?')) { return; }
      lock(true);
      setStatus(status, 'מסיר מהמחירון…');

      api.remove(consultant.id).then(function (result) {
        if (!result || result.consultant !== consultant.id) { throw new Error('invalid_remove_response'); }
        removeRow(consultant.label + ' הוסר מהמחירון.', 'success');
      }).catch(function (failure) {
        showRowError(failure, 'ההסרה נכשלה. אפשר לנסות שוב.');
      }).finally(function () { lock(false); });
    });

    price.append(input, unit);
    actions.append(save, remove);
    form.append(label, price, actions, status);
    item.append(form);
    return item;
  }

  function renderPrices(result) {
    var prices = result && result.prices;
    if (!result || !Array.isArray(result.consultants) || !prices || typeof prices !== 'object' || Array.isArray(prices)) {
      throw new Error('invalid_prices');
    }

    var nextRows = new Map();
    result.consultants.forEach(function (consultant) {
      if (!validConsultant(consultant) || nextRows.has(consultant.id) ||
          !Object.prototype.hasOwnProperty.call(prices, consultant.id) || !validAmount(prices[consultant.id])) {
        throw new Error('invalid_price');
      }
      nextRows.set(consultant.id, makeRow(consultant, prices[consultant.id]));
    });

    list.replaceChildren.apply(list, Array.from(nextRows.values()));
    rows = nextRows;
    empty.hidden = rows.size > 0;
  }

  function checkAccess() {
    var check = ++accessCheck;
    showState('loading', 'בודק הרשאות…');
    if (!api || typeof api.add !== 'function' || typeof api.remove !== 'function') {
      showState('error', 'רכיבי ניהול המחירון לא נטענו. יש לרענן את העמוד.');
      return;
    }

    store.currentEditor().then(function (profile) {
      if (check !== accessCheck) { return; }
      if (!profile) { window.location.replace(redirect); return; }
      if (profile.role !== 'admin' || profile.status !== 'approved') { showState('denied'); return; }
      if (loaded) { showState('prices'); return; }

      showState('loading', 'טוען את מחירון היועצים…');
      return api.list().then(function (result) {
        if (check !== accessCheck) { return; }
        renderPrices(result);
        loaded = true;
        showState('prices');
      });
    }).catch(function (failure) {
      if (check === accessCheck && !rejectAccess(failure)) { showState('error', 'טעינת המחירון נכשלה. אפשר לנסות שוב.'); }
    });
  }

  addName.addEventListener('input', function () {
    addName.removeAttribute('aria-invalid');
    setStatus(addStatus, '');
  });

  addForm.addEventListener('submit', function (event) {
    event.preventDefault();
    if (adding || panel.hidden) { return; }
    var label = addName.value.trim();
    if (!label || label.length > 80 || hiddenControls.test(label)) {
      addName.setAttribute('aria-invalid', 'true');
      setStatus(addStatus, 'יש להזין שם תקין באורך של עד 80 תווים.', 'error');
      addName.focus();
      return;
    }

    var id = pendingIds.get(label);
    if (!id) {
      try { id = newConsultantId(); } catch (failure) {
        setStatus(addStatus, 'לא ניתן ליצור מזהה ליועץ. יש לרענן את העמוד ולנסות שוב.', 'error');
        return;
      }
      pendingIds.set(label, id);
    }

    addName.removeAttribute('aria-invalid');
    adding = true;
    addName.readOnly = true;
    addButton.disabled = true;
    setStatus(addStatus, 'מוסיף למחירון…');
    api.add(id, label).then(function (result) {
      var consultant = result && result.consultant;
      if (!validConsultant(consultant) || consultant.id !== id || consultant.label !== label || !validAmount(result.agorot)) {
        throw new Error('invalid_add_response');
      }
      if (!rows.has(id)) {
        var row = makeRow(consultant, result.agorot);
        list.append(row);
        rows.set(id, row);
      }
      empty.hidden = true;
      pendingIds.delete(label);
      addName.value = '';
      setStatus(addStatus, consultant.label + ' נוסף למחירון.', 'success');
    }).catch(function (failure) {
      if (failure && failure.status === 409) {
        pendingIds.delete(label);
        setStatus(addStatus, 'המזהה שנוצר כבר בשימוש. אפשר לנסות שוב עם אותו שם.', 'error');
      } else if (!rejectAccess(failure)) {
        setStatus(addStatus, 'הוספת היועץ נכשלה. אפשר לנסות שוב.', 'error');
      }
    }).finally(function () {
      adding = false;
      addName.readOnly = false;
      addButton.disabled = false;
    });
  });

  get('gmpRetry').addEventListener('click', function () {
    if (!api || typeof api.add !== 'function' || typeof api.remove !== 'function') { window.location.reload(); return; }
    checkAccess();
  });
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) { checkAccess(); }
  });
  checkAccess();
})();
