(function (root) {
  'use strict';

  var consultants = [
    { id: 'consultant', label: 'יועץ/ת בנייה' },
    { id: 'engineer', label: 'מהנדס/ת' },
    { id: 'inspector', label: 'מפקח/ת' },
    { id: 'architect', label: 'אדריכל/ת' },
    { id: 'interior', label: 'מעצב/ת פנים' },
    { id: 'waterproofing', label: 'יועץ איטום' },
    { id: 'electrical-communications', label: 'יועץ חשמל ותקשורת' },
    { id: 'plumbing-sewer', label: 'יועץ אינסטלציה וביוב' },
    { id: 'work-at-height', label: 'יועץ עבודות גובה' },
    { id: 'drywall-decoration', label: 'יועץ גבס ודקורציה' },
    { id: 'landscaping', label: 'יועץ גננות ופיתוח סביבתי' },
    { id: 'roofing-pergolas', label: 'יועץ גגות רעפים ופרגולות' },
    { id: 'sandblasting-spraying', label: 'יועץ ניקוי חול והתזות' },
    { id: 'infrastructure-development', label: 'יועץ תשתיות ופיתוח' },
    { id: 'asphalt-roads', label: 'יועץ אספלט וכבישים' },
    { id: 'renovation-property-improvement', label: 'יועץ שיפוצים והשבחת נכסים' },
    { id: 'building-rehabilitation', label: 'יועץ שיקום מבנים' },
    { id: 'building-construction-assembly', label: 'יועץ בניה והרכבת מבנים' }
  ];

  var catalog = { CONSULTANTS: consultants };
  if (typeof module === 'object' && module.exports) { module.exports = catalog; }
  else { root.GMConsultantPrices = catalog; }
})(typeof window === 'object' ? window : null);
