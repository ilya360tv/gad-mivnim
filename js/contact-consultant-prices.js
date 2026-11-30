(function () {
  'use strict';

  var select = document.getElementById('contactServiceType');
  var amount = document.getElementById('contactServicePriceAmount');
  var error = document.getElementById('contactServicePriceError');
  if (!select || !amount || !error) { return; }

  var prices = null;
  var loading = false;
  var number = new Intl.NumberFormat('he-IL');

  function render() {
    if (!prices) { amount.textContent = '—'; return; }
    if (!select.value) {
      var hasPrices = Object.values(prices).some(function (price) { return price > 0; });
      amount.textContent = hasPrices ? '—' : '0 ₪';
      return;
    }

    var agorot = prices[select.value];
    if (!Number.isSafeInteger(agorot) || agorot < 0) { amount.textContent = '—'; return; }
    var whole = number.format(Math.floor(agorot / 100));
    var fraction = agorot % 100;
    amount.textContent = whole + (fraction ? '.' + String(fraction).padStart(2, '0') : '') + ' ₪';
  }

  function load() {
    if (loading) { return; }
    loading = true;
    error.hidden = true;
    fetch('/api/upload-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'consultant-prices-list' })
    }).then(function (response) {
      if (!response.ok) { throw new Error('price_unavailable'); }
      return response.json();
    }).then(function (data) {
      var knownOptions = Array.prototype.filter.call(select.options, function (option) { return option.value; });
      if (!data || !data.prices || knownOptions.some(function (option) {
        var price = data.prices[option.value];
        return !Number.isSafeInteger(price) || price < 0;
      })) { throw new Error('price_unavailable'); }
      prices = data.prices;
      render();
    }).catch(function () {
      prices = null;
      render();
      error.hidden = false;
    }).finally(function () { loading = false; });
  }

  select.addEventListener('change', function () {
    render();
    if (!prices) { load(); }
  });
  window.addEventListener('pageshow', function (event) { if (event.persisted) { load(); } });
  load();
})();
