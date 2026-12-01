/* ==========================================================================
   שליחת הודעה לקבלן בערוץ/ים שבחר (applicants.notify_channels: email | sms | whatsapp).
   - דוא"ל: עובד עכשיו (Gmail SMTP דרך _mailer.js).
   - SMS / וואטסאפ: וו בלבד. TODO: אין ספק מחובר. כשייבחר ספק — ממשים רק את sendSms / sendWhatsapp למטה
     (משתני סביבה ב-Vercel, למשל SMS_API_KEY / WHATSAPP_TOKEN). עד אז ההודעה לא נשלחת בערוצים האלה,
     והמנהל רואה את הקישור/הקוד במערכת הניהול (גיבוי).
   לא כותבים ללוג טלפון, קוד או סיסמה.
   ========================================================================== */
'use strict';
const { sendMail, isRealEmail } = require('./_mailer');

const CHANNELS = ['email', 'sms', 'whatsapp'];

function channelsOf(a) {
  const list = Array.isArray(a && a.notify_channels) ? a.notify_channels.filter((c) => CHANNELS.indexOf(c) !== -1) : [];
  return list.length ? list : ['email'];
}

// TODO(sms): לחבר ספק SMS ישראלי (ראו את ההמלצה בסיכום). החזרה: { sent: false } עד אז.
async function sendSms(phone, text) { // eslint-disable-line no-unused-vars
  return { sent: false, reason: 'provider_not_configured' };
}
/* כל שליחת וואטסאפ בשרת עוברת כאן. כרגע הדגמה: שום דבר לא נשלח.
   TODO(Meta Cloud API): כשיהיו משתני הסביבה WHATSAPP_TOKEN ו-WHATSAPP_PHONE_NUMBER_ID (עדיין לא בשימוש):
     POST https://graph.facebook.com/<version>/<WHATSAPP_PHONE_NUMBER_ID>/messages  עם Authorization: Bearer <WHATSAPP_TOKEN>,
     הודעת תבנית (template) מאושרת — מחוץ לחלון 24 השעות אי אפשר לשלוח טקסט חופשי — ולהחזיר { sent: true, status: 'sent' }
     או { sent: false, status: 'failed', reason }. */
async function sendWhatsApp(phone, text) { // eslint-disable-line no-unused-vars
  return { sent: false, status: 'demo', reason: 'provider_not_configured' };
}

// msg: { subject, html, text }  (text משמש גם ל-SMS / וואטסאפ)
// extra.attachments מצורף רק לדוא"ל (לא ל-SMS / וואטסאפ).
// מחזיר סטטוס לכל ערוץ שנבחר: 'sent' | 'failed' | 'todo' | 'no_address'
async function notifyApplicant(a, msg, extra) {
  const out = {};
  for (const ch of channelsOf(a)) {
    try {
      if (ch === 'email') {
        if (!isRealEmail(a.email)) { out.email = 'no_address'; continue; }
        await sendMail({
          to: a.email, subject: msg.subject, html: msg.html, text: msg.text,
          attachments: extra && extra.attachments
        });
        out.email = 'sent';
      } else if (ch === 'sms') {
        const r = await sendSms(a.phone, msg.text);
        out.sms = r.sent ? 'sent' : 'todo';
      } else if (ch === 'whatsapp') {
        const r = await sendWhatsApp(a.phone, msg.text);
        out.whatsapp = r.sent ? 'sent' : 'todo';
      }
    } catch (e) { out[ch] = 'failed'; }
  }
  return out;
}

module.exports = { notifyApplicant, channelsOf, sendWhatsApp, CHANNELS };
