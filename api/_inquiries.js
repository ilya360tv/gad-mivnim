/* ==========================================================================
   פניות מטופס "שירות לקוחות" — action: 'submit-inquiry' ב-/api/upload-url (קובץ שמתחיל ב-"_" אינו נתיב;
   בתוכנית של Vercel מותרות 12 פונקציות).
   כאן, בשרת: אימות כל השדות, מלכודת בוטים, IP ו-user agent, ושמירה במפתח השירות דרך submit_inquiry
   (שם נאכפת גם מגבלת 5 פניות בשעה מאותה כתובת). התאריך נקבע במסד. בתשובה: ok + מספר פנייה בלבד.
   בקבלת פנייה לא נשלח שום דוא"ל. הודעות ללקוח נשלחות רק על ביקור (למטה), לפי הערוצים שבחר.
   לא נרשמים ללוג פרטים אישיים.
   ========================================================================== */
'use strict';
const crypto = require('crypto');
const { sb, requireUser, httpError, UUID } = require('./_supabase');
const { sendMail } = require('./_mailer');
const { sendWhatsApp } = require('./_notify');
const { visitMail } = require('./_email-templates');
const consultantPrices = require('./_consultant-prices');

// שמירה: פניות סגורות / ספאם נמחקות אחרי 24 חודשים (מתועד במדיניות הפרטיות)
const RETENTION_MONTHS = Math.min(120, Math.max(1, Number(process.env.INQUIRY_RETENTION_MONTHS) || 24));
const CLIENT_TYPES = ['private', 'business', 'house-committee'];
const PAYMENT_METHODS = ['card', 'bank-transfer'];
const DAY_PARTS = ['morning', 'noon', 'afternoon'];      // בוקר 8–12 / צהריים 12–15 / אחר הצהריים 15–19
const PREFERRED_DAYS = 60;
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

// מתי נוח לביקור (לא חובה): עד 3 תאריכים — ממחר ועד 60 יום (לפי ישראל), בלי שבת, בלי כפילויות
function preferredDates(value) {
  const bad = (message) => fail('bad_field:preferredDates', message);
  if (value === undefined || value === null) { return []; }
  if (!Array.isArray(value) || value.length > 3) { throw bad('אפשר לבחור עד 3 תאריכים'); }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const last = new Date(Date.parse(today + 'T12:00:00Z') + PREFERRED_DAYS * 86400000).toISOString().slice(0, 10);
  value.forEach((d, i) => {
    const t = typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T12:00:00Z') : null;
    if (!t || Number.isNaN(t.getTime()) || t.toISOString().slice(0, 10) !== d) { throw bad('תאריך לא תקין'); }
    if (d <= today) { throw bad('בחרו תאריך ממחר ואילך'); }
    if (d > last) { throw bad('אפשר לבחור תאריך עד 60 יום קדימה'); }
    if (t.getUTCDay() === 6) { throw bad('לא קובעים ביקורים בשבת'); }
    if (value.indexOf(d) !== i) { throw bad('התאריך הזה כבר נבחר'); }
  });
  return value;
}
function preferredTimes(value) {
  if (value === undefined || value === null) { return []; }
  if (!Array.isArray(value) || value.length > DAY_PARTS.length || value.some((v, i) => DAY_PARTS.indexOf(v) === -1 || value.indexOf(v) !== i)) {
    throw fail('bad_field:preferredTimes', 'בחירת חלק היום לא תקינה');
  }
  return DAY_PARTS.filter((v) => value.indexOf(v) !== -1);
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
  row.preferred_dates = preferredDates(body.preferredDates);
  row.preferred_times = preferredTimes(body.preferredTimes);
  // ערוצי העדכון: לפחות אחד. דף ישן שנשאר פתוח לא שולח את השדות — ברירת המחדל היא מייל
  const old = body.notifyEmail === undefined && body.notifyWhatsapp === undefined;
  row.notify_email = old || body.notifyEmail === true;
  row.notify_whatsapp = body.notifyWhatsapp === true;
  if (!row.notify_email && !row.notify_whatsapp) { throw fail('bad_field:notify', 'בחרו לפחות דרך אחת לקבלת עדכונים'); }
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

/* ==========================================================================
   ביקורים: קביעה / שינוי מועד / ביטול (צוות עם 'manage'), עדכון הלקוח, דף הלקוח (visit.html) ותזכורת יום לפני.
   מייל — אמיתי (_mailer.js). וואטסאפ — הדגמה בלבד (sendWhatsApp ב-_notify.js): נשמר הנוסח, והצוות שולח ידנית.
   כשל בשליחה לא מבטל את שמירת הביקור.
   ========================================================================== */
const SITE = 'https://gad-mivnim.vercel.app';
const TZ = 'Asia/Jerusalem';
const ACTIVE = 'status=in.(scheduled,rescheduled)';
const DAY_MS = 24 * 60 * 60 * 1000;
const pad = (n) => (n < 10 ? '0' : '') + n;

function zoned(date) {
  const p = {};
  new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(date).forEach((x) => { p[x.type] = x.value; });
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute };
}
// תאריך ושעה לפי שעון ישראל → זמן עולמי (כולל שעון קיץ). null = שעה שלא קיימת
function israelTime(day, time) {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day), b = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!a || !b) { return null; }
  const wall = Date.UTC(+a[1], +a[2] - 1, +a[3], +b[1], +b[2]);
  const offset = (t) => { const z = zoned(new Date(t)); return Date.UTC(z.y, z.mo - 1, z.d, z.h, z.mi) - t; };
  const utc = wall - offset(wall - offset(wall));
  const z = zoned(new Date(utc));
  return z.y === +a[1] && z.mo === +a[2] && z.d === +a[3] && z.h === +b[1] && z.mi === +b[2] ? new Date(utc) : null;
}
const dateText = (iso) => new Intl.DateTimeFormat('he-IL', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
const timeText = (iso) => { const z = zoned(new Date(iso)); return pad(z.h) + ':' + pad(z.mi); };
const linkOf = (token) => SITE + '/visit.html?t=' + token;
const addressOf = (q) => (q.street + ' ' + q.building + ', ' + q.city + ' (קומה ' + q.floor + ', דירה ' + q.apartment + ')').slice(0, 300);

const stampUtc = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const endOf = (v) => new Date(new Date(v.starts_at).getTime() + v.duration_min * 60000);
const titleOf = (v) => 'ביקור GAD MIVNIM – ' + v.consultant;
function googleUrl(v) {
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: titleOf(v), dates: stampUtc(v.starts_at) + '/' + stampUtc(endOf(v)),
    location: v.address, details: 'אישור / בקשה לשינוי מועד: ' + linkOf(v.customer_token) }).toString();
}
// קובץ יומן (RFC 5545): בריחה לתווים מיוחדים, וקיפול שורות עד 75 בתים בלי לחתוך תו
function icsText(v, kind) {
  const clean = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const fold = (line) => {
    const out = ['']; let size = 0;
    for (const ch of line) {
      const n = Buffer.byteLength(ch, 'utf8');
      if (size + n > 73) { out.push(' '); size = 1; }
      out[out.length - 1] += ch; size += n;
    }
    return out.join('\r\n');
  };
  const cancel = kind === 'cancelled';
  const organizer = process.env.GMAIL_USER ? ['ORGANIZER;CN=GAD MIVNIM:mailto:' + process.env.GMAIL_USER] : [];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GAD MIVNIM//Visits//HE', 'CALSCALE:GREGORIAN', 'METHOD:' + (cancel ? 'CANCEL' : 'PUBLISH'), 'BEGIN:VEVENT',
    'UID:visit-' + v.id + '@gad-mivnim.vercel.app', 'SEQUENCE:' + v.sequence, 'DTSTAMP:' + stampUtc(new Date()), 'DTSTART:' + stampUtc(v.starts_at), 'DTEND:' + stampUtc(endOf(v)),
    'SUMMARY:' + clean(titleOf(v)), 'LOCATION:' + clean(v.address)].concat(cancel ? [] : ['DESCRIPTION:' + clean('אישור / בקשה לשינוי מועד: ' + linkOf(v.customer_token))], organizer,
    ['STATUS:' + (cancel ? 'CANCELLED' : 'CONFIRMED'), 'END:VEVENT', 'END:VCALENDAR']).map(fold).join('\r\n') + '\r\n';
}
function whatsAppText(kind, q, v) {
  const head = { scheduled: 'הביקור שלכם נקבע', rescheduled: 'מועד הביקור שלכם עודכן', cancelled: 'הביקור שלכם בוטל', reminder: 'תזכורת: מחר ביקור אצלכם' }[kind];
  return ['שלום ' + q.first_name + ', כאן GAD MIVNIM.', head + ':', dateText(v.starts_at) + ' בשעה ' + timeText(v.starts_at) + ' (כ-' + v.duration_min + ' דקות)',
    'כתובת: ' + v.address, 'יועץ: ' + v.consultant,
    kind === 'cancelled' ? 'לקביעת מועד חדש אפשר לפנות אלינו.' : 'לאישור או בקשה לשינוי מועד:\n' + linkOf(v.customer_token),     // הקישור בשורה משלו (לא מתהפך בעברית)
    'נשלחים אליכם רק עדכונים על הפנייה והביקור – לא פרסומות.'].join('\n');
}
function mailProblem(e) {
  const code = String(e && e.code || '');
  if (code === 'mail_not_configured') { return 'שליחת המייל לא מוגדרת בשרת (GMAIL_USER / GMAIL_APP_PASSWORD).'; }
  if (code === 'bad_recipient') { return 'כתובת המייל של הלקוח לא תקינה.'; }
  if (code === 'EAUTH' || e.responseCode === 534 || e.responseCode === 535) { return 'Google דחה את ההתחברות לתיבת הדואר.'; }
  return 'המייל לא נשלח (תקלה בשרת הדואר).';
}
// עדכון הלקוח לפי בחירתו. מחזיר את הרשומות שנשמרו
async function notifyVisit(q, v, kind) {
  const rows = [];
  if (q.notify_email) {
    const mail = visitMail(kind, { name: q.first_name, dateText: dateText(v.starts_at), timeText: timeText(v.starts_at), duration: v.duration_min, address: v.address,
      consultant: v.consultant, googleUrl: googleUrl(v), linkUrl: linkOf(v.customer_token) });
    const row = { visit_id: v.id, channel: 'email', kind: kind, status: 'sent', message_text: (mail.subject + '\n\n' + mail.text).slice(0, 4000), error: null };
    try {
      await sendMail({ to: q.email, subject: mail.subject, html: mail.html, text: mail.text, attachments: [{ filename: 'visit.ics', content: icsText(v, kind),
        contentType: 'text/calendar; charset=utf-8; method=' + (kind === 'cancelled' ? 'CANCEL' : 'PUBLISH') }] });
    } catch (e) { row.status = 'failed'; row.error = mailProblem(e); }
    rows.push(row);
  }
  if (q.notify_whatsapp) {
    const message = whatsAppText(kind, q, v);
    let r;
    try { r = await sendWhatsApp(q.phone, message); } catch (e) { r = { status: 'failed' }; }
    rows.push({ visit_id: v.id, channel: 'whatsapp', kind: kind, status: r.status, message_text: message.slice(0, 4000), error: r.status === 'failed' ? 'שליחת הוואטסאפ נכשלה.' : null });
  }
  if (rows.length) {
    await sb('/rest/v1/visit_notifications', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: rows })
      .catch(() => { console.error('visit_notification_log_fail'); });
  }
  return rows.map((r) => ({ channel: r.channel, kind: r.kind, status: r.status, error: r.error }));
}

const first = (rows) => (rows && rows[0]) || null;
const inquiryById = async (id) => first(await sb('/rest/v1/inquiries?select=*&id=eq.' + id));
const addNote = (inquiryId, authorId, text) => sb('/rest/v1/inquiry_notes', { method: 'POST', headers: { Prefer: 'return=minimal' },
  body: { inquiry_id: inquiryId, author_id: authorId, body: text.slice(0, 4000), kind: 'note' } }).catch(() => { console.error('visit_note_fail'); });
const patch = (path, body) => sb(path, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: body });

// action: visit-save { inquiryId, date: 'YYYY-MM-DD', time: 'HH:MM', duration, consultant } — קביעה, או שינוי מועד אם כבר יש ביקור
async function saveVisit(req, body) {
  const user = await requireInquiries(req, 'manage');
  const id = String(body.inquiryId || '');
  if (!UUID.test(id)) { throw fail('bad_id', 'הפנייה לא נמצאה'); }
  const q = await inquiryById(id);
  if (!q) { throw fail('not_found', 'הפנייה לא נמצאה', 404); }
  if (q.status === 'spam') { throw fail('spam', 'הפנייה מסומנת כספאם — בטלו את הסימון לפני קביעת ביקור'); }
  const starts = israelTime(String(body.date || ''), String(body.time || ''));
  if (!starts) { throw fail('bad_field:date', 'בחרו תאריך ושעה תקינים'); }
  if (starts.getTime() <= Date.now()) { throw fail('bad_field:date', 'המועד שנבחר כבר עבר'); }
  if (starts.getTime() > Date.now() + 366 * DAY_MS) { throw fail('bad_field:date', 'אפשר לקבוע ביקור עד שנה מראש'); }
  if (new Date(String(body.date) + 'T12:00:00Z').getUTCDay() === 6) { throw fail('bad_field:date', 'לא קובעים ביקורים בשבת'); }
  const duration = Number(body.duration);
  if (!Number.isInteger(duration) || duration < 15 || duration > 480) { throw fail('bad_field:duration', 'משך הביקור: 15 עד 480 דקות'); }
  let active = first(await sb('/rest/v1/visits?select=*&inquiry_id=eq.' + id + '&' + ACTIVE));
  const consultant = String(body.consultant || '').trim();
  if (!consultant || consultant.length > 80) { throw fail('bad_field:consultant', 'בחרו יועץ'); }
  if (!active || consultant !== active.consultant) {
    let catalog;
    try { catalog = await consultantPrices.list(); } catch (e) { throw fail('catalog', 'לא ניתן לטעון כרגע את רשימת היועצים. נסו שוב.', 502); }
    if (!((catalog && catalog.consultants) || []).some((c) => c.label === consultant)) { throw fail('bad_field:consultant', 'היועץ שנבחר לא ברשימה'); }
  }
  // ביקור שמועדו עבר נשאר בהיסטוריה כ"בוצע", והקביעה החדשה היא ביקור נוסף
  if (active && new Date(active.starts_at).getTime() <= Date.now()) {
    await patch('/rest/v1/visits?id=eq.' + active.id + '&' + ACTIVE, { status: 'done', updated_at: new Date().toISOString() });
    active = null;
  }
  const fields = { starts_at: starts.toISOString(), duration_min: duration, consultant: consultant, address: addressOf(q), updated_at: new Date().toISOString() };
  let visit, kind;
  if (active) {
    if (new Date(active.starts_at).getTime() === starts.getTime() && active.duration_min === duration && active.consultant === consultant) {
      throw fail('no_change', 'לא שונה דבר בביקור');
    }
    kind = 'rescheduled';
    visit = first(await patch('/rest/v1/visits?id=eq.' + active.id + '&' + ACTIVE + '&sequence=eq.' + active.sequence,
      Object.assign(fields, { status: 'rescheduled', sequence: active.sequence + 1, customer_response: 'none', customer_note: null, responded_at: null })));
    if (!visit) { throw fail('conflict', 'הביקור השתנה בינתיים — רעננו ונסו שוב', 409); }
  } else {
    kind = 'scheduled';
    try {
      visit = first(await sb('/rest/v1/visits', { method: 'POST', headers: { Prefer: 'return=representation' },
        body: Object.assign(fields, { inquiry_id: id, status: 'scheduled', created_by: user.id, customer_token: crypto.randomBytes(32).toString('base64url') }) }));
    } catch (e) {
      if (/duplicate|unique/i.test(String(e.detail))) { throw fail('conflict', 'כבר נקבע ביקור לפנייה הזו — רעננו', 409); }
      throw e;
    }
  }
  if (q.status !== 'visit_scheduled') { await patch('/rest/v1/inquiries?id=eq.' + id, { status: 'visit_scheduled' }); }
  await addNote(id, user.id, (kind === 'scheduled' ? 'נקבע ביקור' : 'עודכן מועד הביקור') + ': ' + dateText(visit.starts_at) + ' ' + timeText(visit.starts_at) + ' · ' + visit.consultant);
  return { ok: true, kind: kind, notifications: await notifyVisit(q, visit, kind) };
}

// action: visit-cancel { visitId }
async function cancelVisit(req, body) {
  const user = await requireInquiries(req, 'manage');
  const id = String(body.visitId || '');
  if (!UUID.test(id)) { throw fail('bad_id', 'הביקור לא נמצא'); }
  const current = first(await sb('/rest/v1/visits?select=*&id=eq.' + id + '&' + ACTIVE));
  if (!current) { throw fail('conflict', 'הביקור כבר בוטל או לא קיים', 409); }
  if (new Date(current.starts_at).getTime() <= Date.now()) { throw fail('past', 'מועד הביקור כבר עבר — אי אפשר לבטל אותו', 409); }
  const visit = first(await patch('/rest/v1/visits?id=eq.' + id + '&' + ACTIVE, { status: 'cancelled', sequence: current.sequence + 1, updated_at: new Date().toISOString() }));
  if (!visit) { throw fail('conflict', 'הביקור כבר בוטל', 409); }
  const q = await inquiryById(visit.inquiry_id);
  if (q && q.status === 'visit_scheduled') { await patch('/rest/v1/inquiries?id=eq.' + q.id, { status: 'in_progress' }); }
  await addNote(visit.inquiry_id, user.id, 'הביקור בוטל: ' + dateText(visit.starts_at) + ' ' + timeText(visit.starts_at));
  return { ok: true, kind: 'cancelled', notifications: q ? await notifyVisit(q, visit, 'cancelled') : [] };
}

/* ---------- דף הלקוח (ציבורי, לפי הקישור) ---------- */
async function limit(req, kind, max) {
  const allowed = await sb('/rest/v1/rpc/visit_link_allow', { method: 'POST', body: { p_ip: clientIp(req), p_kind: kind, p_limit: max } });
  if (allowed !== true) { throw fail('rate', 'יותר מדי ניסיונות. נסו שוב בעוד שעה.', 429); }
}
async function visitByToken(token) {
  const bad = () => fail('bad_link', 'הקישור אינו תקין', 404);
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{32,64}$/.test(token)) { throw bad(); }
  const v = first(await sb('/rest/v1/visits?select=*&customer_token=eq.' + token));
  if (!v) { throw bad(); }
  if (Date.now() > new Date(v.starts_at).getTime() + 2 * DAY_MS) { throw fail('expired', 'תוקף הקישור פג', 410); }
  return v;
}
const open = (v) => v.status === 'scheduled' || v.status === 'rescheduled';
// רק פרטי הביקור — בלי שם, טלפון או כל פרט אחר מהפנייה
const publicVisit = (v) => ({ startsAt: v.starts_at, dateText: dateText(v.starts_at), timeText: timeText(v.starts_at), duration: v.duration_min, consultant: v.consultant,
  address: v.address, state: v.status === 'cancelled' ? 'cancelled' : v.status === 'done' ? 'done' : 'active', moved: v.status === 'rescheduled',
  response: v.customer_response, canRespond: open(v) && new Date(v.starts_at).getTime() > Date.now() });

// action: visit-view { token }
async function viewVisit(req, body) {
  await limit(req, 'view', 30);
  return { ok: true, visit: publicVisit(await visitByToken(body.token)) };
}
// action: visit-respond { token, startsAt, answer: 'confirmed' | 'change_requested', note? }
async function respondVisit(req, body) {
  await limit(req, 'respond', 10);
  const answer = String(body.answer || '');
  if (answer !== 'confirmed' && answer !== 'change_requested') { throw fail('bad_answer', 'תשובה לא תקינה'); }
  const note = answer === 'change_requested' ? text(body, 'note', 500, { required: false, multiline: true, label: 'הערה' }) : '';
  const v = await visitByToken(body.token);
  if (!publicVisit(v).canRespond) { throw fail('closed', 'אי אפשר להשיב על הביקור הזה', 409); }
  // הלקוח משיב על המועד שהוא רואה: אם שונה בינתיים — מציגים את החדש
  if (new Date(String(body.startsAt || '')).getTime() !== new Date(v.starts_at).getTime()) { throw fail('changed', 'מועד הביקור עודכן — בדקו את המועד החדש', 409); }
  const saved = first(await patch('/rest/v1/visits?id=eq.' + v.id + '&' + ACTIVE + '&sequence=eq.' + v.sequence,
    { customer_response: answer, customer_note: note || null, responded_at: new Date().toISOString(), updated_at: new Date().toISOString() }));
  if (!saved) { throw fail('changed', 'מועד הביקור עודכן — בדקו את המועד החדש', 409); }
  if (v.customer_response !== answer || (v.customer_note || '') !== note) {
    await addNote(v.inquiry_id, null, answer === 'confirmed' ? 'הלקוח אישר את הביקור' : 'הלקוח ביקש לשנות את מועד הביקור' + (note ? ': ' + note : ''));
  }
  return { ok: true, visit: publicVisit(saved) };
}

/* ---------- תזכורת יום לפני, ב-09:00 (Vercel cron → GET /api/upload-url?view=visit-reminders) ---------- */
// שני תזמונים ב-vercel.json (קיץ / חורף); רץ רק בבוקר לפי שעון ישראל, וכל ביקור מקבל תזכורת פעם אחת.
// אם מוגדר CRON_SECRET ב-Vercel — נדרשת הכותרת ש-Vercel שולח איתו.
async function reminders(req) {
  const secret = process.env.CRON_SECRET || '';
  if (secret && String(req.headers.authorization || '') !== 'Bearer ' + secret) { throw fail('not_allowed', 'אין הרשאה', 401); }
  const now = zoned(new Date());
  if (now.h < 9 || now.h > 11) { return { ok: true, skipped: 'not_morning' }; }
  const dayKey = (n) => new Date(Date.UTC(now.y, now.mo - 1, now.d + n)).toISOString().slice(0, 10);
  const claimed = await sb('/rest/v1/rpc/visits_claim_reminders', { method: 'POST',
    body: { p_from: israelTime(dayKey(1), '00:00').toISOString(), p_to: israelTime(dayKey(2), '00:00').toISOString() } });
  let done = 0;
  for (const v of claimed || []) {
    const q = await inquiryById(v.inquiry_id).catch(() => null);
    if (!q || q.status === 'spam') { continue; }
    await notifyVisit(q, v, 'reminder');
    done++;
  }
  return { ok: true, reminders: done };
}

module.exports = { submit, purge, maintenance, requireInquiries, isOwner, LEVELS, RETENTION_MONTHS,
  saveVisit, cancelVisit, viewVisit, respondVisit, reminders, israelTime, icsText };
