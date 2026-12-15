/* ==========================================================================
   מוזיקת רקע (באקט ציבורי "site-music") — צד שרת, מנהל או מנהל תוכן בלבד. לא נתיב עצמאי: מחובר ל-/api/upload-url כ-action
   (מגבלת 12 הפונקציות של Vercel). שלושה שלבים, כמו בפרסומות ובמדיה:
     music-sign   → { ext, size }   ← קישור העלאה חתום לשם אקראי music/<uuid>.<ext>
     (הדפדפן מעלה את הקובץ)
     music-verify → { path }        ← השרת קורא את הבייטים הראשונים (MAGIC BYTES) ובודק שזה באמת MP3 / M4A ושהגודל עד 15MB. קובץ לא תקין נמחק מיד.
     music-remove → { paths }       ← מוחק קבצים שאף שיר בטבלה לא משתמש בהם
   אחרי ההעלאה: ה-GitHub Action השעתי (optimize-ads.yml → tools/optimize-music.js) מכווץ ל-MP3 128kbps ומעביר ל-Vercel (/media/music).
   ========================================================================== */
'use strict';
const crypto = require('crypto');
const { sb, requireContentManager, httpError } = require('./_supabase');

const BUCKET = 'site-music';
const MAX = 15 * 1024 * 1024;
const EXT = { mp3: 'mp3', m4a: 'm4a' };
const PATH_RE = /^music\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp3|m4a)$/;

function env() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key) { throw httpError(500, 'server_not_configured'); }
  return { url, key };
}
function he(status, code, message) { const e = httpError(status, code); e.he = message; return e; }
const headers = (key, extra) => Object.assign({ apikey: key, Authorization: 'Bearer ' + key }, extra || {});

// קובץ אמיתי לפי הבייטים הראשונים → 'mp3' | 'm4a' | ''
function sniff(b) {
  if (b.length >= 3 && b.toString('latin1', 0, 3) === 'ID3') { return 'mp3'; }
  if (b.length >= 2 && b[0] === 0xFF && (b[1] & 0xE0) === 0xE0) { return 'mp3'; }
  if (b.length >= 12 && b.toString('latin1', 4, 8) === 'ftyp') {
    const brand = b.toString('latin1', 8, 12);
    if (/^(M4A |M4B |mp42|isom|iso2|dash)/.test(brand)) { return 'm4a'; }
  }
  return '';
}

async function removeObjects(paths) {
  if (!paths.length) { return; }
  const { url, key } = env();
  const r = await fetch(url + '/storage/v1/object/' + BUCKET, {
    method: 'DELETE', headers: headers(key, { 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: paths })
  });
  if (!r.ok) { throw httpError(502, 'storage_error'); }
}

async function sign(req, body) {
  await requireContentManager(req);
  const ext = String(body.ext || '').toLowerCase();
  if (!EXT[ext]) { throw he(400, 'file_type', 'השיר חייב להיות קובץ MP3 או M4A'); }
  const size = Number(body.size);
  if (!(size > 0) || size > MAX) { throw he(400, 'file_size', 'הקובץ גדול מדי — המקסימום הוא 15MB'); }
  const path = 'music/' + crypto.randomUUID() + '.' + ext;
  const { url, key } = env();
  const r = await fetch(url + '/storage/v1/object/upload/sign/' + BUCKET + '/' + path, { method: 'POST', headers: headers(key, { 'Content-Type': 'application/json' }), body: '{}' });
  if (!r.ok) { throw httpError(502, 'storage_error'); }
  const data = await r.json().catch(() => ({}));
  const token = data && data.url ? new URL(data.url, url).searchParams.get('token') : (data && data.token);
  if (!token) { throw httpError(502, 'storage_error'); }
  return { path: path, token: token };
}

async function verify(req, body) {
  await requireContentManager(req);
  const path = String(body.path || '');
  if (!PATH_RE.test(path)) { throw httpError(400, 'bad_path'); }
  const { url, key } = env();
  const obj = url + '/storage/v1/object/' + BUCKET + '/' + path;
  const bad = async (message) => { await removeObjects([path]).catch(() => {}); throw he(400, 'file_rejected', message); };

  const head = await fetch(obj, { method: 'HEAD', headers: headers(key) });
  if (!head.ok) { throw he(404, 'not_uploaded', 'ההעלאה לא הושלמה, נסו שוב'); }
  const size = Number(head.headers.get('content-length') || 0);
  if (!(size > 0)) { return bad('הקובץ ריק'); }
  if (size > MAX) { return bad('הקובץ גדול מדי — המקסימום הוא 15MB'); }

  const r = await fetch(obj, { headers: headers(key, { Range: 'bytes=0-15' }) });
  if (!r.ok) { throw httpError(502, 'storage_error'); }
  const real = sniff(Buffer.from(await r.arrayBuffer()).subarray(0, 16));
  if (!real) { return bad('הקובץ אינו שיר MP3 או M4A אמיתי'); }
  if (real !== path.split('.').pop()) { return bad('תוכן הקובץ לא תואם לסיומת שלו'); }
  return { path: path, size: size };
}

async function remove(req, body) {
  await requireContentManager(req);
  const paths = (Array.isArray(body.paths) ? body.paths : []).map(String).filter((p) => PATH_RE.test(p)).slice(0, 20);
  if (!paths.length) { return { removed: 0, kept: [] }; }
  const rows = await sb('/rest/v1/music_tracks?select=file_path');
  const used = new Set((rows || []).map((r) => r.file_path));
  const free = paths.filter((p) => !used.has(p));
  await removeObjects(free);
  return { removed: free.length, kept: paths.filter((p) => used.has(p)) };
}

module.exports = { sign, verify, remove };
