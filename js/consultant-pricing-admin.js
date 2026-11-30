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
  var orderToggle = get('gmpOrderToggle');
  var orderBar = get('gmpOrderBar');
  var orderSave = get('gmpOrderSave');
  var orderCancel = get('gmpOrderCancel');
  var orderStatus = get('gmpOrderStatus');
  var orderHint = orderStatus.textContent;
  var addToggle = get('gmpAddToggle');
  var addForm = get('gmpAddForm');
  var addName = get('gmpAddName');
  var addButton = get('gmpAddButton');
  var addCancel = get('gmpAddCancel');
  var addStatus = get('gmpAddStatus');
  var rows = new Map();
  var pendingIds = new Map();
  var savedOrder = [];
  var redirect = 'manage.html?next=consultant-pricing.html';
  var hiddenControls = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/;
  var adding = false;
  var removing = 0;
  var editingId = null;
  var ordering = false;
  var orderSaving = false;
  var dragging = null;
  var dropTarget = null;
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

  function mutationError(failure, fallback) {
    if (failure && failure.status === 401) { return 'פג תוקף ההתחברות. השינויים עדיין בשדות וניתן להעתיק אותם לפני התחברות מחדש.'; }
    if (failure && failure.status === 403) { return 'אין לחשבון הזה הרשאה לבצע את הפעולה. השינויים עדיין בשדות.'; }
    return fallback;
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

  function positionRows(order) {
    order.forEach(function (id, index) {
      var item = rows.get(id).item;
      if (item !== list.children[index]) { list.insertBefore(item, list.children[index] || null); }
    });
  }

  function showEditor(id, restoreFocus) {
    var previous = rows.get(editingId);
    editingId = id;
    if (previous) {
      previous.setEditing(false);
      if (restoreFocus && !panel.hidden) { previous.edit.focus(); }
    }
    var next = rows.get(id);
    if (next) { next.setEditing(true); }
  }

  function setAddOpen(open) {
    addForm.hidden = !open;
    addToggle.setAttribute('aria-expanded', String(open));
  }

  function exitOrdering() {
    ordering = false;
    stopDrag();
    syncOrderControls();
    if (!panel.hidden) { (orderToggle.hidden ? addToggle : orderToggle).focus(); }
  }

  function syncOrderControls() {
    var order = currentOrder();
    var dirty = !sameOrder(order, savedOrder);
    panel.classList.toggle('gmp-ordering', ordering);
    orderToggle.hidden = ordering || order.length < 2;
    orderToggle.disabled = adding || removing > 0;
    orderToggle.setAttribute('aria-expanded', String(ordering));
    orderBar.hidden = !ordering;
    orderSave.disabled = !ordering || orderSaving || adding || removing > 0 || !dirty || order.length < 2;
    orderCancel.disabled = orderSaving;
    addToggle.hidden = ordering;
    addToggle.disabled = adding;
    addButton.disabled = adding || orderSaving;
    addCancel.disabled = adding;
    order.forEach(function (id, index) { rows.get(id).setPosition(index + 1, order.length); });
    return dirty;
  }

  function moveRow(item, before) {
    if (item === before || item.nextElementSibling === before) { return; }
    list.insertBefore(item, before);
    var dirty = syncOrderControls();
    var row = rows.get(item.dataset.id);
    var index = currentOrder().indexOf(item.dataset.id) + 1;
    var message = row.displayName() + ' במיקום ' + index + ' מתוך ' + list.children.length + '.';
    setStatus(orderStatus, dirty ? message + ' יש לשמור את הסדר.' : message, dirty ? 'dirty' : '');
  }

  function clearDropTarget() {
    if (dropTarget) { dropTarget.classList.remove('gmp-drop-before', 'gmp-drop-after'); }
    dropTarget = null;
  }

  function stopDrag() {
    clearDropTarget();
    if (dragging) { dragging.classList.remove('gmp-dragging'); }
    dragging = null;
  }

  function canDrop(target) {
    return ordering && !orderSaving && !panel.hidden && dragging && dragging !== target && dragging.parentNode === list;
  }

  function dropAfter(target, pointerY) {
    var bounds = target.getBoundingClientRect();
    return pointerY >= bounds.top + bounds.height / 2;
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
    var summary = node('div', 'gmp-summary');
    var summaryName = node('span', 'gmp-summary-name');
    var summaryPrice = node('span', 'gmp-summary-price');
    var edit = node('button', 'adm-btn adm-btn-ghost gmp-edit', 'עריכה');
    var form = node('form', 'gmp-row');
    var nameField = node('div', 'adm-field gmp-name');
    var nameLabel = node('label', '', 'שם לתצוגה');
    var name = node('input', 'adm-input');
    var priceField = node('div', 'adm-field');
    var priceLabel = node('label', '', 'מחיר בשקלים');
    var price = node('div', 'gmp-price');
    var input = node('input', 'adm-input');
    var unit = node('span', '', '₪');
    var reorder = node('div', 'gmp-reorder-controls');
    var dragHandle = node('span', 'gmp-drag-handle', '⠿');
    var up = node('button', 'adm-btn adm-btn-ghost gmp-move', '↑');
    var down = node('button', 'adm-btn adm-btn-ghost gmp-move', '↓');
    var actions = node('div', 'gmp-actions');
    var save = node('button', 'adm-btn adm-btn-primary', 'שמירה');
    var cancel = node('button', 'adm-btn adm-btn-ghost', 'ביטול');
    var remove = node('button', 'adm-btn adm-btn-danger gmp-remove', 'הסרה');
    var status = node('p', 'gmp-status');
    var busy = false;
    var savedLabel = consultant.label;
    var savedAmount = agorot;

    form.id = 'gmp-edit-' + consultant.id;
    form.noValidate = true;
    form.hidden = true;
    item.dataset.id = consultant.id;
    summaryName.dir = 'auto';
    summaryPrice.dir = 'ltr';
    edit.type = 'button';
    edit.setAttribute('aria-controls', form.id);
    edit.setAttribute('aria-expanded', 'false');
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
    dragHandle.setAttribute('aria-hidden', 'true');
    up.type = 'button';
    down.type = 'button';
    unit.setAttribute('aria-hidden', 'true');
    save.type = 'submit';
    cancel.type = 'button';
    remove.type = 'button';
    status.id = input.id + '-status';
    status.setAttribute('role', 'status');

    function updateLabels() {
      summaryName.textContent = savedLabel;
      summaryPrice.textContent = toShekels(savedAmount) + ' ₪';
      edit.setAttribute('aria-label', 'עריכה של ' + savedLabel);
      name.setAttribute('aria-label', 'שם לתצוגה עבור ' + savedLabel);
      input.setAttribute('aria-label', 'מחיר בשקלים עבור ' + savedLabel);
      dragHandle.title = 'גרירה של ' + savedLabel;
      up.setAttribute('aria-label', 'העברת ' + savedLabel + ' למעלה');
      down.setAttribute('aria-label', 'העברת ' + savedLabel + ' למטה');
      save.setAttribute('aria-label', 'שמירה של ' + savedLabel);
      remove.setAttribute('aria-label', 'הסרה של ' + savedLabel + ' מהמחירון');
    }

    function setEditing(active) {
      form.hidden = !active;
      edit.hidden = active || ordering;
      edit.setAttribute('aria-expanded', String(active));
      if (active && !panel.hidden) { name.focus(); }
    }

    function setPosition(index, count) {
      var enabled = ordering && !busy && !orderSaving && count > 1;
      reorder.hidden = !ordering;
      summaryPrice.hidden = ordering;
      dragHandle.draggable = enabled;
      up.disabled = !enabled || index <= 1;
      down.disabled = !enabled || index >= count;
      edit.hidden = ordering || !form.hidden;
      remove.disabled = busy || orderSaving;
    }

    function focusOrder(preferred) {
      (preferred && !preferred.disabled ? preferred : !up.disabled ? up : !down.disabled ? down : orderCancel).focus();
    }

    function stepRow(button, downward) {
      if (button.disabled || panel.hidden) { return; }
      var neighbor = downward ? item.nextElementSibling : item.previousElementSibling;
      if (!neighbor) { return; }
      var focused = document.activeElement === button;
      moveRow(item, downward ? neighbor.nextElementSibling : neighbor);
      if (focused) { focusOrder(button); }
    }

    function lock(locked) {
      busy = locked;
      name.readOnly = locked;
      input.readOnly = locked;
      save.disabled = locked;
      cancel.disabled = locked;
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
      if (editingId === consultant.id) { editingId = null; }
      rows.delete(consultant.id);
      savedOrder = savedOrder.filter(function (id) { return id !== consultant.id; });
      empty.hidden = rows.size > 0;
      syncOrderControls();
      setStatus(listStatus, message, kind);
      if (moveFocus && !panel.hidden) {
        var adjacent = neighbor && rows.get(neighbor.dataset.id);
        if (ordering && adjacent) { adjacent.focusOrder(); }
        else { (ordering ? orderCancel : adjacent ? adjacent.edit : addToggle).focus(); }
      }
    }

    function showRowError(failure, message) {
      if (failure && failure.status === 404 && failure.message === 'consultant_not_found') {
        removeRow(savedLabel + ' כבר לא מופיע במחירון.', 'error');
      } else {
        setStatus(form.hidden ? listStatus : status, mutationError(failure, message), 'error');
      }
    }

    edit.addEventListener('click', function () {
      if (panel.hidden || ordering) { return; }
      setAddOpen(false);
      showEditor(consultant.id, false);
    });

    cancel.addEventListener('click', function () {
      if (busy) { return; }
      name.value = savedLabel;
      input.value = toShekels(savedAmount);
      name.removeAttribute('aria-invalid');
      input.removeAttribute('aria-invalid');
      setStatus(status, '');
      showEditor(null, true);
    });

    [name, input].forEach(function (field) {
      field.addEventListener('input', function () {
        field.removeAttribute('aria-invalid');
        setStatus(status, '');
      });
    });

    up.addEventListener('click', function () { stepRow(up, false); });
    down.addEventListener('click', function () { stepRow(down, true); });

    dragHandle.addEventListener('dragstart', function (event) {
      if (!dragHandle.draggable || panel.hidden || !event.dataTransfer) { event.preventDefault(); return; }
      stopDrag();
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', consultant.id);
      dragging = item;
      item.classList.add('gmp-dragging');
    });

    dragHandle.addEventListener('dragend', stopDrag);

    item.addEventListener('dragover', function (event) {
      if (!canDrop(item)) { return; }
      event.preventDefault();
      if (event.dataTransfer) { event.dataTransfer.dropEffect = 'move'; }
      if (dropTarget !== item) { clearDropTarget(); dropTarget = item; }
      var after = dropAfter(item, event.clientY);
      item.classList.toggle('gmp-drop-before', !after);
      item.classList.toggle('gmp-drop-after', after);
    });

    item.addEventListener('dragleave', function (event) {
      if (dropTarget === item && !item.contains(event.relatedTarget)) { clearDropTarget(); }
    });

    item.addEventListener('drop', function (event) {
      if (!canDrop(item)) { return; }
      event.preventDefault();
      var source = dragging;
      var after = dropAfter(item, event.clientY);
      stopDrag();
      moveRow(source, after ? item.nextElementSibling : item);
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (busy || form.hidden || panel.hidden) { return; }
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
      var restoreSaveFocus = document.activeElement === save;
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
        setStatus(form.hidden ? listStatus : status, 'השם והמחיר נשמרו.', 'success');
      }).catch(function (failure) {
        showRowError(failure, 'שמירת השם והמחיר נכשלה. אפשר לנסות שוב.');
      }).finally(function () {
        lock(false);
        if (restoreSaveFocus && document.activeElement === document.body && !form.hidden && !panel.hidden) { save.focus(); }
      });
    });

    remove.addEventListener('click', function () {
      if (busy || form.hidden || orderSaving || panel.hidden || !window.confirm('להסיר את „' + savedLabel + '” מהמחירון שמוצג ללקוחות?')) { return; }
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
    reorder.append(dragHandle, up, down);
    actions.append(save, cancel, remove);
    form.append(nameField, priceField, actions, status);
    summary.append(summaryName, summaryPrice, edit, reorder);
    item.append(summary, form);
    updateLabels();
    return { item: item, edit: edit, focusOrder: focusOrder, displayName: function () { return savedLabel; },
      setEditing: setEditing, setPosition: setPosition, updateSaved: updateSaved };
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
      if (!next.has(id)) {
        row.item.remove();
        if (editingId === id) { editingId = null; }
        rows.delete(id);
      }
    });
    next.forEach(function (entry, id) {
      if (rows.has(id)) {
        rows.get(id).updateSaved(entry.consultant.label, entry.agorot);
      } else {
        rows.set(id, makeRow(entry.consultant, entry.agorot));
        order.push(id);
      }
    });
    positionRows(order);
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

  addToggle.addEventListener('click', function () {
    if (panel.hidden || ordering || adding) { return; }
    showEditor(null, false);
    setAddOpen(true);
    addName.focus();
  });

  addCancel.addEventListener('click', function () {
    if (adding) { return; }
    addName.value = '';
    addName.removeAttribute('aria-invalid');
    setStatus(addStatus, '');
    setAddOpen(false);
    addToggle.focus();
  });

  addName.addEventListener('input', function () {
    addName.removeAttribute('aria-invalid');
    setStatus(addStatus, '');
  });

  addForm.addEventListener('submit', function (event) {
    event.preventDefault();
    if (adding || ordering || addForm.hidden || panel.hidden) { return; }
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
    var restoreAddFocus = false;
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
      setStatus(addStatus, '');
      restoreAddFocus = !addForm.hidden;
      setAddOpen(false);
      setStatus(listStatus, consultant.label + ' נוסף למחירון.', 'success');
    }).catch(function (failure) {
      if (failure && failure.status === 409) {
        pendingIds.delete(label);
        setStatus(addForm.hidden ? listStatus : addStatus, 'המזהה שנוצר כבר בשימוש. אפשר לנסות שוב עם אותו שם.', 'error');
      } else {
        setStatus(addForm.hidden ? listStatus : addStatus, mutationError(failure, 'הוספת היועץ נכשלה. אפשר לנסות שוב.'), 'error');
      }
    }).finally(function () {
      adding = false;
      addName.readOnly = false;
      syncOrderControls();
      if (restoreAddFocus && !panel.hidden) { addToggle.focus(); }
    });
  });

  orderToggle.addEventListener('click', function () {
    if (panel.hidden || ordering || orderToggle.hidden || orderToggle.disabled) { return; }
    setAddOpen(false);
    showEditor(null, false);
    ordering = true;
    setStatus(orderStatus, orderHint);
    syncOrderControls();
    rows.get(currentOrder()[0]).focusOrder();
  });

  orderCancel.addEventListener('click', function () {
    if (!ordering || orderSaving || panel.hidden) { return; }
    positionRows(savedOrder);
    exitOrdering();
  });

  orderSave.addEventListener('click', function () {
    if (panel.hidden || orderSave.disabled) { return; }
    var submitted = currentOrder();
    var orderComplete = false;
    orderSaving = true;
    stopDrag();
    syncOrderControls();
    setStatus(orderStatus, 'שומר סדר…');

    api.order(submitted).then(function (result) {
      if (!result || !sameOrder(submitted, result.order)) { throw new Error('invalid_order_response'); }
      savedOrder = result.order.filter(function (id) { return rows.has(id); });
      setStatus(listStatus, 'הסדר נשמר.', 'success');
      orderComplete = true;
    }).catch(function (failure) {
      if (failure && failure.status === 409) {
        return api.list().then(function (result) {
          var dirty = refreshOrder(result);
          var message = dirty ? 'הרשימה השתנתה. בדקו את המיקומים ושמרו שוב.' : 'הרשימה עודכנה והסדר הנוכחי כבר שמור.';
          setStatus(dirty ? orderStatus : listStatus, message, dirty ? 'dirty' : 'success');
          orderComplete = !dirty;
        });
      }
      throw failure;
    }).catch(function (failure) {
      setStatus(orderStatus, mutationError(failure, 'שמירת הסדר נכשלה. אפשר לנסות שוב.'), 'error');
    }).finally(function () {
      orderSaving = false;
      if (orderComplete) { exitOrdering(); }
      else { syncOrderControls(); }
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
