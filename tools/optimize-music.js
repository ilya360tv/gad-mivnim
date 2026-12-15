/* ==========================================================================
   tools/optimize-music.js — שירים שהועלו מלשונית "מוזיקה" (content.html) נשמרים קודם בבאקט הציבורי site-music (music/<uuid>.mp3|m4a).
   כאן: מורידים כל שיר פעיל כזה פעם אחת, מכווצים ל-MP3 ‏128kbps (בלי תמונות/תגיות), שומרים ב-media/music/ עם שם שכולל חתימת תוכן,
   וכותבים את המפה media/music/music-map.json (נתיב בבאקט → הקובץ ב-Vercel). הנגן (js/bg-music.js) משתמש במפה, כך שגולשים לא מורידים מוזיקה מ-Supabase.
   למה מפה ולא עדכון של file_path בטבלה: ה-Action רץ בלי סודות (רק המפתח הציבורי) — אין לו הרשאת כתיבה למסד, וזה גם בטוח יותר.
   שיר שנמחק מהטבלה (והקובץ שלו נמחק מהבאקט) — הקובץ המכווץ יוצא מהתיקייה. שיר שרק כובה — נשאר.
   שירים שכבר ב-media/music/ (הייבוא הראשוני, file_path שמתחיל ב-media/) לא נוגעים בהם.
   הרצה:  node tools/optimize-music.js   (דורש ffmpeg)      node tools/optimize-music.js --check   (רק בודק; מדפיס music_changed=true|false)
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const CFG = fs.readFileSync(path.join(ROOT, 'js/supabase-config.js'), 'utf8');
const URL_ = /url:\s*'([^']+)'/.exec(CFG)[1];
const KEY = /key:\s*'([^']+)'/.exec(CFG)[1];
const OUT = path.join(ROOT, 'media/music');
const MAP_FILE = path.join(OUT, 'music-map.json');
const TMP = path.join(require('os').tmpdir(), 'gm-music-optimize');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const PATH_RE = /^music\/[0-9a-f-]{36}\.(mp3|m4a)$/;
const pub = (p) => URL_ + '/storage/v1/object/public/site-music/' + p;

function readMap() { try { return JSON.parse(fs.readFileSync(MAP_FILE, 'utf8')); } catch (e) { return {}; } }
function writeMap(map) {
  const out = {};
  Object.keys(map).sort().forEach((k) => { out[k] = map[k]; });
  fs.writeFileSync(MAP_FILE, JSON.stringify(out, null, 2) + '\n');
}
async function exists(p) {
  for (let i = 1; ; i++) {
    try { const r = await fetch(pub(p), { method: 'HEAD' }); if (r.status === 404 || r.status === 400) { return false; } if (r.ok) { return true; } throw new Error('HEAD ' + r.status); }
    catch (e) { if (i >= 3) { throw e; } await new Promise((ok) => setTimeout(ok, 2000 * i)); }
  }
}
async function download(p, file) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(pub(p));
      if (!r.ok) { throw new Error('download ' + p + ': ' + r.status); }
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
      return;
    } catch (e) { if (i >= 4) { throw e; } await new Promise((ok) => setTimeout(ok, 2000 * i)); }
  }
}

(async () => {
  const r = await fetch(URL_ + '/rest/v1/music_tracks?select=file_path&active=eq.true&limit=1000', { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } });
  if (r.status === 404) { console.log('music_tracks table not found yet — nothing to do'); if (process.env.GITHUB_OUTPUT) { fs.appendFileSync(process.env.GITHUB_OUTPUT, 'music_changed=false\n'); } return; }
  const rows = await r.json();
  if (!Array.isArray(rows)) { throw new Error('music list failed'); }
  const want = new Set(rows.map((x) => x.file_path).filter((p) => PATH_RE.test(p)));
  const old = readMap();
  const missing = [...want].filter((p) => !old[p]);
  // ADS_MAP_ONLY=1 (ב-GitHub Actions בלי תיקיית media): סומכים על המפה בלבד. מחוץ לזה — גם בודקים שהקובץ קיים בדיסק
  const lost = process.env.ADS_MAP_ONLY === '1' ? [] : [...want].filter((p) => old[p] && !fs.existsSync(path.join(ROOT, old[p])));
  const gone = [];
  for (const p of Object.keys(old)) { if (!want.has(p) && !(await exists(p))) { gone.push(p); } }   // רק מי שנמחק באמת מהבאקט
  if (process.argv.includes('--check')) {
    console.log('music new: ' + (missing.length + lost.length) + ', removed: ' + gone.length);
    if (process.env.GITHUB_OUTPUT) { fs.appendFileSync(process.env.GITHUB_OUTPUT, 'music_changed=' + (missing.length || lost.length || gone.length ? 'true' : 'false') + '\n'); }
    return;
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(TMP, { recursive: true });
  const map = Object.assign({}, old);
  for (const p of gone) {
    if (map[p]) { try { fs.unlinkSync(path.join(ROOT, map[p])); console.log('removed ' + map[p]); } catch (e) { /* כבר לא קיים */ } }
    delete map[p];
  }
  for (const p of missing.concat(lost)) {
    const base = path.basename(p).replace(/\.[^.]+$/, '');
    const src = path.join(TMP, path.basename(p)), out = path.join(TMP, base + '.out.mp3');
    await download(p, src);
    execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', src, '-vn', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '128k', '-ar', '44100', out], { stdio: 'inherit' });
    const h = crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex').slice(0, 10);
    const name = 's-' + base + '-' + h + '.mp3';
    fs.copyFileSync(out, path.join(OUT, name));
    map[p] = 'media/music/' + name;
    console.log((fs.statSync(src).size / 1048576).toFixed(2) + ' MB → ' + (fs.statSync(out).size / 1048576).toFixed(2) + ' MB  ' + map[p]);
  }
  writeMap(map);
  console.log(Object.keys(map).length + ' songs in media/music/music-map.json');
})().catch((e) => { console.error(e.message || e); process.exit(1); });
