/* ==========================================================================
   GAD MIVNIM — quotes.js: "מערכת הצעות מחיר" (quotes.html).
   הועבר מהמערכת הנפרדת gad-quotes: אותו עורך (שלבים 1–4 + הגדרות נוספות), אותו מסמך מודפס (תבנית ה-Word של החברה),
   אותם חישובים ואותה הדפסה / שמירה כ-PDF. ההבדלים: ההצעות נשמרות במסד (טבלה quotes, שמירה אוטומטית), הכניסה היא
   הכניסה המשותפת של אזור המנהלים, וההרשאה היא profiles.quotes_access (none / view / manage) — נאכפת במסד (RLS).
   הלוגו משותף לכל ההצעות (quote_settings). ייבוא חד-פעמי מהמערכת הישנה (מהענן שלה או מקובץ גיבוי).
   ========================================================================== */
(function () {
  'use strict';
  var store = window.dataStore;
  if (!store || !store.quotes) { return; }
  var API = store.quotes;
  var $ = function (id) { return document.getElementById(id); };
  var app = $('qApp'), listEl = $('qList'), editEl = $('qEdit');
  var access = { level: 'none', owner: false };
  var canEdit = function () { return access.level === 'manage'; };

  // המערכת הישנה (gad-quotes): ענן נפרד, פתוח לקריאה (מפתח ציבורי). רק לייבוא החד-פעמי.
  var OLD = { url: 'https://buzbhzcbyecfrszxwocg.supabase.co', key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ1emJoemNieWVjZnJzenh3b2NnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyNzM2MzMsImV4cCI6MjExMTg0OTYzM30.v99ACfHb2-CZ5AcojB6HgGdcq9kzfcv5IWfppcHd4lg' };

  var STATUS = { draft: 'טיוטה', sent: 'נשלחה', approved: 'אושרה', rejected: 'נדחתה' };

  /* ================= עזרים ================= */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }
  function round2(n) { return Math.round((+n || 0) * 100) / 100; }
  // תבנית Word "#,###.00": 0 -> ".00"
  function money(n) { n = round2(n); if (n === 0) { return '.00'; } return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function qtyFmt(n) { n = round2(n); if (n === 0) { return '.00'; } return n.toFixed(2); }
  function dmy(iso) { if (!iso) { return '00/00/2000'; } var p = String(iso).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function itemCode(ci, ii) { return pad2(ci + 1) + '.1.' + String((ii + 1) * 10).padStart(3, '0'); }
  function itemTotal(x) { return round2((+x.qty || 0) * (+x.price || 0)); }
  function chapterTotal(ch) { return round2((ch.items || []).reduce(function (s, x) { return s + itemTotal(x); }, 0)); }
  function totals(q) {
    var sub = round2(q.chapters.reduce(function (s, c) { return s + chapterTotal(c); }, 0));
    var vat = round2(sub * (+q.quote.vat || 0) / 100);
    return { sub: sub, vat: vat, total: round2(sub + vat) };
  }
  function lines(s) { return String(s || '').split('\n').filter(function (l) { return l.trim() !== ''; }); }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function shekel(n) { return '₪' + (+n || 0).toLocaleString('he-IL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function dateText(iso) { if (!iso) { return '—'; } var p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  var toastEl = $('admToast'), toastT;
  function toast(t) { toastEl.textContent = t; toastEl.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3200); }

  /* ================= ברירות מחדל (כמו במערכת הקודמת) ================= */
  var HEB_LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ', 'ק', 'ר', 'ש', 'ת'];
  var DEFAULT_NOTES = [
    'במידה וקיימים בשטח העבודה מפגעים אשר ידרשו טיפול מקדים לעבודה הנ"ל, המחיר ישתנה בתיאום עם מזמין העבודה (לקוח).',
    '❖ **על כל שינוי ו/או תוספת תתקבל הצעה/הזמנה בנפרד.**',
    'בסיום כל שלב עבודה, תתבצע מדידה וע"פ תוצאותיה יוגש החשבון לאותו שלב.',
    'בסיום העבודה יערך חשבון סופי אשר יכלול נתונים המתבססים על כל השינויים, תוספות, חישובי כמויות חומר ועבודות נוספות שבוצעו באתר.',
    'אחור בביצוע עבודה שלא תעלה על 10% מעבר למועדים הקבועים בין הצדדים להשלמת העבודה, לא תחשב כחריגה מלוח הזמנים המוסכם בין הצדדים.',
    'ימי שבתון, חג ומועד לא ימנו כימי עבודה לעניין לוח הזמנים.',
    'סגר בשטחי יהודה ושומרון הכולל מניעת כניסה משטחים אלה לישראל עד לפרק זמן של 14 ימים, לא ימנה כתקופת עבודה.',
    'אחור בתשלום מאת הלקוח, יגרור אחריו אחור בהשלמת העבודה ולוח הזמנים.',
    'לחברה שמורה הזכות להעביר את העבודה או חלקה לידי בעלי מקצוע אחרים אשר עובדים ומפוקחים על ידה. **למען הסר ספק מובהר כי בכל תנאי ובכל מצב לחברה אחריות בלעדית כלפי הלקוח על ביצוע העבודה.**',
    'הערות וההסכמות הקבועות בהצעת המחיר, תקפות להזמנת עבודה זו.'
  ].join('\n');
  var DEFAULT_PAY = [
    '25% מערך העבודה עם חתימת הזמנת העבודה.',
    '50% בהתאם לשלבי ביצוע העבודה בפועל והסיכום עם מזמין העבודה (לקוח).',
    '25% עם סיום העבודה וחישוב הכמויות הסופיות.'
  ].join('\n');
  function it(desc, unit, qty, price, actual) { return { desc: desc || '', unit: unit || '', qty: qty || 0, price: price || 0, actual: !!actual }; }
  function defaults() {
    return {
      company: { name: 'G A D  MIVNIM', taxId: '038341020', regards: 'בכבוד רב,',
        scope: '*** העבודה תתבצע בהתאם למפרט וכתב הכמויות שהתקבל מועד הבית וע"י האגודה לתרבות הדיור.', logoPos: 'left', logoSize: 'm' },
      quote: { title: 'הזמנת עבודה', number: '', date: todayISO(), copy: 'העתק',
        clientName: '', clientAddress: '', siteAddress: '', description: '', contact: '', role: '', fax: '', phone: '', mobile: '', email: '',
        workDays: '', startDate: '', endDate: '', startNote: '( המועד יקבע לאחר חתימת הזמנה בתיאום עם המזמין )',
        warranty: 'בהתאם למפרט הטכני, החומרים, הוראות היצרן והזמנת העבודה.',
        payments: DEFAULT_PAY, notes: DEFAULT_NOTES, vat: 18 },
      chapters: [{ name: 'עבודות הכנה ופירוק', items: [it('', 'קומפ\'', 1, 0)] }]
    };
  }
  // הצעה חדשה: פרטי החברה והתנאים — מההצעה האחרונה (כמו במערכת הקודמת), השאר ריק
  function blankFrom(from) {
    var q = defaults();
    if (from) {
      q.company = Object.assign(q.company, clone(from.company || {}));
      ['payments', 'notes', 'warranty', 'startNote', 'vat', 'title', 'copy'].forEach(function (k) { if (from.quote && from.quote[k] !== undefined) { q.quote[k] = from.quote[k]; } });
    }
    q.quote.number = nextNumber();
    q.quote.date = todayISO();
    return q;
  }
  function nextNumber() {
    var max = 0;
    rows.forEach(function (r) { var m = /^(\d+)/.exec(r.doc_number || ''); if (m) { max = Math.max(max, parseInt(m[1], 10)); } });
    return String(max + 1).padStart(5, '0') + '/' + String(new Date().getFullYear()).slice(-2);
  }
  // נתוני הצעה (doc + items) → האובייקט של העורך, עם ערכי ברירת מחדל לשדות חסרים
  function toWork(row) {
    var d = defaults();
    var doc = row.doc || {};
    return {
      company: Object.assign(d.company, doc.company || {}),
      quote: Object.assign(d.quote, { number: '', date: '' }, doc.quote || {}),
      chapters: Array.isArray(row.items) ? row.items : []
    };
  }
  function fromWork(w) {
    var company = clone(w.company);
    delete company.logo;                                           // הלוגו נשמר פעם אחת לכל ההצעות (quote_settings)
    return { doc: { quote: clone(w.quote), company: company }, items: clone(w.chapters) };
  }

  /* ================= מצב ================= */
  var rows = [];             // רשימת ההצעות (עמודות הרשימה)
  var logo = '';             // הלוגו המשותף
  var cur = null;            // { id, number, status, inquiry_id, deleted_at, w }
  var filter = { q: '', status: '', bin: false };
  var advOpen = false;

  /* ================= שמירה אוטומטית ================= */
  var saveEl = $('qSave'), saveT = 0, saving = false, dirty = false, retryT = 0;
  function saveState(kind, text) { saveEl.className = 'q-save' + (kind ? ' is-' + kind : ''); saveEl.textContent = text || ''; }
  function changed() {
    if (!cur || !canEdit()) { return; }
    dirty = true;
    saveState('busy', 'שומר…');
    clearTimeout(saveT);
    saveT = setTimeout(flush, 800);
  }
  function flush() {
    clearTimeout(saveT);
    if (!dirty || !cur) { return Promise.resolve(); }
    if (saving) { return new Promise(function (ok) { setTimeout(function () { flush().then(ok); }, 300); }); }
    saving = true; dirty = false;
    var target = cur, payload = fromWork(cur.w);
    return API.update(target.id, payload).then(function (row) {
      saving = false;
      mergeRow(row);
      if (!dirty) { saveState('', 'נשמר ✓'); }
    }, function () {
      saving = false; dirty = true;
      saveState('bad', 'לא נשמר — מנסה שוב…');
      clearTimeout(retryT);
      retryT = setTimeout(flush, 5000);
    });
  }
  window.addEventListener('beforeunload', function (e) { if (dirty || saving) { flush(); e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { flush(); } });
  function mergeRow(row) {
    if (!row) { return; }
    var i = rows.findIndex(function (r) { return r.id === row.id; });
    if (i >= 0) { rows[i] = Object.assign(rows[i], row); } else { rows.unshift(row); }
  }

  /* ================= רשימה ================= */
  function visibleRows() {
    var q = filter.q.trim().toLowerCase();
    return rows.filter(function (r) {
      if (!!r.deleted_at !== filter.bin) { return false; }
      if (filter.status && r.status !== filter.status) { return false; }
      if (!q) { return true; }
      return [('q-' + r.number), String(r.number), r.doc_number, r.client_name, r.client_address, r.site_address, r.phone, r.mobile, r.email]
        .some(function (v) { return String(v || '').toLowerCase().indexOf(q) !== -1; });
    });
  }
  function statusChip(s) { return '<span class="q-st q-st-' + esc(s) + '">' + esc(STATUS[s] || s) + '</span>'; }
  function actsFor(r) {
    var h = '<button type="button" class="adm-btn adm-btn-sm" data-act="open" data-id="' + esc(r.id) + '">' + (canEdit() && !r.deleted_at ? 'עריכה' : 'פתיחה') + '</button>';
    if (canEdit() && !r.deleted_at) {
      h += '<button type="button" class="adm-btn adm-btn-sm" data-act="dup" data-id="' + esc(r.id) + '">שכפול</button>' +
        '<button type="button" class="adm-btn adm-btn-sm adm-btn-ghost" data-act="bin" data-id="' + esc(r.id) + '">לסל</button>';
    }
    if (canEdit() && r.deleted_at) { h += '<button type="button" class="adm-btn adm-btn-sm" data-act="restore" data-id="' + esc(r.id) + '">שחזור</button>'; }
    if (access.owner && r.deleted_at) { h += '<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-act="purge" data-id="' + esc(r.id) + '">מחיקה לצמיתות</button>'; }
    return h;
  }
  function renderList() {
    var binCount = rows.filter(function (r) { return r.deleted_at; }).length;
    var legacy = rows.some(function (r) { return r.legacy_id; });
    var shown = visibleRows();
    var h = '';
    if (canEdit() && !legacy && !filter.bin) {
      h += '<div class="adm-card q-import"><p>יש הצעות במערכת הישנה (gad-quotes)? אפשר להעביר אותן לכאן פעם אחת — כולל הלוגו. הצעה שכבר הועברה לא תועבר שוב.</p>' +
        '<div class="q-btnrow"><button type="button" class="adm-btn adm-btn-primary" data-act="importOld">ייבוא הצעות מהמערכת הישנה</button>' +
        '<button type="button" class="adm-btn" data-act="importFile">טעינת קובץ גיבוי</button></div></div>';
    }
    h += '<div class="q-toolbar">' +
      '<input type="search" class="adm-input q-search" id="qSearch" placeholder="חיפוש: לקוח, מספר, טלפון, כתובת" aria-label="חיפוש הצעות" value="' + esc(filter.q) + '">' +
      '<select class="adm-input" id="qStatusF" aria-label="סינון לפי סטטוס"><option value="">כל הסטטוסים</option>' +
        Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (filter.status === k ? ' selected' : '') + '>' + STATUS[k] + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="adm-btn' + (filter.bin ? ' adm-btn-primary' : '') + '" data-act="toggleBin" aria-pressed="' + filter.bin + '">סל (' + binCount + ')</button>' +
      '<span class="q-spacer"></span>' +
      (canEdit() && !filter.bin ? '<button type="button" class="adm-btn adm-btn-primary" data-act="new">+ הצעה חדשה</button>' : '') +
      '</div>';
    if (filter.bin) { h += '<p class="adm-note">הצעות בסל לא מופיעות ברשימה. ' + (access.owner ? 'מחיקה לצמיתות — רק כאן.' : 'מחיקה לצמיתות — בעל המערכת בלבד.') + '</p>'; }
    if (!shown.length) {
      h += '<p class="adm-empty adm-card">' + (rows.length ? 'אין הצעות שמתאימות לחיפוש.' : (canEdit() ? 'עוד אין הצעות. לחצו "+ הצעה חדשה".' : 'עוד אין הצעות.')) + '</p>';
    } else {
      h += '<div class="adm-table-wrap q-tablewrap"><table class="adm-table q-table"><thead><tr><th>מס\'</th><th>מספר הזמנה</th><th>לקוח</th><th>תאריך</th><th>סה"כ כולל מע"מ</th><th>סטטוס</th><th><span class="adm-muted">פעולות</span></th></tr></thead><tbody>' +
        shown.map(function (r) {
          return '<tr data-open="' + esc(r.id) + '"><td class="q-num">Q-' + r.number + '</td><td><bdi dir="ltr">' + esc(r.doc_number || '—') + '</bdi></td>' +
            '<td>' + esc(r.client_name || 'לקוח חדש') + (r.inquiry_id ? ' <span class="adm-muted">· מפנייה</span>' : '') + '</td>' +
            '<td>' + esc(dateText(r.quote_date || r.created_at)) + '</td><td class="q-money">' + esc(shekel(r.total)) + '</td><td>' + statusChip(r.status) + '</td>' +
            '<td><div class="q-acts">' + actsFor(r) + '</div></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<ul class="q-cards">' + shown.map(function (r) {
          return '<li class="adm-card q-cardrow"><div class="q-line"><strong>Q-' + r.number + ' · ' + esc(r.client_name || 'לקוח חדש') + '</strong>' + statusChip(r.status) + '</div>' +
            '<div class="q-line adm-muted"><span>' + esc(dateText(r.quote_date || r.created_at)) + ' · <bdi dir="ltr">' + esc(r.doc_number || '') + '</bdi></span><span class="q-money">' + esc(shekel(r.total)) + '</span></div>' +
            '<div class="q-acts">' + actsFor(r) + '</div></li>';
        }).join('') + '</ul>';
    }
    listEl.innerHTML = h;
  }
  listEl.addEventListener('input', function (e) {
    if (e.target.id === 'qSearch') { filter.q = e.target.value; var pos = e.target.selectionStart; renderList(); var s = $('qSearch'); s.focus(); try { s.setSelectionRange(pos, pos); } catch (x) { /* ignore */ } }
  });
  listEl.addEventListener('change', function (e) { if (e.target.id === 'qStatusF') { filter.status = e.target.value; renderList(); $('qStatusF').focus(); } });
  listEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) { var tr = e.target.closest('tr[data-open]'); if (tr && !e.target.closest('button, a')) { openQuote(tr.getAttribute('data-open')); } return; }
    var id = b.getAttribute('data-id');
    var act = b.getAttribute('data-act');
    if (act === 'open') { openQuote(id); }
    else if (act === 'new') { newQuote(); }
    else if (act === 'dup') { duplicate(id); }
    else if (act === 'bin') { toBin(id, true); }
    else if (act === 'restore') { toBin(id, false); }
    else if (act === 'purge') { purge(id); }
    else if (act === 'toggleBin') { filter.bin = !filter.bin; renderList(); }
    else if (act === 'importOld') { importOld(b); }
    else if (act === 'importFile') { $('qImportFile').click(); }
  });

  /* ================= פעולות ================= */
  function busy(p, btn) { if (btn) { btn.disabled = true; } return p.then(function (v) { if (btn) { btn.disabled = false; } return v; }, function (e) { if (btn) { btn.disabled = false; } throw e; }); }
  function latestWork() {
    var r = rows.filter(function (x) { return !x.deleted_at; })[0];
    return r ? API.get(r.id).then(toWork, function () { return null; }) : Promise.resolve(null);
  }
  function createFrom(w, extra) {
    var p = fromWork(w);
    return API.create(Object.assign({ doc: p.doc, items: p.items }, extra || {})).then(function (row) { mergeRow(row); return row; });
  }
  function newQuote(prefill, inquiryId) {
    return latestWork().then(function (from) {
      var w = blankFrom(from);
      if (prefill) { Object.assign(w.quote, prefill); }
      return createFrom(w, inquiryId ? { inquiry_id: inquiryId } : null);
    }).then(function (row) { openQuote(row.id, true); toast('נפתחה הצעה חדשה'); return row; },
      function () { toast('יצירת ההצעה נכשלה, נסו שוב'); });
  }
  function duplicate(id) {
    return flush().then(function () { return API.get(id); }).then(function (row) {
      var w = toWork(row);
      w.quote.number = nextNumber();
      w.quote.date = todayISO();
      return createFrom(w);
    }).then(function (row) { openQuote(row.id, true); toast('נוצר עותק של ההצעה'); }, function () { toast('השכפול נכשל, נסו שוב'); });
  }
  function toBin(id, on) {
    var r = rows.find(function (x) { return x.id === id; });
    if (on && !window.confirm('להעביר את הצעה Q-' + (r ? r.number : '') + ' לסל? אפשר לשחזר אותה מהסל.')) { return Promise.resolve(); }
    return flush().then(function () { return API.update(id, { deleted_at: on ? new Date().toISOString() : null }); }).then(function (row) {
      mergeRow(row);
      if (cur && cur.id === id) { showList(); }
      renderList();
      toast(on ? 'ההצעה הועברה לסל' : 'ההצעה שוחזרה');
    }, function () { toast('הפעולה נכשלה, נסו שוב'); });
  }
  function purge(id) {
    var r = rows.find(function (x) { return x.id === id; });
    if (!window.confirm('למחוק לצמיתות את הצעה Q-' + (r ? r.number : '') + '? אי אפשר לשחזר.')) { return; }
    API.remove(id).then(function () { rows = rows.filter(function (x) { return x.id !== id; }); renderList(); toast('ההצעה נמחקה לצמיתות'); },
      function () { toast('המחיקה נכשלה — רק בעל המערכת יכול למחוק לצמיתות'); });
  }

  /* ================= ייבוא מהמערכת הישנה ================= */
  function oldRowsToNew(list) {
    var foundLogo = '';
    var out = list.filter(function (r) { return r && r.id && r.data && r.data.quote; }).map(function (r) {
      var d = r.data;
      if (!foundLogo && d.company && typeof d.company.logo === 'string' && /^data:image\//.test(d.company.logo)) { foundLogo = d.company.logo; }
      var w = { company: Object.assign(defaults().company, d.company || {}), quote: Object.assign(defaults().quote, d.quote || {}), chapters: Array.isArray(d.chapters) ? d.chapters : [] };
      var p = fromWork(w);
      return { legacy_id: String(r.id).slice(0, 64), doc: p.doc, items: p.items, status: 'draft' };
    });
    return { rows: out, logo: foundLogo };
  }
  function importRows(parsed) {
    if (!parsed.rows.length) { toast('לא נמצאו הצעות לייבוא'); return Promise.resolve(); }
    var chain = Promise.resolve(0);
    for (var i = 0; i < parsed.rows.length; i += 10) {
      (function (part) { chain = chain.then(function (n) { return API.importMany(part).then(function (k) { return n + k; }); }); })(parsed.rows.slice(i, i + 10));
    }
    return chain.then(function (n) {
      var after = !logo && parsed.logo ? API.saveLogo(parsed.logo).then(function () { logo = parsed.logo; }, function () { /* בלי לוגו */ }) : Promise.resolve();
      return after.then(function () { return API.list(); }).then(function (list) {
        rows = list; renderList();
        toast(n ? 'הועברו ' + n + ' הצעות' + (parsed.rows.length > n ? ' (' + (parsed.rows.length - n) + ' כבר היו כאן)' : '') : 'כל ההצעות כבר הועברו בעבר');
      });
    });
  }
  function importOld(btn) {
    btn.disabled = true;
    fetch(OLD.url + '/rest/v1/rpc/get_quotes', { method: 'POST', headers: { apikey: OLD.key, Authorization: 'Bearer ' + OLD.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: '' }) })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http_' + r.status)); })
      .then(function (list) { return importRows(oldRowsToNew(Array.isArray(list) ? list : [])); })
      .catch(function () { toast('לא הצלחנו להגיע למערכת הישנה. אפשר לייבא מקובץ גיבוי (במערכת הישנה: ⚙️ הגדרות נוספות → שמור גיבוי)'); })
      .then(function () { btn.disabled = false; });
  }
  $('qImportFile').addEventListener('change', function (e) {
    var file = e.target.files[0];
    e.target.value = '';
    if (!file || !canEdit()) { return; }
    file.text().then(function (t) {
      var data = JSON.parse(t);
      if (!data || !data.quotes || !Array.isArray(data.order)) { throw new Error('bad'); }
      return importRows(oldRowsToNew(data.order.map(function (id) { return { id: id, data: data.quotes[id] }; })));
    }).catch(function () { toast('קובץ הגיבוי אינו תקין'); });
  });

  /* ================= עורך ================= */
  var UNITS = ["קומפ'", "יח'", 'מ"ר', 'מ"א', 'מ"ק', 'טון', 'ק"ג', 'יום', 'שעה'];
  var CHAPTER_NAMES = ['עבודות הכנה ופירוק', 'עבודות בטון', 'עבודות איטום', 'עבודות אינסטלציה', 'עבודות חשמל', 'עבודות טיח', 'עבודות חיפוי וריצוף', 'עבודות צבע', 'עבודות אלומיניום', 'עבודות פיתוח'];
  function W() { return cur.w; }
  /* path get/set: "quote.x", "company.x", "ch.0.items.1.qty" */
  function resolve(key) {
    var p = key.split('.'), o = W();
    if (p[0] === 'ch') { o = o.chapters; p.shift(); }
    for (var i = 0; i < p.length - 1; i++) { o = o[p[i]]; }
    return [o, p[p.length - 1]];
  }
  function get(key) { var r = resolve(key); return r[0][r[1]]; }
  function set(key, val) { var r = resolve(key); r[0][r[1]] = val; }
  var fid = 0;
  function f(label, key, opts) {
    opts = opts || {};
    var v = get(key), type = opts.type || 'text', id = 'qf' + (++fid), span = opts.span ? ' q-span' : '';
    if (v === undefined || v === null) { v = ''; }
    if (type === 'textarea') { return '<label class="q-f' + span + '" for="' + id + '">' + label + '<textarea id="' + id + '" data-k="' + key + '" rows="' + (opts.rows || 2) + '">' + esc(v) + '</textarea></label>'; }
    if (type === 'select') { return '<label class="q-f" for="' + id + '">' + label + '<select id="' + id + '" data-k="' + key + '">' + opts.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>'; }
    return '<label class="q-f' + span + '" for="' + id + '">' + label + '<input id="' + id + '" type="' + type + '" data-k="' + key + '" value="' + esc(v) + '"' +
      (opts.step ? ' step="' + opts.step + '"' : '') + (opts.list ? ' list="' + opts.list + '"' : '') + (opts.dir ? ' dir="' + opts.dir + '"' : '') + (opts.auto ? ' autocomplete="' + opts.auto + '"' : '') + '></label>';
  }
  function unitSelect(key, v) {
    var opts = UNITS.indexOf(v) !== -1 || !v ? UNITS : [v].concat(UNITS), id = 'qf' + (++fid);
    return '<label class="q-f" for="' + id + '">יחידה<select id="' + id + '" data-k="' + key + '">' + opts.map(function (u) { return '<option' + (u === v ? ' selected' : '') + '>' + esc(u) + '</option>'; }).join('') + '</select></label>';
  }
  function numField(label, key, v) {
    var id = 'qf' + (++fid);
    return '<label class="q-f" for="' + id + '">' + label + '<input id="' + id + '" type="number" inputmode="decimal" step="any" min="0" data-k="' + key + '" value="' + (v ? esc(v) : '') + '" placeholder="0"></label>';
  }
  function renderEditor() {
    var w = W(), T = totals(w), Q = w.quote, edit = canEdit() && !cur.deleted_at;
    var ed = editEl.querySelector('.q-editor'), scroll = window.scrollY;
    fid = 0;
    var h = '<datalist id="qChNames">' + CHAPTER_NAMES.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>';
    h += '<fieldset' + (edit ? '' : ' disabled') + '>';
    h += '<div class="q-intro">👋 ממלאים את הפרטים לפי הסדר, מ-1 עד 4. המסמך בצד מתעדכן לבד.<br>בסוף לוחצים על הכפתור <b>"הדפסה / שמירה כ-PDF"</b>.</div>';
    if (!logo && edit) { h += '<div class="q-logo-box" style="margin-bottom:1rem"><span>🖼️ עדיין אין לוגו על המסמך.</span><button type="button" class="adm-btn adm-btn-sm" data-act="logoUp">הוסף את הלוגו של החברה</button></div>'; }

    // שלב 1 — הלקוח
    h += '<section class="q-step"><h3><span class="n">1</span>פרטי הלקוח</h3><div class="q-grid2">' +
      f('שם הלקוח', 'quote.clientName') + f('טלפון', 'quote.phone', { type: 'tel', dir: 'ltr' }) +
      f('כתובת הלקוח', 'quote.clientAddress') + f('נייד', 'quote.mobile', { type: 'tel', dir: 'ltr' }) +
      f('כתובת האתר (איפה עובדים)', 'quote.siteAddress') + f('איש קשר', 'quote.contact') +
      f('תפקיד איש הקשר', 'quote.role') + f('פקס', 'quote.fax', { type: 'tel', dir: 'ltr' }) +
      f('דוא"ל הלקוח (לא מודפס)', 'quote.email', { type: 'email', dir: 'ltr', span: 1 }) +
      f('תיאור כללי של העבודה', 'quote.description', { type: 'textarea', span: 1 }) + '</div>' +
      '<div class="q-grid2" style="margin-top:.75rem">' + f('מספר הזמנה', 'quote.number', { dir: 'ltr' }) + f('תאריך ההזמנה', 'quote.date', { type: 'date' }) + '</div></section>';

    // שלב 2 — העבודות והמחירים
    h += '<section class="q-step"><h3><span class="n">2</span>העבודות והמחירים</h3>';
    w.chapters.forEach(function (ch, ci) {
      h += '<div class="q-chapter"><div class="q-chapter-head"><span class="num">פרק ' + pad2(ci + 1) + '</span>' +
        '<input data-k="ch.' + ci + '.name" value="' + esc(ch.name) + '" list="qChNames" placeholder="שם הפרק, למשל: עבודות צבע" aria-label="שם פרק ' + pad2(ci + 1) + '"></div>';
      (ch.items || []).forEach(function (x, ii) {
        var k = 'ch.' + ci + '.items.' + ii, did = 'qf' + (++fid);
        h += '<div class="q-item"><div class="q-item-top"><span class="code">סעיף ' + itemCode(ci, ii) + '</span>' +
            (edit ? '<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-act="itDel" data-c="' + ci + '" data-i="' + ii + '">🗑 מחק סעיף</button>' : '') + '</div>' +
          '<label class="q-f" for="' + did + '">מה עושים?<textarea id="' + did + '" data-k="' + k + '.desc" rows="2" placeholder="תיאור העבודה בסעיף הזה">' + esc(x.desc) + '</textarea></label>' +
          '<div class="row">' + unitSelect(k + '.unit', x.unit) + numField('כמות', k + '.qty', x.qty) + numField('מחיר ליחידה ₪', k + '.price', x.price) + '</div>' +
          '<div class="tot">סה"כ לסעיף: <span data-itot="' + ci + '.' + ii + '">' + money(itemTotal(x)) + '</span> ₪</div>' +
          '<label class="q-f q-check"><input type="checkbox" data-k="' + k + '.actual"' + (x.actual ? ' checked' : '') + '> להוסיף: "כמות לתשלום לפי ביצוע בפועל"</label>' +
        '</div>';
      });
      h += (edit ? '<div class="q-chapter-foot"><button type="button" class="adm-btn q-add" data-act="itAdd" data-c="' + ci + '">➕ הוסף סעיף לפרק הזה</button></div>' : '') +
        '<div class="q-chapter-foot"><span class="csum">סה"כ פרק: <span data-chsum="' + ci + '">' + money(chapterTotal(ch)) + '</span> ₪</span>' +
        (edit ? '<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-act="chDel" data-c="' + ci + '">🗑 מחק את כל הפרק</button>' : '') + '</div></div>';
    });
    h += (edit ? '<button type="button" class="adm-btn q-add" data-act="chAdd">➕ הוסף פרק חדש</button>' : '') +
      '<div class="q-totals"><div><span>סה"כ לפני מע"מ</span><span><span id="gSub">' + money(T.sub) + '</span> ₪</span></div>' +
      '<div><span>מע"מ <span id="gVatP">' + (+Q.vat || 0) + '</span>%</span><span><span id="gVat">' + money(T.vat) + '</span> ₪</span></div>' +
      '<div class="final"><span>סה"כ לתשלום כולל מע"מ</span><span><span id="gTot">' + money(T.total) + '</span> ₪</span></div></div></section>';

    // שלב 3 — מועדים
    h += '<section class="q-step"><h3><span class="n">3</span>מתי עובדים?</h3><div class="q-grid3">' +
      f('כמה ימי עבודה', 'quote.workDays') + f('תאריך התחלה', 'quote.startDate', { type: 'date' }) + f('תאריך סיום', 'quote.endDate', { type: 'date' }) + '</div>' +
      '<p class="q-hint">אם עוד לא יודעים — אפשר להשאיר ריק.</p></section>';

    // שלב 4 — סיום
    h += '</fieldset><section class="q-step q-finish"><h3><span class="n">4</span>סיום</h3>' +
      '<p>לוחצים על הכפתור. בחלון שנפתח בוחרים מדפסת,<br>או <b>"שמירה כ-PDF"</b> כדי לשלוח ללקוח במייל / וואטסאפ.</p>' +
      '<button type="button" class="adm-btn adm-btn-primary" data-act="print">🖨️ הדפסה / שמירה כ-PDF</button></section>';

    // הגדרות נוספות
    h += '<details class="q-adv" id="qAdv"' + (advOpen ? ' open' : '') + '><summary>⚙️ הגדרות נוספות (בדרך כלל לא צריך לגעת)</summary><fieldset' + (edit ? '' : ' disabled') + '>' +
      '<h4>לוגו החברה (משותף לכל ההצעות)</h4>' +
      '<div class="q-logo-box">' + (logo ? '<img src="' + esc(logo) + '" alt="לוגו">' : '<span>אין לוגו</span>') +
        (edit ? '<button type="button" class="adm-btn adm-btn-sm" data-act="logoUp">' + (logo ? '🔄 החלף לוגו' : '🖼️ הוסף לוגו') + '</button>' : '') +
        (edit && logo ? '<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-act="logoDel">🗑 הסר לוגו</button>' : '') + '</div>' +
      (logo ? '<div class="q-grid2" style="margin-top:.6rem">' +
        f('מיקום הלוגו', 'company.logoPos', { type: 'select', options: [['left', 'שמאל'], ['center', 'באמצע'], ['right', 'ימין']] }) +
        f('גודל הלוגו', 'company.logoSize', { type: 'select', options: [['s', 'קטן'], ['m', 'בינוני'], ['l', 'גדול']] }) + '</div>' : '') +
      '<h4>פרטי המסמך</h4><div class="q-grid3">' +
        f('מע"מ %', 'quote.vat', { type: 'number', step: '0.01' }) +
        f('סימון בראש המסמך', 'quote.copy', { type: 'select', options: [['העתק', '[העתק]'], ['מקור', '[מקור]'], ['', 'בלי סימון']] }) +
        f('כותרת', 'quote.title') + '</div>' +
      '<div class="q-gap"></div>' + f('הערה ליד תאריך ההתחלה', 'quote.startNote') +
      '<h4>תנאים</h4>' + f('תנאי אחריות', 'quote.warranty', { type: 'textarea' }) +
      '<div class="q-gap"></div>' + f('תנאי תשלום (כל תנאי בשורה נפרדת)', 'quote.payments', { type: 'textarea', rows: 3 }) +
      '<div class="q-gap"></div>' + f('הערות / תנאי התקשרות (כל הערה בשורה נפרדת)', 'quote.notes', { type: 'textarea', rows: 9 }) +
      '<p class="q-hint">האותיות א, ב, ג… נוספות לבד. שורה שמתחילה ב-❖ תופיע בלי אות. מילים בין ** ** יודפסו מודגשות.</p>' +
      '<h4>פרטי החברה</h4><div class="q-grid2">' + f('שם החברה (מתחת לחתימה)', 'company.name') + f('ע.מ.', 'company.taxId', { dir: 'ltr' }) + f('ברכת סיום', 'company.regards') + '</div>' +
      '<div class="q-gap"></div>' + f('שורת *** בסוף התנאים', 'company.scope', { type: 'textarea' }) +
      '</fieldset></details>';
    ed.innerHTML = h;
    window.scrollTo(0, scroll);
    $('qAdv').addEventListener('toggle', function (e) { advOpen = e.target.open; });
  }

  /* ================= המסמך (זהה למערכת הקודמת) ================= */
  function renderPreview() {
    var q = W(), Q = q.quote, C = q.company, T = totals(q), h = '';
    if (logo) {
      var just = { right: 'flex-start', center: 'center', left: 'flex-end' }[C.logoPos || 'left'];
      var hgt = { s: '12mm', m: '18mm', l: '26mm' }[C.logoSize || 'm'];
      h += '<div class="d-logo" style="justify-content:' + just + '"><img src="' + esc(logo) + '" alt="לוגו" style="height:' + hgt + '"></div>';
    }
    h += '<div class="d-topline"></div>' +
      '<div class="d-title"><span class="big">' + esc(Q.title) + '</span><span class="no">מס\' <span class="num">' + esc(Q.number) + '</span></span></div>' +
      '<div class="d-meta"><div>תאריך:&nbsp;&nbsp; <span class="num">' + dmy(Q.date) + '</span></div>' +
      '<div>ע.מ.&nbsp; <span class="num">' + esc(C.taxId) + '</span>&nbsp; ' + (Q.copy ? '<span class="copy">[' + esc(Q.copy) + ']</span>' : '') + '</div></div>';

    h += '<table class="d-client"><colgroup><col style="width:4.4mm"><col style="width:23.5mm"><col style="width:17mm"><col><col style="width:3.4mm"><col style="width:20mm"><col style="width:40mm"></colgroup>' +
      '<tr><td class="bar" rowspan="5"></td><td class="lbl">שם הלקוח</td><td class="val sep" colspan="2">' + esc(Q.clientName) + '</td><td class="bar" rowspan="5"></td><td class="lbl">איש קשר</td><td class="val">' + esc(Q.contact) + '</td></tr>' +
      '<tr><td class="lbl">כתובת הלקוח</td><td class="val sep" colspan="2">' + esc(Q.clientAddress) + '</td><td class="lbl">תפקיד</td><td class="val">' + esc(Q.role) + '</td></tr>' +
      '<tr><td class="lbl">כתובת האתר</td><td class="val sep" colspan="2">' + esc(Q.siteAddress) + '</td><td class="lbl">פקס</td><td class="val">' + esc(Q.fax) + '</td></tr>' +
      '<tr><td class="lbl big desclbl" colspan="2" rowspan="2" style="vertical-align:middle">תיאור כללי של העבודה</td><td class="desc" rowspan="2">' + rich(Q.description) + '</td><td class="lbl">טלפון</td><td class="val">' + esc(Q.phone) + '</td></tr>' +
      '<tr><td class="lbl">נייד</td><td class="val last">' + esc(Q.mobile) + '</td></tr></table>';

    var box = '<span class="box">☒</span>';
    h += '<div class="d-body">' +
      '<p class="d-h">תנאי עבודה</p>' +
      '<p class="d-chk">' + box + 'מצ"ב כתב כמויות/מחירים (מפרט טכני)</p>' +
      '<p class="d-h">תקופת ביצוע הינה</p>' +
      '<p class="d-chk">' + box + '<u>' + esc(Q.workDays || '00') + '</u>&nbsp; ימי עבודה</p>' +
      '<p class="d-chk">' + box + 'תאריך התחלת עבודה &nbsp;(ביצוע/לוח)<b>:</b> <span class="num">' + dmy(Q.startDate) + '</span> ' + esc(Q.startNote) + '</p>' +
      '<p class="d-chk">' + box + 'תאריך סיום עבודה &nbsp;&nbsp;&nbsp;(ביצוע/לוח)<b>:</b> <span class="num">' + dmy(Q.endDate) + '</span></p>' +
      '<p class="d-h">תנאי אחריות</p>' +
      '<p style="margin:3mm 0">' + rich(Q.warranty) + '</p>' +
      '<p class="d-h">תנאי תשלום</p>' +
      '<div class="d-pay" style="margin-top:3mm">' + lines(Q.payments).map(function (l) { return '<p>' + rich(l) + '</p>'; }).join('') + '</div>' +
      '</div>';

    var li = 0;
    h += '<div class="d-notes"><p class="d-h">הערות/תנאי התקשרות</p><ol>' +
      lines(Q.notes).map(function (l) {
        if (l.trim().indexOf('❖') === 0) { return '<li class="sub"><span class="l">❖</span><span>' + rich(l.trim().slice(1).trim()) + '</span></li>'; }
        return '<li><span class="l">' + (HEB_LETTERS[li++] || '') + '.</span><span>' + rich(l) + '</span></li>';
      }).join('') + '</ol></div>';

    h += '<p class="d-scope">' + rich(C.scope) + '</p>' +
      '<div class="d-close"><div class="inner"><div class="regards">' + esc(C.regards) + '</div><div class="co">' + esc(C.name) + '</div></div></div>' +
      '<div class="d-rule"></div>' +
      '<p class="d-annex">נספח א\' &nbsp;(מפרט טכני/כתב כמויות)</p>' +
      '<p class="d-annex-sub">מפרט טכני | כתב כמויות | מחירים</p>';

    var cols = '<colgroup><col style="width:18.5mm"><col><col style="width:11.9mm"><col style="width:17.6mm"><col style="width:19.9mm"><col style="width:28.3mm"></colgroup>';
    var six = '<td></td><td></td><td></td><td></td><td></td><td></td>';
    h += '<table class="boq">' + cols + '<tr class="head"><td>סעיף</td><td style="text-align:center">תיאור העבודה</td><td>יחידה</td><td style="text-align:center">כמות</td><td style="text-align:center">מחיר יחידה</td><td style="text-align:center">סה"כ מחיר לתשלום</td></tr>';
    q.chapters.forEach(function (ch, ci) {
      if (ci > 0) { h += '<tr class="gap">' + six + '</tr>'; }
      h += '<tr class="chhead"><td></td><td class="desc">תת פרק ' + pad2(ci + 1) + ' – ' + esc(ch.name) + '</td><td></td><td></td><td></td><td></td></tr>';
      (ch.items || []).forEach(function (x, ii) {
        h += '<tr class="it"><td class="code num" style="text-align:right">' + itemCode(ci, ii) + '</td><td class="desc">' + rich(x.desc) + (x.actual ? (x.desc ? '<br>' : '') + '<b>כמות לתשלום לפי ביצוע בפועל.</b>' : '') + '</td>' +
          '<td>' + esc(x.unit) + '</td><td class="num" style="text-align:right">' + qtyFmt(x.qty) + '</td><td class="num" style="text-align:right">' + money(x.price) + '</td><td class="num" style="text-align:right">' + money(itemTotal(x)) + '</td></tr>';
      });
      h += '<tr class="chsum"><td></td><td class="desc">סה"כ פרק ' + pad2(ci + 1) + ' – ' + esc(ch.name) + '<br>העברה לדף ריכוז</td><td class="num">.00</td><td class="num" style="text-align:right">.00</td><td class="num" style="text-align:right">.00</td><td class="num" style="text-align:right">' + money(chapterTotal(ch)) + '</td></tr>';
    });
    h += '<tr class="blank">' + six + '</tr><tr class="blank tall">' + six + '</tr></table>' +
      '<p class="d-transfer">העברה לדף ריכוז</p>';

    var eq = new Array(121).join('=');
    h += '<div class="sum-wrap"><table class="summary">' + cols +
      '<tr class="stitle"><td colspan="6">דף ריכוז</td></tr>' +
      '<tr class="head"><td>סעיף</td><td style="text-align:center">תיאור העבודה</td><td>יחידה</td><td style="text-align:center">כמות</td><td style="text-align:center">מחיר יחידה</td><td style="text-align:center">סה"כ מחיר לתשלום</td></tr>';
    q.chapters.forEach(function (ch, ci) {
      h += '<tr class="sgap">' + six + '</tr>' +
        '<tr class="srow"><td class="t">פרק ' + pad2(ci + 1) + '</td><td class="t">' + esc(ch.name) + '</td><td class="num" style="text-align:right">.00</td><td class="num" style="text-align:right">.00</td><td class="num" style="text-align:right">.00</td><td class="num" style="text-align:right">' + money(chapterTotal(ch)) + '</td></tr>';
    });
    h += '<tr class="sgap">' + six + '</tr>' +
      '<tr class="tot first"><td class="eq" colspan="3">' + eq + '</td><td colspan="2">סה"כ לתשלום</td><td class="v num" style="text-align:right">' + money(T.sub) + '</td></tr>' +
      '<tr class="tot"><td class="eq" colspan="3">' + eq + '</td><td colspan="2">מ.ע.מ % <span class="num">' + (+Q.vat || 0).toFixed(2) + '</span></td><td class="v num" style="text-align:right">' + money(T.vat) + '</td></tr>' +
      '<tr class="tot last"><td class="eq" colspan="3">' + eq + '</td><td colspan="2">סה"כ כולל מע"מ</td><td class="v num" style="text-align:right">' + money(T.total) + '</td></tr>' +
      '</table>' +
      '<table class="mini"><tr><td class="ml">שם הלקוח</td><td class="mv">' + esc(Q.clientName) + '</td></tr>' +
      '<tr><td class="ml">כתובת</td><td class="mv">' + esc(Q.clientAddress) + '</td></tr>' +
      '<tr><td class="ml">מספר הצעה</td><td class="mv num" style="text-align:right">' + esc(Q.number) + '</td></tr></table>' +
      '<div class="sigs"><div class="sig-date">תאריך חתימה<div class="line">___________</div></div>' +
      '<div class="sig-row"><div class="s"><div class="line"></div>חתימת מזמין העבודה (לקוח) ו/או ב"כ<div class="tiny">במידה ומזמין העבודה (לקוח) עוסק מורשה, תאגיד, גוף ציבורי/פרטי, ועד בית. יש לחתום חתימה בצירוף חותמת</div></div>' +
      '<div class="s"><div class="line"></div>חותמת וחתימת נציג החברה ו/או ב"כ החברה</div></div></div></div>';

    var sheet = editEl.querySelector('.qsheet');
    sheet.innerHTML = h;
    fitSheet();
  }
  // מסך צר: המסמך (210mm) מוקטן כדי שייכנס — רק במסך, לא בהדפסה
  function fitSheet() {
    var sheet = editEl.querySelector('.qsheet'), wrap = editEl.querySelector('.q-preview');
    if (!sheet || !wrap) { return; }
    sheet.style.zoom = '';
    var room = wrap.clientWidth - 16, need = sheet.offsetWidth;
    if (need > room && room > 100) { sheet.style.zoom = String(Math.max(0.35, room / need)); }
  }
  window.addEventListener('resize', function () { if (cur) { fitSheet(); } });

  /* ================= אירועי העורך ================= */
  var pvT;
  function schedulePreview() { clearTimeout(pvT); pvT = setTimeout(renderPreview, 120); }
  function refreshTotals() {
    var q = W(), T = totals(q);
    q.chapters.forEach(function (ch, ci) {
      var e = editEl.querySelector('[data-chsum="' + ci + '"]'); if (e) { e.textContent = money(chapterTotal(ch)); }
      (ch.items || []).forEach(function (x, ii) { var t = editEl.querySelector('[data-itot="' + ci + '.' + ii + '"]'); if (t) { t.textContent = money(itemTotal(x)); } });
    });
    $('gSub').textContent = money(T.sub); $('gTot').textContent = money(T.total);
    $('gVat').textContent = money(T.vat); $('gVatP').textContent = +q.quote.vat || 0;
  }
  function onField(e) {
    var el = e.target, key = el.getAttribute && el.getAttribute('data-k');
    if (!key || !cur || !canEdit()) { return; }
    var v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.type === 'number') { v = v === '' ? 0 : parseFloat(v); }
    set(key, v);
    changed();
    refreshTotals(); schedulePreview();
    if (key === 'quote.number' || key === 'quote.clientName') { updateHead(); }
  }
  editEl.addEventListener('input', onField);
  editEl.addEventListener('change', function (e) { if (e.target.type === 'checkbox') { onField(e); } });

  function focusKey(k) { var el = editEl.querySelector('[data-k="' + k + '"]'); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus({ preventScroll: true }); } }
  editEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b || !cur) { return; }
    var act = b.getAttribute('data-act'), q = W(), c = +b.getAttribute('data-c'), i = +b.getAttribute('data-i');
    if (act === 'print') { flush(); renderPreview(); window.print(); return; }
    if (act === 'back') { flush(); showList(); return; }
    if (act === 'dup') { duplicate(cur.id); return; }
    if (act === 'bin') { toBin(cur.id, true); return; }
    if (act === 'restore') { toBin(cur.id, false); return; }
    if (!canEdit() || cur.deleted_at) { return; }
    switch (act) {
      case 'chAdd': q.chapters.push({ name: '', items: [it('', 'יח\'', 1, 0)] }); changed(); renderAll(); focusKey('ch.' + (q.chapters.length - 1) + '.name'); return;
      case 'chDel': if (!window.confirm('למחוק את כל הפרק "' + (q.chapters[c].name || '') + '" עם כל הסעיפים שבו?')) { return; } q.chapters.splice(c, 1); break;
      case 'itAdd': { var items = q.chapters[c].items = q.chapters[c].items || [], last = items[items.length - 1]; items.push(it('', last ? last.unit : 'יח\'', 1, 0)); changed(); renderAll(); focusKey('ch.' + c + '.items.' + (items.length - 1) + '.desc'); return; }
      case 'itDel': { var x = q.chapters[c].items[i]; if ((x.desc || x.price) && !window.confirm('למחוק את הסעיף הזה?')) { return; } q.chapters[c].items.splice(i, 1); break; }
      case 'logoUp': $('qLogoFile').click(); return;
      case 'logoDel':
        if (!window.confirm('להסיר את הלוגו מהמסמכים?')) { return; }
        API.saveLogo('').then(function () { logo = ''; renderAll(); }, function () { toast('הסרת הלוגו נכשלה'); });
        return;
      default: return;
    }
    changed(); renderAll();
  });
  editEl.addEventListener('change', function (e) {
    if (e.target.id !== 'qStatus' || !cur) { return; }
    var s = e.target.value;
    flush().then(function () { return API.update(cur.id, { status: s }); }).then(function (row) { cur.status = s; mergeRow(row); toast('הסטטוס עודכן: ' + STATUS[s]); },
      function () { e.target.value = cur.status; toast('עדכון הסטטוס נכשל'); });
  });
  // לוגו: מוקטן לגודל סביר, ואז משותף לכל ההצעות (כמו במערכת הקודמת)
  $('qLogoFile').addEventListener('change', function (e) {
    var file = e.target.files[0];
    e.target.value = '';
    if (!file || !canEdit()) { return; }
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var scale = Math.min(1, 900 / img.width, 400 / img.height);
      var cv = document.createElement('canvas'); cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
      var data = cv.toDataURL('image/png');
      API.saveLogo(data).then(function () { logo = data; advOpen = true; renderAll(); toast('✓ הלוגו נוסף'); }, function () { toast('שמירת הלוגו נכשלה'); });
    };
    img.onerror = function () { URL.revokeObjectURL(url); window.alert('לא הצלחתי לפתוח את התמונה. נסה קובץ PNG או JPG.'); };
    img.src = url;
  });
  // שם קובץ ה-PDF = מספר ההזמנה (כמו במערכת הקודמת)
  window.addEventListener('beforeprint', function () { if (cur) { document.title = (W().quote.title || 'הזמנת עבודה') + ' ' + String(W().quote.number || '').replace('/', '-'); } });
  window.addEventListener('afterprint', function () { document.title = 'מערכת הצעות מחיר | GAD MIVNIM'; });

  /* ================= מעבר בין רשימה להצעה ================= */
  function updateHead() {
    var t = editEl.querySelector('.q-editbar h2');
    if (t && cur) { t.textContent = 'Q-' + cur.number + ' · ' + (W().quote.clientName || 'לקוח חדש'); }
  }
  function renderAll() { renderEditor(); renderPreview(); }
  function openQuote(id, fresh) {
    flush();
    editEl.hidden = false; listEl.hidden = true;
    editEl.innerHTML = '<p class="adm-empty adm-card">טוען…</p>';
    return API.get(id).then(function (row) {
      mergeRow(row);
      cur = { id: row.id, number: row.number, status: row.status, inquiry_id: row.inquiry_id, deleted_at: row.deleted_at, w: toWork(row) };
      var edit = canEdit() && !row.deleted_at;
      editEl.innerHTML = '<div class="q-editbar">' +
          '<button type="button" class="adm-btn adm-btn-sm" data-act="back">→ כל ההצעות</button>' +
          '<h2 tabindex="-1"></h2>' +
          '<label class="adm-muted" for="qStatus">סטטוס</label><select class="adm-input" id="qStatus"' + (edit ? '' : ' disabled') + '>' +
            Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (row.status === k ? ' selected' : '') + '>' + STATUS[k] + '</option>'; }).join('') + '</select>' +
          (row.inquiry_id ? '<span class="adm-muted">נוצרה מפנייה</span>' : '') +
          '<span class="q-spacer"></span>' +
          (edit ? '<button type="button" class="adm-btn adm-btn-sm" data-act="dup">📋 שכפול</button><button type="button" class="adm-btn adm-btn-sm adm-btn-ghost" data-act="bin">לסל</button>' : '') +
          (canEdit() && row.deleted_at ? '<button type="button" class="adm-btn adm-btn-sm" data-act="restore">שחזור מהסל</button>' : '') +
          '<button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-act="print">🖨️ הדפסה / שמירה כ-PDF</button>' +
        '</div>' +
        (row.deleted_at ? '<p class="adm-note adm-note-warn">ההצעה בסל — אפשר לצפות ולהדפיס. כדי לערוך — שחזרו אותה.</p>' : '') +
        '<div class="q-layout"><aside class="q-editor"></aside>' +
        '<div class="q-preview"><p class="q-preview-title">👇 כך ייראה המסמך המודפס (מתעדכן תוך כדי הקלדה)</p><div class="qsheet"></div></div></div>';
      updateHead();
      renderAll();
      history.replaceState(null, '', 'quotes.html?id=' + encodeURIComponent(row.id));
      window.scrollTo(0, 0);
      saveState('', canEdit() ? 'נשמר ✓' : '');
      if (fresh) { focusKey('quote.clientName'); } else { editEl.querySelector('.q-editbar h2').focus({ preventScroll: true }); }
    }, function () { toast('פתיחת ההצעה נכשלה'); showList(); });
  }
  function showList() {
    cur = null;
    editEl.hidden = true; editEl.innerHTML = '';
    listEl.hidden = false;
    saveState('', '');
    history.replaceState(null, '', 'quotes.html');
    renderList();
    $('qTitle').focus({ preventScroll: true });
  }

  /* ================= פנייה → הצעה חדשה ================= */
  function fromInquiry(id) {
    return API.inquiry(id).then(function (r) {
      if (!r) { toast('הפנייה לא נמצאה'); return; }
      var name = [r.first_name, r.last_name].filter(Boolean).join(' ');
      var addr = [r.street, r.building].filter(Boolean).join(' ');
      var extra = [r.floor ? 'קומה ' + r.floor : '', r.apartment ? 'דירה ' + r.apartment : ''].filter(Boolean).join(', ');
      var full = [addr + (extra ? ' (' + extra + ')' : ''), r.city].filter(function (s) { return s && s.trim(); }).join(', ');
      var phone = String(r.phone || '');
      var mobile = /^0?5/.test(phone.replace(/\D/g, '').replace(/^972/, '0'));
      return newQuote({ clientName: name, phone: mobile ? '' : phone, mobile: mobile ? phone : '', email: r.email || '', clientAddress: full, siteAddress: full,
        contact: r.contact_person || '', role: r.contact_role || '' }, r.id);
    }, function () { toast('טעינת הפנייה נכשלה'); });
  }

  /* ================= כניסה / הרשאה ================= */
  function state(view) {
    app.hidden = view !== 'app';
    $('qState').hidden = view === 'app';
    $('qLoading').hidden = view !== 'loading';
    $('qError').hidden = view !== 'error';
    $('qDenied').hidden = view !== 'denied';
    $('qNoSession').hidden = view !== 'nosession';
  }
  // בלי הפניה שקטה: כל תקלה מוצגת בעברית, עם הסיבה הטכנית בשורה קטנה (עוזר לאתר תקלות)
  function fail(step, err) {
    var why = err && (err.message || err.code || err.error_description) || String(err || '');
    $('qErrorWhy').textContent = 'שלב: ' + step + (why ? ' — ' + why : '');
    if (window.console) { console.error('quotes: ' + step, err); }
    if (app.hidden) { state('error'); } else { toast('הטעינה נכשלה, נסו שוב'); }
  }
  function start() {
    state('loading');
    store.currentEditor().then(function (p) {
      if (!p) { state('nosession'); $('qNoSessionTitle').focus(); return; }
      return API.access().catch(function (e) { e.step = 'בדיקת ההרשאה (my_quote_access)'; throw e; }).then(function (a) {
        access = a;
        if (p.status !== 'approved' || a.level === 'none') { state('denied'); $('qDeniedTitle').focus(); return; }
        state('app');
        $('qViewOnly').hidden = a.level === 'manage';
        listEl.innerHTML = '<p class="adm-empty adm-card">טוען…</p>';
        return Promise.all([API.list().catch(function (e) { e.step = 'טעינת רשימת ההצעות'; throw e; }), API.settings().catch(function () { return { logo: '' }; })]).then(function (res) {
          rows = res[0]; logo = res[1].logo;
          var params = new URLSearchParams(location.search);
          var inq = params.get('inquiry'), id = params.get('id');
          if (inq && canEdit() && /^[0-9a-f-]{36}$/i.test(inq)) { history.replaceState(null, '', 'quotes.html'); renderList(); return fromInquiry(inq); }
          if (id && /^[0-9a-f-]{36}$/i.test(id)) { return openQuote(id); }
          renderList();
        });
      });
    }, function (e) { e = e || {}; e.step = e.step || 'בדיקת הכניסה'; throw e; }).catch(function (e) { fail(e && e.step || 'טעינה', e); });
  }
  $('qRetry').addEventListener('click', start);
  function logout() { flush().then(function () { return store.signOut(); }).then(function () { location.replace('manage.html'); }); }
  $('qLogout').addEventListener('click', logout);
  $('qDeniedOut').addEventListener('click', logout);
  start();
})();
