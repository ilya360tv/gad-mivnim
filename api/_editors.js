/* ==========================================================================
   ניהול משתמשים (מנהלים ומנהלי תוכן) — מנהל בלבד. לא נתיב עצמאי: מחובר ל-/api/upload-url כ-action
   (מגבלת 12 הפונקציות של Vercel; כבר יש 12 קבצים ב-api/).
     editors-list     → { owner, editors: [{ id, email, role, status, can_publish, inquiries_access, quotes_access, is_owner, last_sign_in_at, self }] }
     editors-create   → { email, role: 'editor'|'admin', password, inquiriesAccess? }  חשבון מאושר עם הסיסמה שהמנהל קבע; בלי שום מייל
                        editor = מנהל תוכן (can_publish)
     editors-inquiries → { id, level: 'none'|'view'|'manage' }  הגישה למערכת ניהול הפניות — בעל המערכת בלבד
     editors-quotes    → { id, level: 'none'|'view'|'manage' }  הגישה למערכת הצעות המחיר — בעל המערכת בלבד
     editors-password → { id, password }  סיסמה חדשה; Supabase מנתק את המשתמש מכל ההתחברויות באותה פעולה
     editors-set      → { id, status: 'approved'|'suspended' }
     editors-remove   → { id }  מוחק את חשבון ההתחברות ואת הפרופיל; התוכן נשאר
   כללים: מנהל לא משבית ולא מוחק את עצמו; תמיד נשאר מנהל פעיל; קבלנים לא נגישים מכאן.
   את חשבון בעל המערכת (סיסמה / השבתה / מחיקה) משנה רק בעל המערכת — אחרת אפשר היה לעקוף את הרשאת הפניות.
   הסיסמה עוברת ל-Supabase Auth בלבד: לא נשמרת בטבלאות שלנו, לא נכתבת ללוג ולא חוזרת בתשובה.
   ========================================================================== */
'use strict';
const { sb, requireAdmin, httpError, UUID } = require('./_supabase');
const { isOwner, LEVELS } = require('./_inquiries');

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const EXISTS = 'המשתמש כבר קיים';

function he(status, code, message) {
  const e = httpError(status, code);
  e.he = message;
  return e;
}

// אותם כללים כמו בדפדפן. 72 בתים = המגבלה של Supabase Auth
function checkPassword(value) {
  const p = typeof value === 'string' ? value : '';
  if (p.length < 12) { throw he(400, 'bad_password', 'הסיסמה חייבת להכיל לפחות 12 תווים'); }
  if (!/[A-Za-z֐-׿]/.test(p) || !/[0-9]/.test(p)) { throw he(400, 'bad_password', 'הסיסמה חייבת להכיל לפחות אות אחת וספרה אחת'); }
  if (Buffer.byteLength(p, 'utf8') > 72) { throw he(400, 'bad_password', 'הסיסמה ארוכה מדי — עד 72 תווים'); }
  return p;
}

// שגיאת Supabase Auth → הודעה בעברית (בלי להעביר הלאה את הטקסט המקורי)
function authError(e, fallback) {
  const detail = String(e && e.detail || '');
  if (/already|registered|exists/i.test(detail)) { return he(409, 'email_in_use', EXISTS); }
  if (/password/i.test(detail)) { return he(400, 'bad_password', 'הסיסמה נדחתה כחלשה או מוכרת — יש לבחור סיסמה אחרת'); }
  return he(502, 'auth_failed', fallback);
}

const authUser = (id) => sb('/auth/v1/admin/users/' + id).catch(() => null);

async function list(me) {
  const rows = await sb('/rest/v1/profiles?select=id,role,status,can_publish,inquiries_access,quotes_access,created_at&role=in.(admin,editor)&order=created_at.asc');
  const out = [];
  for (const p of rows || []) {
    const u = await authUser(p.id);
    const owner = isOwner(u);
    out.push({ id: p.id, email: u && u.email || '', role: p.role, status: p.status, can_publish: p.role === 'admin' || !!p.can_publish,
      inquiries_access: owner ? 'manage' : p.inquiries_access || 'none', quotes_access: owner ? 'manage' : p.quotes_access || 'none', is_owner: owner,
      last_sign_in_at: u && u.last_sign_in_at || null, self: p.id === me.id });
  }
  return { editors: out, owner: isOwner(me) };
}

// כל החשבונות, עמוד אחרי עמוד — כתובת קיימת (מנהל / קבלן / צוות) לא מקבלת תפקיד חדש
async function emailExists(email) {
  for (let page = 1; page <= 100; page++) {
    const found = await sb('/auth/v1/admin/users?per_page=200&page=' + page);
    const users = found && found.users || [];
    if (users.some((u) => String(u.email || '').toLowerCase() === email)) { return true; }
    if (users.length < 200) { return false; }
  }
  throw httpError(502, 'too_many_users');
}

function checkLevel(value) {
  const level = String(value || 'none');
  if (LEVELS.indexOf(level) === -1) { throw he(400, 'bad_level', 'רמת הגישה לפניות לא תקינה'); }
  return level;
}
const ownerOnly = () => he(403, 'owner_only', 'רק בעל המערכת יכול לקבוע גישה למערכת ניהול הפניות');

async function create(body, me) {
  const email = String(body.email || '').trim().toLowerCase();
  const role = String(body.role || '');
  if (!EMAIL_RE.test(email)) { throw he(400, 'bad_email', 'כתובת המייל לא תקינה'); }
  if (role !== 'editor' && role !== 'admin') { throw he(400, 'bad_role', 'יש לבחור תפקיד'); }
  const password = checkPassword(body.password);
  const level = checkLevel(body.inquiriesAccess);
  if (level !== 'none' && !isOwner(me)) { throw ownerOnly(); }
  if (await emailExists(email)) { throw he(409, 'email_in_use', EXISTS); }
  let user;
  try {
    user = await sb('/auth/v1/admin/users', { method: 'POST', body: { email: email, password: password, email_confirm: true } });
  } catch (e) {
    throw authError(e, 'יצירת המשתמש נכשלה, נסו שוב');
  }
  if (!user || !user.id) { throw httpError(502, 'auth_failed'); }
  try {
    await sb('/rest/v1/profiles?on_conflict=id', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: Object.assign({ id: user.id, role: role, status: 'approved', subscription: 'none', can_publish: true, fields: [] },
        level === 'none' ? {} : { inquiries_access: level })
    });
  } catch (e) {                                       // בלי פרופיל אין הרשאות — מבטלים את החשבון כדי שאפשר יהיה לנסות שוב
    await sb('/auth/v1/admin/users/' + user.id, { method: 'DELETE' }).catch(() => {});
    throw he(502, 'profile_failed', 'יצירת המשתמש נכשלה, נסו שוב');
  }
  return { id: user.id, email: email };
}

// המשתמש שעליו פועלים: לא אני, ורק מנהל או מנהל תוכן
async function target(body, me, allowSelf) {
  const id = String(body.id || '');
  if (!UUID.test(id)) { throw httpError(400, 'bad_id'); }
  if (!allowSelf && id.toLowerCase() === String(me.id).toLowerCase()) { throw he(400, 'cannot_change_self', 'אי אפשר להשבית או למחוק את החשבון של עצמך'); }
  const rows = await sb('/rest/v1/profiles?select=id,role,status&id=eq.' + id);
  const p = rows && rows[0];
  if (!p || (p.role !== 'admin' && p.role !== 'editor')) { throw he(404, 'not_found', 'המשתמש לא נמצא'); }
  if (!isOwner(me) && isOwner(await authUser(p.id))) { throw he(403, 'owner_protected', 'את חשבון בעל המערכת יכול לשנות רק בעל המערכת'); }
  return p;
}

async function inquiriesAccess(body, me) {
  if (!isOwner(me)) { throw ownerOnly(); }
  const level = checkLevel(body.level);
  const p = await target(body, me);                    // לא על עצמו: לבעל המערכת תמיד ניהול מלא
  await sb('/rest/v1/profiles?id=eq.' + p.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { inquiries_access: level } });
  return { id: p.id, level: level };
}

async function quotesAccess(body, me) {
  if (!isOwner(me)) { throw ownerOnly(); }
  const level = checkLevel(body.level);
  const p = await target(body, me);
  await sb('/rest/v1/profiles?id=eq.' + p.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { quotes_access: level } });
  return { id: p.id, level: level };
}

// לפני השבתה / מחיקה של מנהל פעיל: חייב להישאר מנהל פעיל אחר (שאישר את המייל). אותו כלל נאכף גם במסד.
async function keepOneAdmin(p) {
  if (p.role !== 'admin' || p.status !== 'approved') { return; }
  const rows = await sb('/rest/v1/profiles?select=id&role=eq.admin&status=eq.approved&id=neq.' + p.id);
  for (const r of rows || []) {
    const u = await authUser(r.id);
    if (u && (u.email_confirmed_at || u.confirmed_at)) { return; }
  }
  throw he(409, 'last_admin', 'חייב להישאר לפחות מנהל פעיל אחד');
}

async function set(body, me) {
  const status = String(body.status || '');
  if (status !== 'approved' && status !== 'suspended') { throw httpError(400, 'bad_status'); }
  const p = await target(body, me);
  if (status === 'suspended') { await keepOneAdmin(p); }
  await sb('/rest/v1/profiles?id=eq.' + p.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { status: status } });
  return { id: p.id, status: status };
}

async function password(body, me) {
  const value = checkPassword(body.password);
  const p = await target(body, me, true);             // מנהל רשאי להחליף גם את הסיסמה של עצמו
  try {
    await sb('/auth/v1/admin/users/' + p.id, { method: 'PUT', body: { password: value, email_confirm: true } });
  } catch (e) {
    throw authError(e, 'החלפת הסיסמה נכשלה, נסו שוב');
  }
  return { id: p.id };
}

async function remove(body, me) {
  const p = await target(body, me);
  await keepOneAdmin(p);
  try {
    await sb('/auth/v1/admin/users/' + p.id, { method: 'DELETE' });     // הפרופיל נמחק איתו; created_by בתוכן הופך ל-null
  } catch (e) {
    throw he(502, 'delete_failed', 'המחיקה נכשלה. אפשר להשבית את המשתמש במקום');
  }
  return { id: p.id };
}

async function run(req, body) {
  const me = await requireAdmin(req);
  if (body.action === 'editors-list') { return list(me); }
  if (body.action === 'editors-create') { return create(body, me); }
  if (body.action === 'editors-inquiries') { return inquiriesAccess(body, me); }
  if (body.action === 'editors-quotes') { return quotesAccess(body, me); }
  if (body.action === 'editors-password') { return password(body, me); }
  if (body.action === 'editors-set') { return set(body, me); }
  if (body.action === 'editors-remove') { return remove(body, me); }
  throw httpError(400, 'bad_action');
}

module.exports = { run };
