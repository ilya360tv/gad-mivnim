/* ==========================================================================
   נעילת האתר בסיסמה (Vercel Routing Middleware — לא פונקציית /api).
   SITE_PASSWORD   — הסיסמה (משתנה סביבה ב-Vercel בלבד). ריק / חסר = האתר פתוח.
   SITE_LOCK_SECRET — מפתח לחתימת העוגייה (לא חובה; בלעדיו נגזר מהסיסמה).
   ========================================================================== */

export const config = { matcher: '/((?!api/).*)' };   // /api/* (cron וטפסים) לא עובר כאן בכלל

const COOKIE = 'gm_lock';
const DAYS = 30;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_TRIES = 10;
// קבצים שמסך הנעילה צריך (+ sw.js שמבטל Service Worker ישן)
const OPEN = ['/images/gad_mivnim_logo.svg', '/favicon.ico', '/icons/favicon-32.png', '/icons/apple-touch-icon.png', '/sw.js'];

const enc = new TextEncoder();
const tries = new Map();   // IP → { n, until }. בזיכרון של השרת: מאט ניחושים, לא נשמר בין שרתים

const clean = (s) => String(s || '').normalize('NFC').trim();
const sha = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// השוואה בזמן קבוע (על טביעות SHA-256, כך שגם האורך לא נחשף)
async function same(a, b) {
  const [x, y] = await Promise.all([sha(a), sha(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) { diff |= x[i] ^ y[i]; }
  return diff === 0;
}

async function sign(exp, password) {
  const secret = clean(process.env.SITE_LOCK_SECRET) || b64(await sha('gm-lock-key|' + password));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  // גם הסיסמה חתומה: החלפת סיסמה מבטלת את כל הכניסות הקודמות
  return b64(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(exp + '|' + password))));
}

async function unlocked(request, password) {
  const m = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=(\\d+)\\.([\\w-]+)'));
  if (!m || Number(m[1]) < Date.now()) { return false; }
  return same(m[2], await sign(m[1], password));
}

function lockPage(status, message) {
  const html = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0b0d10">
<title>GAD MIVNIM — האתר נעול</title>
<link rel="icon" href="/favicon.ico">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{min-height:100vh;min-height:100svh;display:flex;align-items:center;justify-content:center;padding:24px;background:#0b0d10;color:#fff;font-family:Rubik,'Segoe UI',Arial,sans-serif;text-align:center}
main{width:100%;max-width:360px}
img{width:128px;height:128px;margin-bottom:24px}
h1{font-size:1.25rem;line-height:1.5;margin-bottom:8px}
.quote{font-size:.9rem;font-style:italic;line-height:1.5;color:#7dd3fc;margin-bottom:18px}
.hint{margin-bottom:16px;color:#c7d0d8}
.field{position:relative;margin-bottom:14px}
input{width:100%;height:50px;padding:0 50px;border-radius:10px;border:1px solid #2c343d;background:#151a20;color:#fff;font:inherit;font-size:1rem;text-align:center}
input:focus{outline:2px solid #23B147;outline-offset:2px}
.eye{position:absolute;top:3px;left:4px;width:44px;height:44px;border:0;border-radius:50%;background:none;color:#9fb4c2;cursor:pointer;display:flex;align-items:center;justify-content:center}
.eye[aria-pressed="true"]{color:#4be06f}
.go{width:100%;height:50px;border:0;border-radius:999px;background:#23B147;color:#08130b;font:inherit;font-size:1.05rem;font-weight:700;cursor:pointer}
.eye:focus-visible,.go:focus-visible{outline:2px solid #fff;outline-offset:2px}
.err{min-height:1.5em;margin-top:14px;color:#ff8a8a}
</style>
</head>
<body>
<main>
<img src="/images/gad_mivnim_logo.svg" alt="GAD MIVNIM">
<h1>האתר נעול</h1>
<p class="quote">כך ייעשה לאדם שיצחק עוד פעם על איליה ועל קלוד</p>
<p class="hint">הזינו סיסמה כדי להיכנס</p>
<form method="post" accept-charset="utf-8">
<div class="field">
<input type="password" name="gm_password" id="pw" required autofocus autocomplete="current-password" autocapitalize="off" spellcheck="false" aria-label="סיסמה" placeholder="סיסמה">
<button type="button" class="eye" id="eye" aria-label="הצגת הסיסמה" aria-pressed="false"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></button>
</div>
<button type="submit" class="go">כניסה</button>
<p class="err" role="alert">${message || ''}</p>
</form>
</main>
<script>
document.getElementById('eye').onclick=function(){var p=document.getElementById('pw'),s=p.type==='password';p.type=s?'text':'password';this.setAttribute('aria-pressed',s);this.setAttribute('aria-label',s?'הסתרת הסיסמה':'הצגת הסיסמה')};
</script>
</body>
</html>`;
  return new Response(html, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' }
  });
}

export default async function middleware(request) {
  const password = clean(process.env.SITE_PASSWORD);
  if (!password) { return; }                                   // אין סיסמה — האתר פתוח

  const url = new URL(request.url);
  const path = url.pathname;
  if (path.startsWith('/api/') || OPEN.includes(path)) { return; }
  if (path === '/robots.txt') {
    return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  }
  if (await unlocked(request, password)) { return; }
  if (request.method !== 'POST') { return lockPage(401); }

  const ip = (request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  let t = tries.get(ip);
  if (!t || t.until < now) { t = { n: 0, until: now + WINDOW_MS }; }
  if (t.n >= MAX_TRIES) { return lockPage(429, 'יותר מדי ניסיונות — נסו שוב בעוד 10 דקות'); }
  t.n++;                                                       // נספר לפני הבדיקה, כדי שבקשות מקבילות לא יעקפו את המכסה
  if (tries.size > 5000) { tries.clear(); }
  tries.set(ip, t);

  let given = '';
  try { given = clean(new URLSearchParams(await request.text()).get('gm_password')); } catch (e) { /* גוף לא תקין */ }
  if (!given || !(await same(given, password))) {
    await new Promise((r) => setTimeout(r, 1000));
    return lockPage(401, 'סיסמה שגויה');
  }

  tries.delete(ip);
  const exp = String(now + DAYS * 86400000);
  return new Response(null, {
    status: 303,
    headers: {
      location: path.replace(/^\/+/, '/') + url.search,        // חוזרים לעמוד שביקשו (תמיד באתר הזה)
      'set-cookie': `${COOKIE}=${exp}.${await sign(exp, password)}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`,
      'cache-control': 'no-store'
    }
  });
}
