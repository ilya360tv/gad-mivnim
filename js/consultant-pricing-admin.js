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
  var orderBar = get('gmpOrderBar');
  var orderSave = get('gmpOrderSave');
  var orderStatus = get('gmpOrderStatus');
  var orderHint = orderStatus.textContent;
  var addForm = get('gmpAddForm');
  var addName = get('gmpAddName');
  var addButton = get('gmpAddButton');
  var addStatus = get('gmpAddStatus');
  var rows = new Map();
  var pendingIds = new Map();
  var savedOrder = [];
  var redirect = 'manage.html?next=consultant-pricing.html';
  var hiddenControls = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/;
  var adding = false;
  var removing = 0;
  var orderSaving = false;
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

  function validLabel(label) {
    return typeof label === 'string' && label.trim().length > 0 && label.length <= 80 && !hiddenControls.test(label);
  }

  function validConsultant(consultant) {
    return consultant && typeof consultant.id === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(consultant.id) &&
      validLabel(consultant.label);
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

  function currentOrder() {
    return Array.from(list.children, function (item) { return item.dataset.id; });
  }

  function sameOrder(first, second) {
    return Array.isArray(second) && first.length === second.length && first.every(function (id, i) { return id === second[i]; });
  }

  function syncOrderControls() {
    var order = currentOrder();
    var dirty = !sameOrder(order, savedOrder);
    orderBar.hidden = order.length < 2;
    orderSave.disabled = orderSaving || adding || removing > 0 || !dirty || order.length < 2;
    addButton.disabled = adding || orderSaving;
    order.forEach(function (id, index) { rows.get(id).setPosition(index + 1, order.length); });
    if (!dirty && orderStatus.dataset.kind === 'dirty') { setStatus(orderStatus, orderHint); }
    return dirty;
  }

  function movePosition(item, position) {
    var target = list.children[Number(position.value) - 1];
    if (!target || target === item) { return; }
    var focused = document.activeElement === position;
    var items = Array.from(list.children);
    list.insertBefore(item, items.indexOf(item) < items.indexOf(target) ? target.nextElementSibling : target);
    if (syncOrderControls()) { setStatus(orderStatus, 'יש שינויים בסדר שטרם נשמרו.', 'dirty'); }
    if (focused) { position.focus(); }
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
    var nameField = node('div', 'adm-field gmp-name');
    var nameLabel = node('label', '', 'שם לתצוגה');
    var name = node('input', 'adm-input');
    var priceField = node('div', 'adm-field');
    var priceLabel = node('label', '', 'מחיר בשקלים');
    var price = node('div', 'gmp-price');
    var input = node('input', 'adm-input');
    var unit = node('span', '', '₪');
    var positionField = node('div', 'adm-field gmp-position');
    var positionLabel = node('label', '', 'מיקום');
    var position = node('select', 'adm-input');
    var actions = node('div', 'gmp-actions');
    var save = node('button', 'adm-btn adm-btn-primary', 'שמירה');
    var remove = node('button', 'adm-btn adm-btn-danger gmp-remove', 'הסרה');
    var status = node('p', 'gmp-status');
    var busy = false;
    var savedLabel = consultant.label;
    var savedAmount = agorot;

    form.noValidate = true;
    item.dataset.id = consultant.id;
    name.id = 'gmp-name-' + consultant.id;
    name.type = 'text';
    name.required = true;
    name.maxLength = 80;
    name.autocomplete = 'off';
    name.dir = 'auto';
    name.value = savedLabel;
    nameLabel.htmlFor = name.id;
    input.id = 'gmp-price-' + consultant.id;
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.dir = 'ltr';
    input.value = toShekels(savedAmount);
    input.setAttribute('aria-describedby', input.id + '-status');
    name.setAttribute('aria-describedby', input.id + '-status');
    priceLabel.htmlFor = input.id;
    position.id = 'gmp-position-' + consultant.id;
    positionLabel.htmlFor = position.id;
    unit.setAttribute('aria-hidden', 'true');
    save.type = 'submit';
    remove.type = 'button';
    status.id = input.id + '-status';
    status.setAttribute('role', 'status');

    function updateLabels() {
      name.setAttribute('aria-label', 'שם לתצוגה עבור ' + savedLabel);
      input.setAttribute('aria-label', 'מחיר בשקלים עבור ' + savedLabel);
      position.setAttribute('aria-label', 'מיקום ברשימה עבור ' + savedLabel);
      save.setAttribute('aria-label', 'שמירה של ' + savedLabel);
      remove.setAttribute('aria-label', 'הסרה של ' + savedLabel + ' מהמחירון');
    }

    function setPosition(index, count) {
      if (position.options.length !== count) {
        var options = [];
        for (var i = 1; i <= count; i++) {
          var suffix = count > 1 && i === 1 ? ' · ראשון' : count > 1 && i === count ? ' · אחרון' : '';
          var option = node('option', '', String(i) + suffix);
          option.value = String(i);
          options.push(option);
        }
        position.replaceChildren.apply(position, options);
      }
      position.value = String(index);
      position.disabled = busy || orderSaving || count < 2;
      remove.disabled = busy || orderSaving;
    }

    function lock(locked) {
      busy = locked;
      name.readOnly = locked;
      input.readOnly = locked;
      save.disabled = locked;
      syncOrderControls();
    }

    function updateSaved(label, amount) {
      if (busy) { return; }
      if (name.value.trim() === savedLabel) { name.value = label; }
      if (fromShekels(input.value) === savedAmount) { input.value = toShekels(amount); }
      savedLabel = label;
      savedAmount = amount;
      updateLabels();
    }

    function removeRow(message, kind) {
      var neighbor = item.nextElementSibling || item.previousElementSibling;
      var moveFocus = item.contains(document.activeElement) || document.activeElement === document.body;
      item.remove();
      rows.delete(consultant.id);
      savedOrder = savedOrder.filter(function (id) { return id !== consultant.id; });
      empty.hidden = rows.size > 0;
      syncOrderControls();
      setStatus(listStatus, message, kind);
      if (moveFocus && !panel.hidden) { (neighbor ? neighbor.querySelector('.gmp-remove') : addName).focus(); }
    }

    function showRowError(failure, message) {
      if (failure && failure.status === 404 && failure.message === 'consultant_not_found') {
        removeRow(savedLabel + ' כבר לא מופיע במחירון.', 'error');
      } else if (!rejectAccess(failure)) {
        setStatus(status, message, 'error');
      }
    }

    [name, input].forEach(function (field) {
      field.addEventListener('input', function () {
        field.removeAttribute('aria-invalid');
        setStatus(status, '');
      });
    });

    position.addEventListener('change', function () {
      if (!position.disabled && !panel.hidden) { movePosition(item, position); }
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (busy || panel.hidden) { return; }
      var label = name.value.trim();
      if (!validLabel(label)) {
        name.setAttribute('aria-invalid', 'true');
        setStatus(status, 'יש להזין שם תקין באורך של עד 80 תווים.', 'error');
        name.focus();
        return;
      }
      var amount = fromShekels(input.value);
      if (amount === null) {
        input.setAttribute('aria-invalid', 'true');
        setStatus(status, 'יש להזין מחיר תקין מ־0 ₪, עם עד שתי ספרות אחרי הנקודה.', 'error');
        input.focus();
        return;
      }

      name.removeAttribute('aria-invalid');
      input.removeAttribute('aria-invalid');
      lock(true);
      setStatus(status, 'שומר שם ומחיר…');

      api.save(consultant.id, amount, label).then(function (result) {
        if (!result || result.consultant !== consultant.id || result.agorot !== amount || result.label !== label) {
          throw new Error('invalid_price_response');
        }
        savedLabel = result.label;
        savedAmount = result.agorot;
        name.value = savedLabel;
        input.value = toShekels(savedAmount);
        updateLabels();
        setStatus(status, 'השם והמחיר נשמרו.', 'success');
      }).catch(function (failure) {
        showRowError(failure, 'שמירת השם והמחיר נכשלה. אפשר לנסות שוב.');
      }).finally(function () { lock(false); });
    });

    remove.addEventListener('click', function () {
      if (busy || orderSaving || panel.hidden || !window.confirm('להסיר את „' + savedLabel + '” מהמחירון שמוצג ללקוחות?')) { return; }
      removing++;
      lock(true);
      setStatus(status, 'מסיר מהמחירון…');

      api.remove(consultant.id).then(function (result) {
        if (!result || result.consultant !== consultant.id) { throw new Error('invalid_remove_response'); }
        removeRow(savedLabel + ' הוסר מהמחירון.', 'success');
      }).catch(function (failure) {
        showRowError(failure, 'ההסרה נכשלה. אפשר לנסות שוב.');
      }).finally(function () { removing--; lock(false); });
    });

    nameField.append(nameLabel, name);
    price.append(input, unit);
    priceField.append(priceLabel, price);
    positionField.append(positionLabel, position);
    actions.append(save, remove);
    form.append(nameField, priceField, positionField, actions, status);
    item.append(form);
    updateLabels();
    return { item: item, setPosition: setPosition, updateSaved: updateSaved };
  }

  function readPrices(result) {
    var prices = result && result.prices;
    if (!result || !Array.isArray(result.consultants) || !prices || typeof prices !== 'object' || Array.isArray(prices)) {
      throw new Error('invalid_prices');
    }

    var entries = new Map();
    result.consultants.forEach(function (consultant) {
      if (!validConsultant(consultant) || entries.has(consultant.id) ||
          !Object.prototype.hasOwnProperty.call(prices, consultant.id) || !validAmount(prices[consultant.id])) {
        throw new Error('invalid_price');
      }
      entries.set(consultant.id, { consultant: consultant, agorot: prices[consultant.id] });
    });
    return entries;
  }

  function renderPrices(result) {
    var next = readPrices(result);
    next.forEach(function (entry, id) {
      var row = makeRow(entry.consultant, entry.agorot);
      rows.set(id, row);
      list.append(row.item);
    });
    savedOrder = Array.from(next.keys());
    empty.hidden = rows.size > 0;
    syncOrderControls();
  }

  function refreshOrder(result) {
    var next = readPrices(result);
    var order = currentOrder().filter(function (id) { return next.has(id); });
    var focused = document.activeElement;
    rows.forEach(function (row, id) {
      if (!next.has(id)) { row.item.remove(); rows.delete(id); }
    });
    next.forEach(function (entry, id) {
      if (rows.has(id)) {
        rows.get(id).updateSaved(entry.consultant.label, entry.agorot);
      } else {
        rows.set(id, makeRow(entry.consultant, entry.agorot));
        order.push(id);
      }
    });
    order.forEach(function (id, index) {
      var item = rows.get(id).item;
      if (item !== list.children[index]) { list.insertBefore(item, list.children[index] || null); }
    });
    if (list.contains(focused) && document.activeElement !== focused) { focused.focus(); }
    savedOrder = Array.from(next.keys());
    empty.hidden = rows.size > 0;
    return syncOrderControls();
  }

  function hasPricingApi() {
    return api && typeof api.add === 'function' && typeof api.remove === 'function' && typeof api.order === 'function';
  }

  function checkAccess() {
    var check = ++accessCheck;
    showState('loading', 'בודק הרשאות…');
    if (!hasPricingApi()) {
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
    if (adding || orderSaving || panel.hidden) { return; }
    var label = addName.value.trim();
    if (!validLabel(label)) {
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
    syncOrderControls();
    setStatus(addStatus, 'מוסיף למחירון…');
    api.add(id, label).then(function (result) {
      var consultant = result && result.consultant;
      if (!validConsultant(consultant) || consultant.id !== id || !validAmount(result.agorot)) {
        throw new Error('invalid_add_response');
      }
      if (!rows.has(id)) {
        var row = makeRow(consultant, result.agorot);
        list.append(row.item);
        rows.set(id, row);
        savedOrder.push(id);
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
      syncOrderControls();
    });
  });

  orderSave.addEventListener('click', function () {
    if (panel.hidden || orderSave.disabled) { return; }
    var submitted = currentOrder();
    orderSaving = true;
    syncOrderControls();
    setStatus(orderStatus, 'שומר סדר…');

    api.order(submitted).then(function (result) {
      if (!result || !sameOrder(submitted, result.order)) { throw new Error('invalid_order_response'); }
      savedOrder = result.order.filter(function (id) { return rows.has(id); });
      setStatus(orderStatus, 'הסדר נשמר.', 'success');
    }).catch(function (failure) {
      if (failure && failure.status === 409) {
        return api.list().then(function (result) {
          var dirty = refreshOrder(result);
          var message = dirty ? 'הרשימה השתנתה. בדקו את המיקומים ושמרו שוב.' : 'הרשימה עודכנה והסדר הנוכחי כבר שמור.';
          setStatus(orderBar.hidden ? listStatus : orderStatus, message, dirty ? 'dirty' : 'success');
        });
      }
      throw failure;
    }).catch(function (failure) {
      if (!rejectAccess(failure)) {
        setStatus(orderStatus, 'שמירת הסדר נכשלה. אפשר לנסות שוב.', 'error');
      }
    }).finally(function () {
      orderSaving = false;
      syncOrderControls();
    });
  });

  get('gmpRetry').addEventListener('click', function () {
    if (!hasPricingApi()) { window.location.reload(); return; }
    checkAccess();
  });
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) { checkAccess(); }
  });
  checkAccess();
})();
