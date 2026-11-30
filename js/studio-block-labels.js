(function () {
  'use strict';

  var names = {
    hero_title: 'הכותרת הראשית',
    hero_soon: 'תווית הפתיחה',
    hero_showroom: 'הטקסט על אולם התצוגה',
    hero_location: 'המיקום של אולם התצוגה',
    'img.home.showroom': 'תמונת אולם התצוגה',
    about_eyebrow: 'שם עמוד האודות',
    about_title: 'הכותרת הראשית',
    ab2_p1: 'היכרות עם הקבוצה',
    ab2_p2: 'הניסיון של הקבוצה',
    ab2_p3: 'איך נולד הרעיון',
    ab2_h1: 'כותרת הערכים שלנו',
    ab2_h2: 'כותרת חטיבות הקבוצה',
    ab2_h3: 'כותרת אנשי המקצוע',
    ab2_h4: 'כותרת השותפים שלנו',
    ab2_h5: 'כותרת אולם התצוגה',
    ab2_h6: 'כותרת שקט נפשי לאורך הדרך',
    ab2_close: 'משפט הסיום של עמוד האודות',
    ab2_media_title: 'כותרת התמונות מאז ועד היום',
    ab_read_more: 'כפתור המשך קריאה',
    svc_lead: 'הכותרת הראשית',
    svc_eyebrow: 'שם עמוד השירותים',
    svc_back: 'כפתור חזרה לשירותים',
    'img.services.d1': 'תמונת חטיבת תכנון והנדסה',
    'img.services.d2': 'תמונת חטיבת בינוי ותשתיות',
    'img.services.d3': 'תמונת חטיבת שותפויות נדל״ן',
    'img.services.d4': 'תמונת חטיבת אחזקה וניהול מבנים',
    proj_h2: 'הכותרת הראשית',
    proj_eyebrow: 'שם עמוד הפרויקטים',
    proj_back: 'כפתור חזרה לפרויקטים',
    proj_sector_soon: 'הודעה כשאין פרויקטים במגזר',
    pm_heading: 'כותרת פרטי הפרויקט',
    pm_gallery: 'כותרת תמונות הפרויקט',
    ip_title2: 'הכותרת הראשית',
    ip_lead: 'פסקת הפתיחה',
    teams_h2: 'הכותרת הראשית',
    teams_slogan: 'משפט הפתיחה',
    'img.teams.main': 'התמונה הראשית של הצוותים',
    partners_eyebrow: 'שם עמוד השותפים',
    partners_badge: 'כותרת משנה',
    partners_lead: 'משפט פתיחה',
    pt_slogan_soon: 'הודעה כשעדיין אין תיאור',
    pgrp_back: 'כפתור חזרה לשותפים',
    info_title: 'שם עמוד המידע',
    'img.podcast.cover': 'התמונה הראשית של הפודקאסט',
    gal_title: 'שם עמוד הגלריה',
    gal_h2: 'כותרת הגלריה',
    car_title: 'הכותרת הראשית',
    car_lead: 'פסקת הפתיחה',
    tn_title: 'הכותרת הראשית',
    tn_lead: 'פסקת הפתיחה',
    tn_login_title: 'כותרת ההתחברות',
    tn_login_error: 'הודעה כשההתחברות נכשלת',
    tn_beta_note: 'הערה על אזור המכרזים',
    ap_title: 'הכותרת הראשית',
    ap_lead: 'פסקת הפתיחה',
    ap_price: 'כיתוב ליד מחיר המנוי',
    ap_btn: 'כפתור בחירת מנוי',
    ct_title: 'הכותרת הראשית',
    f_first: 'כיתוב שדה השם הפרטי',
    f_last: 'כיתוב שדה שם המשפחה',
    f_phone: 'כיתוב שדה הטלפון',
    f_submit: 'כפתור שליחת הפנייה',
    f_success: 'הודעה אחרי שליחת פנייה',
    map_tap: 'כפתור פתיחת המפה',
    footer_l1: 'משפט הסיום הראשון',
    footer_l2: 'משפט הסיום השני',
    footer_copy: 'שורת הזכויות בתחתית האתר'
  };

  function text(value) {
    if (typeof value !== 'string') return '';
    var plain = value;
    if (/[<&]/.test(plain)) {
      var parsed = new DOMParser().parseFromString(plain, 'text/html');
      plain = parsed.body.textContent;
    }
    return plain.replace(/\s+/g, ' ').trim();
  }

  function short(value, limit) {
    return value.length > limit ? value.slice(0, limit - 1).trimEnd() + '…' : value;
  }

  function group(row) {
    if (row && row.type === 'image') return 'תמונות';
    if (row && row.type === 'video') return 'סרטונים';
    return 'טקסטים';
  }

  function label(row, index) {
    var block = row || {};
    var key = typeof block.key === 'string' ? block.key : '';
    if (Object.hasOwn(names, key)) return names[key];

    var number = Number.isInteger(index) && index >= 0 ? ' ' + (index + 1) : '';
    if (block.type === 'image' || block.type === 'video') {
      var media = block.type === 'image' ? 'תמונה' : 'סרטון';
      var ordinal = /\.(\d+)$/.exec(key);
      return short(text(block.image_alt), 65) || media + (ordinal ? ' ' + ordinal[1] : number);
    }

    var value = short(text(block.value_he), 65);
    if (!value) return 'טקסט' + number;
    if (key.startsWith('nav_')) return 'קישור בתפריט — ' + value;
    if (/^sector_/.test(key)) return 'סינון לפי מגזר — ' + value;
    if (/^pgrp\d+$|^d\d+_title$/.test(key)) return 'כותרת התחום — ' + value;
    if (/^d\d+_slogan$/.test(key)) return 'משפט הפתיחה — ' + value;
    return value;
  }

  label.group = group;
  window.GMStudioBlockLabels = label;
})();
