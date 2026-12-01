/* ==========================================================================
   פניות מטופס "שירות לקוחות" — action: 'submit-inquiry' ב-/api/upload-url (קובץ שמתחיל ב-"_" אינו נתיב;
   בתוכנית של Vercel מותרות 12 פונקציות).
   כאן, בשרת: אימות כל השדות, מלכודת בוטים, IP ו-user agent, ושמירה במפתח השירות דרך submit_inquiry
   (שם נאכפת גם מגבלת 5 פניות בשעה מאותה כתובת). התאריך נקבע במסד. בתשובה: ok + מספר פנייה בלבד.
   לא נשלח שום דוא"ל — לא למנהל ולא ללקוח. לא נרשמים ללוג פרטים אישיים.
   ========================================================================== */
'use strict';
const { sb, requireUser, httpError } = require('./_supabase');
const consultantPrices = require('./_consultant-prices');

// שמירה: פניות סגורות / ספאם נמחקות אחרי 24 חודשים (מתועד במדיניות הפרטיות)
const RETENTION_MONTHS = Math.min(120, Math.max(1, Number(process.env.INQUIRY_RETENTION_MONTHS) || 24));
const CLIENT_TYPES = ['private', 'business', 'house-committee'];
const PAYMENT_METHODS = ['card', 'bank-transfer'];
const LEVELS = ['none', 'view', 'manage'];
const OWNER_EMAIL = 'gadmivnim.website@gmail.com';            // בעל המערכת (כמו במסד: private.inquiries_owner)
const isOwner = (user) => String(user && user.email || '').toLowerCase() === OWNER_EMAIL;

function fail(code, message, status) {
  const e = httpError(status || 400, code);
  e.he = message;
  return e;
}

// טקסט נקי: בלי תווי בקרה; ארוך מדי = שגיאה (לא קוטעים בשקט)
function text(body, key, max, { required = true, multiline = false, label = '' } = {}) {
  const raw = body[key] == null ? '' : body[key];
  if (typeof raw !== 'string') { throw fail('bad_field:' + key, 'ערך לא תקין בשדה ' + label); }
  // התו U+FFFD = בקשה שלא נשלחה ב-UTF-8 (העברית כבר אבדה). לא שומרים טקסט שבור
  if (raw.indexOf('�') !== -1) { throw fail('bad_field:' + key, 'הטקסט בשדה ' + label + ' הגיע בקידוד לא תקין – כתבו אותו מחדש'); }
  const controls = multiline ? /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g : /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g;
  const v = raw.replace(/\r\n?/g, '\n').replace(controls, ' ').trim();
  if (!v && required) { throw fail('bad_field:' + key, 'יש למלא ' + label); }
  if (v.length > max) { throw fail('bad_field:' + key, 'השדה ' + label + ' ארוך מדי (עד ' + max + ' תווים)'); }
  return v;
}

// נייד ישראלי: 05X-XXXXXXX (מותר גם עם רווחים, מקפים או +972)
function mobile(raw) {
  const s = String(raw || '').replace(/[\s\-().]/g, '').replace(/^\+972/, '0');
  return /^05\d{8}$/.test(s) ? s : '';
}
const emailOk = (v) => v.length <= 200 && /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]{2,}$/.test(v) && !/@users\.gad-mivnim\.app$/i.test(v);

function clientIp(req) {
  const xf = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return String(xf || req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || '').slice(0, 64);
}

// שם היועץ שנבחר (כפי שהוא ברשימה ברגע השליחה). אם הרשימה לא זמינה — נשמר המזהה, והפנייה לא הולכת לאיבוד
async function serviceName(id) {
  if (!id) { return ''; }
  if (!/^[a-z][a-z0-9-]{0,79}$/.test(id)) { throw fail('bad_field:serviceType', 'סוג היועץ שנבחר לא תקין'); }
  let catalog;
  try { catalog = await consultantPrices.list(); } catch (e) { return id; }
  const found = ((catalog && catalog.consultants) || []).find((c) => c.id === id);
  if (!found) { throw fail('bad_field:serviceType', 'היועץ שנבחר כבר לא ברשימה – בחרו יועץ מחדש'); }
  return String(found.label).slice(0, 80);
}

async function submit(req, body) {
  // מלכודת בוטים: שדה נסתר שאדם לא רואה. בוט מקבל "הצלחה" בלי שנשמר כלום
  if (body.botField) { return { ok: true, number: null }; }

  const row = {
    first_name: text(body, 'firstName', 60, { label: 'שם' }),
    last_name: text(body, 'lastName', 60, { label: 'שם משפחה' }),
    phone: mobile(text(body, 'phone', 20, { label: 'טלפון' })),
    email: text(body, 'email', 200, { label: 'דוא"ל' }),
    city: text(body, 'city', 80, { label: 'עיר' }),
    street: text(body, 'street', 120, { label: 'כתובת' }),
    building: text(body, 'building', 20, { label: 'מספר בניין' }),
    floor: text(body, 'floor', 20, { label: 'קומה' }),
    apartment: text(body, 'apartment', 20, { label: 'מספר דירה' }),
    client_type: String(body.clientType || ''),
    contact_person: text(body, 'contactPerson', 120, { required: false, label: 'איש קשר' }),
    contact_role: text(body, 'contactRole', 120, { required: false, label: 'תפקיד' }),
    payment_method: String(body.paymentMethod || ''),
    message: text(body, 'message', 4000, { multiline: true, label: 'מהות הפנייה' })
  };
  if (!row.phone) { throw fail('bad_field:phone', 'מספר טלפון לא תקין – יש להזין 10 ספרות (05X-XXXXXXX)'); }
  if (!emailOk(row.email)) { throw fail('bad_field:email', 'כתובת דוא"ל לא תקינה'); }
  if (CLIENT_TYPES.indexOf(row.client_type) === -1) { throw fail('bad_field:clientType', 'בחרו סוג לקוח'); }
  if (row.payment_method && PAYMENT_METHODS.indexOf(row.payment_method) === -1) { throw fail('bad_field:paymentMethod', 'אמצעי התשלום לא תקין'); }
  if (body.consentPrivacy !== true) { throw fail('bad_field:consentPrivacy', 'יש לאשר את מדיניות הפרטיות'); }

  row.consent_privacy = true;
  row.service_type = await serviceName(typeof body.serviceType === 'string' ? body.serviceType : '');
  row.source_page = typeof body.sourcePage === 'string' && /^\/[A-Za-z0-9._\/-]{0,150}$/.test(body.sourcePage) ? body.sourcePage : '';
  row.ip = clientIp(req);
  row.user_agent = String(req.headers['user-agent'] || '').slice(0, 500);

  let number;
  try {
    number = await sb('/rest/v1/rpc/submit_inquiry', { method: 'POST', body: { p: row } });
  } catch (e) {
    if (/inquiry_rate_limited/.test(String(e.detail))) {
      throw fail('rate', 'נשלחו יותר מדי פניות. נסו שוב בעוד שעה, או התקשרו אלינו.', 429);
    }
    console.error('submit_inquiry_fail', e.status || 'error');
    throw fail('inquiry_not_saved', 'לא הצלחנו לשמור את הפנייה. נסו שוב או התקשרו אלינו.', 502);
  }
  if (!Number.isInteger(number)) { throw fail('inquiry_not_saved', 'לא הצלחנו לשמור את הפנייה. נסו שוב או התקשרו אלינו.', 502); }
  return { ok: true, number: number };
}

// הקורא חייב להיות צוות פעיל עם inquiries_access מתאים (או בעל המערכת) — נבדק כאן, לא סומכים על הדפדפן
async function requireInquiries(req, level) {
  const user = await requireUser(req);
  const rows = await sb('/rest/v1/profiles?select=role,status,inquiries_access&id=eq.' + encodeURIComponent(user.id));
  const p = rows && rows[0];
  const staff = !!p && p.status === 'approved' && ['admin', 'editor', 'staff'].indexOf(p.role) !== -1;
  const mine = !staff ? 'none' : (isOwner(user) && p.role === 'admin' ? 'manage' : p.inquiries_access);
  if (LEVELS.indexOf(mine) < LEVELS.indexOf(level)) { throw fail('no_inquiries_access', 'אין לכם הרשאה למערכת ניהול הפניות', 403); }
  return user;
}

// נקרא בטעינת מערכת ניהול הפניות (action: inquiries-maintenance) — שמירה לפי מדיניות הפרטיות
async function maintenance(req) {
  await requireInquiries(req, 'manage');
  await purge();
  return { ok: true };
}

// נקרא גם מניקוי הקבצים שרץ בטעינת מערכת ניהול הקבלנים
async function purge() {
  return sb('/rest/v1/rpc/inquiries_purge', { method: 'POST', body: { p_months: RETENTION_MONTHS } });
}

module.exports = { submit, purge, maintenance, requireInquiries, isOwner, LEVELS, RETENTION_MONTHS };
