/* ==========================================================================
   tools/optimize-ads.js — הקבצים של הפרסומות מוגשים מ-Vercel (media/ads/), לא מ-Supabase Storage.
   מוריד כל פרסומת פעילה מהבאקט site-ads, מכווץ אותה ושומר ב-media/ads/ עם שם שכולל חתימת תוכן (לא משתנה לעולם →
   Cache-Control של שנה, immutable). ואז כותב את המפה js/ads-media.js (שם מקורי → קובץ מכווץ), שהנגן משתמש בה.
     סרטון  → H.264 ‏720p, עד ~1.5Mbps, faststart, בלי פסקול (הנגן תמיד מושתק)
     תמונה / תמונת פתיחה → WebP, עד 1600px (תמונת פתיחה של סרטון: עד 1280px)
   פרסומת שהועלתה אחרי הריצה האחרונה (אין לה שורה במפה) עדיין עובדת: הנגן מביא אותה דרך /media/sb/ (vercel.json),
   עד הריצה הבאה. דורש ffmpeg במחשב.   הרצה:  node tools/optimize-ads.js   ואז git add media js/ads-media.js + push
   אוטומטי: .github/workflows/optimize-ads.yml מריץ את זה כל 10 דקות ב-GitHub Actions ודוחף ל-main (Vercel מפרסם לבד).
     node tools/optimize-ads.js --check   רק בודק: יש פרסומת חדשה / שנמחקה? (מדפיס changed=true|false, בלי ffmpeg ובלי שינוי קבצים)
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
const OUT = path.join(ROOT, 'media/ads');
const MAP_FILE = path.join(ROOT, 'js/ads-media.js');
const TMP = path.join(require('os').tmpdir(), 'gm-ads-optimize');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const MAX_VIDEO = 5 * 1024 * 1024;

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

function readMap() {
  try { return JSON.parse(/GM_ADS_MEDIA\s*=\s*(\{[\s\S]*?\});/.exec(fs.readFileSync(MAP_FILE, 'utf8'))[1]); } catch (e) { return {}; }
}
function writeMap(map) {
  const keys = Object.keys(map).sort();
  const body = keys.map((k) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(map[k])).join(',\n');
  fs.writeFileSync(MAP_FILE,
    '/* נוצר על ידי tools/optimize-ads.js — לא לערוך ביד. קובץ הפרסומת המקורי (בבאקט site-ads) → העותק המכווץ ב-media/ads/ (מוגש מ-Vercel) */\n' +
    'window.GM_ADS_MEDIA = {\n' + body + '\n};\n');
}
async function download(p, file) {
  if (fs.existsSync(file)) { return; }
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(URL_ + '/storage/v1/object/public/site-ads/' + p);
      if (!r.ok) { throw new Error('download ' + p + ': ' + r.status); }
      fs.writeFileSync(file + '.part', Buffer.from(await r.arrayBuffer()));
      fs.renameSync(file + '.part', file);
      return;
    } catch (e) {
      if (i >= 4) { throw e; }
      await new Promise((ok) => setTimeout(ok, 2000 * i));
    }
  }
}
function ff(args) { execFileSync(FFMPEG, ['-v', 'error', '-y'].concat(args), { stdio: 'inherit' }); }
function hashName(file, base, ext) {
  const h = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 10);
  return base + '-' + h + ext;
}
function place(tmpOut, base, ext) {
  const name = hashName(tmpOut, base, ext);
  fs.copyFileSync(tmpOut, path.join(OUT, name));
  return 'media/ads/' + name;
}
function video(src, base) {
  const out = path.join(TMP, base + '.out.mp4');
  for (const rate of ['1500k', '1100k', '800k']) {
    ff(['-i', src, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', rate, '-bufsize', (parseInt(rate, 10) * 2) + 'k',
      '-vf', "scale='min(1280,iw)':'min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2", '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', out]);
    if (fs.statSync(out).size <= MAX_VIDEO) { break; }
  }
  // אם המקור כבר קטן יותר — שומרים אותו (רק faststart, בלי פסקול)
  if (fs.statSync(out).size >= fs.statSync(src).size) { ff(['-i', src, '-an', '-c:v', 'copy', '-movflags', '+faststart', out]); }
  return place(out, base, '.mp4');
}
function image(src, base, max) {
  const out = path.join(TMP, base + '.out.webp');
  ff(['-i', src, '-vf', "scale='min(" + max + ",iw)':-2", '-c:v', 'libwebp', '-quality', '80', '-compression_level', '6', out]);
  return place(out, base, '.webp');
}

(async () => {
  const r = await fetch(URL_ + '/rest/v1/ads?select=media_path,media_type,poster_path&limit=1000', { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } });
  const ads = await r.json();
  if (!Array.isArray(ads)) { throw new Error('ads list failed'); }
  const old = readMap(), map = {};
  // הגנה: רשימה ריקה כשיש פרסומות במפה = כנראה תקלה זמנית — לא מוחקים את כל הקבצים
  if (!ads.length && Object.keys(old).length && !process.argv.includes('--allow-empty')) { throw new Error('ads list is empty — nothing changed (use --allow-empty if all ads were really deleted)'); }
  if (process.argv.includes('--check')) {
    const want = new Set();
    ads.forEach((a) => { if (a.media_path) { want.add(a.media_path); } if (a.poster_path) { want.add(a.poster_path); } });
    // ADS_MAP_ONLY=1 (ב-GitHub Actions, בלי להוריד את תיקיית media): סומכים על המפה בלבד — בדיקה של שניות
    const missing = [...want].filter((p) => !(old[p] && (process.env.ADS_MAP_ONLY === '1' || fs.existsSync(path.join(ROOT, old[p])))));
    const gone = Object.keys(old).filter((p) => !want.has(p));
    console.log('new: ' + missing.length + ', removed: ' + gone.length);
    if (process.env.GITHUB_OUTPUT) { fs.appendFileSync(process.env.GITHUB_OUTPUT, 'changed=' + (missing.length || gone.length ? 'true' : 'false') + '\n'); }
    return;
  }
  let before = 0, after = 0;
  for (const a of ads) {
    const jobs = [[a.media_path, a.media_type === 'video' ? 'video' : 'image']];
    if (a.poster_path) { jobs.push([a.poster_path, 'poster']); }
    for (const [p, kind] of jobs) {
      if (!p || map[p]) { continue; }
      if (old[p] && fs.existsSync(path.join(ROOT, old[p]))) { map[p] = old[p]; continue; }     // כבר כווץ
      const base = path.basename(p).replace(/\.[^.]+$/, '');
      const src = path.join(TMP, path.basename(p));
      await download(p, src);
      map[p] = kind === 'video' ? video(src, base) : image(src, base, kind === 'poster' ? 1280 : 1600);
      const b = fs.statSync(src).size, c = fs.statSync(path.join(ROOT, map[p])).size;
      before += b; after += c;
      console.log((b / 1048576).toFixed(2).padStart(6) + ' MB → ' + (c / 1048576).toFixed(2).padStart(6) + ' MB  ' + map[p]);
    }
  }
  // קבצים שכבר לא בשימוש (פרסומת שנמחקה) יוצאים מהתיקייה
  const used = new Set(Object.values(map).map((p) => path.basename(p)));
  fs.readdirSync(OUT).forEach((f) => { if (!used.has(f)) { fs.unlinkSync(path.join(OUT, f)); console.log('removed media/ads/' + f); } });
  writeMap(map);
  console.log('new files: ' + (before / 1048576).toFixed(1) + ' MB → ' + (after / 1048576).toFixed(1) + ' MB; ' + Object.keys(map).length + ' files in js/ads-media.js');
})().catch((e) => { console.error(e.message || e); process.exit(1); });
