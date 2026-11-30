/* ==========================================================================
   GAD MIVNIM — מחירי ביקור / ייעוץ בבית הלקוח
   המקום היחיד שבו ממלאים מחיר: שימו מספר בשקלים לשעת ביקור, למשל 450.
   השאירו '' (מחרוזת ריקה) כדי להציג את המקום השמור ₪ ___.
   ========================================================================== */
window.GM_VISIT_PRICES = {
  design: '',       // יועץ בנייה ועיצובים
  engineering: '',  // יועץ הנדסה וקונסטרוקציה
  supervisor: ''    // מפקח בנייה
};

(function () {
  'use strict';
  function textFor(value) {
    var empty = value === '' || value == null || value === false;
    var t = window.gmT;
    if (empty) {
      return t ? t('pr_price_ph', '₪ ___ לשעת ביקור') : '₪ ___ לשעת ביקור';
    }
    var filled = t ? t('pr_price', '₪ {n} לשעת ביקור') : '₪ {n} לשעת ביקור';
    return filled.replace('{n}', String(value));
  }
  function decorateBlank(s) {
    return String(s).replace('___', '<span class="pr-price-blank">___</span>');
  }
  function apply() {
    var map = window.GM_VISIT_PRICES || {};
    document.querySelectorAll('#pricing [data-price-key]').forEach(function (card) {
      var el = card.querySelector('.plan-price');
      if (!el) { return; }
      var key = card.getAttribute('data-price-key');
      var raw = map[key];
      var empty = raw === '' || raw == null || raw === false;
      el.classList.toggle('is-placeholder', empty);
      if (empty) { el.innerHTML = decorateBlank(textFor(raw)); }
      else { el.textContent = textFor(raw); }
    });
  }
  window.gmApplyVisitPrices = apply;
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', apply); }
  else { apply(); }
  if (window.MutationObserver) {
    new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
})();
