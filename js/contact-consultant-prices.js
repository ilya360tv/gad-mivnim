(function () {
  'use strict';

  var select = document.getElementById('contactServiceType');
  var amount = document.getElementById('contactServicePriceAmount');
  var error = document.getElementById('contactServicePriceError');
  var retry = document.getElementById('contactServicePriceRetry');
  var empty = document.getElementById('contactServiceTypesEmpty');
  if (!select || !amount || !error || !retry || !empty) { return; }
  var demoAmount = document.getElementById('contactPaymentDemoAmount');
  var demoButton = document.getElementById('contactPaymentDemoButton');
  var demoHint = document.getElementById('contactPaymentDemoHint');
  var demoStatus = document.getElementById('contactPaymentDemoStatus');

  var prices = null;
  var loading = false;
  var number = new Intl.NumberFormat('he-IL');
  var placeholder = select.options[0];
  var translations = new Map();
  Array.prototype.forEach.call(select.options, function (option) {
    if (option.value) { translations.set(option.value, option.getAttribute('data-i18n')); }
  });

  function readCatalog(data) {
    if (!data || !Array.isArray(data.consultants) || !data.prices ||
        typeof data.prices !== 'object' || Array.isArray(data.prices)) { throw new Error('catalog_unavailable'); }

    var active = new Map();
    data.consultants.forEach(function (entry) {
      if (!entry || typeof entry.id !== 'string' || !/^[a-z][a-z0-9-]{0,79}$/.test(entry.id) ||
          active.has(entry.id) || typeof entry.label !== 'string' || !entry.label.trim() ||
          !Object.prototype.hasOwnProperty.call(data.prices, entry.id)) { throw new Error('catalog_unavailable'); }
      var price = data.prices[entry.id];
      if (!Number.isSafeInteger(price) || price < 0) { throw new Error('catalog_unavailable'); }
      active.set(entry.id, price);
    });
    return active;
  }

  function updateOptions(entries) {
    var selected = select.value;
    var options = entries.map(function (entry) {
      var option = document.createElement('option');
      var key = entry.renamed === true ? null : translations.get(entry.id);
      option.value = entry.id;
      option.textContent = key && typeof window.gmT === 'function' ? window.gmT(key, entry.label) : entry.label;
      if (key) { option.setAttribute('data-i18n', key); }
      return option;
    });
    select.replaceChildren.apply(select, [placeholder].concat(options));
    select.value = prices.has(selected) ? selected : '';
    select.disabled = !options.length;
    empty.hidden = !!options.length;
  }

  function formatPrice(agorot) {
    var whole = number.format(Math.floor(agorot / 100));
    var fraction = agorot % 100;
    return whole + (fraction ? '.' + String(fraction).padStart(2, '0') : '') + ' ₪';
  }

  function render() {
    var agorot = !select.disabled && prices ? prices.get(select.value) : undefined;
    var price = Number.isSafeInteger(agorot) && agorot >= 0 ? formatPrice(agorot) : '';
    var allZero = !select.disabled && !select.value && prices && prices.size &&
      Array.from(prices.values()).every(function (amount) { return amount === 0; });
    amount.textContent = price || (allZero ? '0 ₪' : '—');

    if (demoAmount && demoButton && demoHint && demoStatus) {
      demoAmount.textContent = price || '—';
      demoButton.disabled = !price;
      demoHint.hidden = !!price;
      demoStatus.hidden = true;
    }
  }

  function requestCatalog() {
    return fetch('/api/upload-url?view=consultant-prices', { credentials: 'omit' }).then(function (response) {
      if (!response.ok) {
        var failure = new Error('catalog_unavailable');
        failure.status = response.status;
        throw failure;
      }
      return response.json();
    });
  }

  function load(focusOnSuccess) {
    if (loading) { return; }
    loading = true;
    select.disabled = true;
    select.setAttribute('aria-busy', 'true');
    render();
    error.hidden = true;
    retry.hidden = true;
    empty.hidden = true;
    requestCatalog().catch(function (failure) {
      if (failure.status && failure.status < 500) { throw failure; }
      return new Promise(function (resolve) { window.setTimeout(resolve, 500); }).then(requestCatalog);
    }).then(function (data) {
      prices = readCatalog(data);
      updateOptions(data.consultants);
      render();
      if (focusOnSuccess && !select.disabled) { select.focus(); }
    }).catch(function () {
      prices = null;
      render();
      error.hidden = false;
      retry.hidden = false;
      if (focusOnSuccess) { retry.focus(); }
    }).finally(function () {
      loading = false;
      select.removeAttribute('aria-busy');
    });
  }

  if (demoButton && demoStatus) {
    demoButton.addEventListener('click', function () {
      if (!demoButton.disabled) { demoStatus.hidden = false; }
    });
  }

  select.addEventListener('change', render);
  retry.addEventListener('click', function () { load(true); });
  window.addEventListener('pageshow', function (event) { if (event.persisted) { load(); } });
  load();
})();
