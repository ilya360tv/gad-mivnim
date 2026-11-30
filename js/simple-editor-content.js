(function () {
  'use strict';

  const groups = [
    { label: '', pages: [{ id: 'ads', label: 'פרסומות' }] },
    { label: 'האתר והחברה', pages: [
      { id: 'home', label: 'דף הבית', file: 'index.html' },
      { id: 'about', label: 'אודות הקבוצה', file: 'about.html' },
      { id: 'teams', label: 'הצוותים שלנו', file: 'teams.html' }
    ] },
    { label: 'שירותים וחטיבות', pages: [
      { id: 'services', label: 'השירותים שלנו', file: 'services.html' },
      { id: 'planning', label: 'חטיבת תכנון והנדסה', file: 'planning.html' },
      { id: 'construction', label: 'חטיבת בינוי ותשתיות', file: 'construction.html' },
      { id: 'real-estate', label: 'חטיבת שותפויות נדל״ן', file: 'real-estate.html' },
      { id: 'special', label: 'חטיבת אחזקה וניהול מבנים', file: 'special.html' },
      { id: 'infrastructure', label: 'תשתיות ופיתוח', file: 'infrastructure.html' },
      { id: 'commercial', label: 'מבני מסחר וקניות', file: 'commercial.html' }
    ] },
    { label: 'פרויקטים וגלריה', pages: [
      { id: 'projects', label: 'הפרויקטים שלנו', file: 'projects.html' },
      { id: 'in-progress', label: 'פרויקטים בביצוע', file: 'in-progress.html' },
      { id: 'gallery', label: 'גלריית בנייה ועיצובים', file: 'gallery.html' }
    ] },
    { label: 'שותפים ותחומי עיצוב', pages: [
      { id: 'partners', label: 'השותפים שלנו', file: 'partners.html' },
      { id: 'partners-kitchens', label: 'מטבחים, נגרות ורהיטים', file: 'partners-kitchens.html' },
      { id: 'partners-doors', label: 'דלתות פנים וכניסה', file: 'partners-doors.html' },
      { id: 'partners-finishes', label: 'ריצוף, חיפויים וצבעים', file: 'partners-finishes.html' },
      { id: 'partners-gates-frames', label: 'שערים, זגגות ומסגרות', file: 'partners-gates-frames.html' },
      { id: 'partners-bath-lighting', label: 'כלים סניטריים ותאורה', file: 'partners-bath-lighting.html' }
    ] },
    { label: 'ידע וקריירה', pages: [
      { id: 'info', label: 'מידע לאזרח ולבונה', file: 'info.html' },
      { id: 'podcast', label: 'פודקאסט', file: 'podcast.html' },
      { id: 'careers', label: 'דרושים', file: 'careers.html' }
    ] },
    { label: 'מנויים, שירות ופרטיות', pages: [
      { id: 'tenders', label: 'מכרזים ומנויים', file: 'tenders.html' },
      { id: 'app', label: 'אפליקציה ומנויים', file: 'app.html' },
      { id: 'contact', label: 'שירות לקוחות', file: 'contact.html' },
      { id: 'privacy', label: 'מדיניות פרטיות', file: 'privacy.html' }
    ] }
  ];

  const pages = new Map(groups.flatMap(group => group.pages).map(page => [page.id, page]));
  const blocked = 'form, nav, dialog, template, script, style, [hidden], [inert], [aria-hidden="true"], [role="dialog"], [role="alert"], [role="status"], .lightbox, .sr-only, .visually-hidden, .is-soon';
  const textTargets = 'h1, h2, h3, h4, h5, h6, p, li, dt, dd, figcaption, blockquote, span[data-i18n], span[data-pod], .gm-title, .gm-sub, .pt-name, .phone-big-num';
  const knownLabels = {
    hero_title: 'כותרת ראשית',
    hero_soon: 'תווית פתיחה',
    hero_showroom: 'שורת אולם התצוגה',
    hero_location: 'מיקום',
    about_eyebrow: 'שם העמוד',
    about_title: 'כותרת ראשית',
    ab2_close: 'שורת סיום',
    ab2_media_title: 'כותרת התמונות',
    svc_lead: 'כותרת ראשית',
    proj_h2: 'כותרת ראשית',
    partners_badge: 'כותרת משנה',
    partners_lead: 'משפט פתיחה',
    ct_title: 'כותרת ראשית',
    footer_l1: 'שורת סיום',
    'img.home.showroom': 'תמונת אולם התצוגה',
    'img.podcast.cover': 'תמונת הפודקאסט'
  };

  function clean(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function excerpt(value) {
    return value.length > 45 ? `${value.slice(0, 42).trim()}…` : value;
  }

  function addUnique(base, used) {
    let result = base;
    let count = 2;
    while (used.has(result)) result = `${base}-${count++}`;
    used.add(result);
    return result;
  }

  function blockText(element) {
    const copy = element.cloneNode(true);
    copy.querySelectorAll('img, svg, video, [hidden], [aria-hidden="true"], script, style, button').forEach(node => node.remove());
    copy.querySelectorAll('br').forEach(node => node.replaceWith(' '));
    return clean(copy.textContent);
  }

  function primaryContent(doc) {
    const main = doc.querySelector('main');
    const scopes = main ? [main] : [];
    if (main && doc.body.dataset.page === 'contact') {
      const closing = doc.querySelector('footer .footer-brand');
      if (closing) scopes.push(closing);
    }
    return scopes;
  }

  function fieldLabel(element, sourceKey, value, isParagraph) {
    if (knownLabels[sourceKey]) return knownLabels[sourceKey];
    if (element.classList.contains('section-eyebrow')) return 'שם העמוד';
    if (/^H[12]$/.test(element.tagName)) return 'כותרת';
    return `${isParagraph ? 'טקסט' : 'כותרת'} · ${excerpt(value)}`;
  }

  function textFields(scopes) {
    const fields = [];
    const keys = new Set();
    const translations = new Set();

    for (const scope of scopes) {
      for (const element of scope.querySelectorAll(textTargets)) {
        if (element.closest(blocked)) continue;
        if (element.closest('button, [role="tablist"]') && !element.matches('.gm-title, .gm-sub, .pt-name')) continue;

        const source = element.getAttribute('data-i18n') || element.getAttribute('data-pod') || '';
        const nested = element.querySelector(textTargets);
        if (nested && (!source || !element.matches('h1, h2, h3, h4, h5, h6, p'))) continue;
        const text = blockText(element);
        if (!text || (source && translations.has(source))) continue;
        if (source) translations.add(source);
        const multiline = element.matches('p, blockquote, dd') || text.length > 100;
        const label = fieldLabel(element, source, text, multiline);
        const owner = element.closest('[data-client], [data-slug], [data-role]');
        const group = owner && (owner.getAttribute('data-client') || owner.getAttribute('data-slug') || owner.getAttribute('data-role'));
        const fallback = group ? `${group}-${element.classList.contains('gm-sub') ? 'description' : 'title'}` : `text-${fields.length + 1}`;
        const key = addUnique(source || element.id || fallback, keys);
        fields.push({ key, label, text, multiline });
      }
    }
    return fields;
  }

  function assetUrl(value, documentUrl) {
    if (!value) return '';
    try {
      const url = new URL(value, documentUrl);
      if (url.origin !== documentUrl.origin || !/^https?:$/.test(url.protocol) || url.username || url.password) return '';
      if (!/\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(url.pathname)) return '';
      if (/(?:placeholder|spacer|blank|favicon)(?:[.\/-]|$)|gad[_-]mivnim[_-]logo|\/icons\//i.test(url.pathname)) return '';
      return url.href;
    } catch {
      return '';
    }
  }

  function imageFields(scopes, documentUrl) {
    const images = [];
    const keys = new Set();
    for (const scope of scopes) {
      for (const image of scope.querySelectorAll('img')) {
        if (image.closest(blocked)) continue;
        const source = image.getAttribute('data-src') || image.getAttribute('data-lazy-src') || image.getAttribute('src');
        const src = assetUrl(source, documentUrl);
        if (!src || image.matches('.logo-img, .hero-title__logo, .lightbox-img') || image.getAttribute('role') === 'presentation') continue;
        const slot = image.getAttribute('data-cms-img') || image.id;
        const alt = clean(image.getAttribute('alt'));
        const card = image.closest('.gm-item, .pt-item, figure');
        const cardTitle = clean(card?.querySelector('.gm-title, .pt-name, figcaption')?.textContent);
        const label = knownLabels[slot] || cardTitle || (alt && alt !== 'GAD MIVNIM' ? excerpt(alt) : '') || `תמונה ${images.length + 1}`;
        const key = addUnique(slot || `image-${new URL(src).pathname}`, keys);
        images.push({ key, label, src, alt });
      }
    }
    return images;
  }

  async function readText(url) {
    const response = await fetch(url, { method: 'GET', credentials: 'same-origin', redirect: 'error' });
    if (!response.ok) throw new Error('טעינת התוכן נכשלה. נסו שוב.');
    return response.text();
  }

  async function galleryImages(documentUrl) {
    // The public gallery is generated from the built-in project records. Read the
    // four literal photo properties without running the downloaded JavaScript.
    const source = await readText(new URL('js/projects-data.js', documentUrl));
    const photo = /\{\s*src:\s*("(?:[^"\\]|\\.)*")\s*,\s*alt:\s*("(?:[^"\\]|\\.)*")\s*,\s*width:\s*(\d+)\s*,\s*height:\s*(\d+)\s*\}/g;
    const images = new Map();
    for (const [, file, description, width, height] of source.matchAll(photo)) {
      if (Math.min(Number(width), Number(height)) < 500) continue;
      try {
        const src = assetUrl(JSON.parse(file), documentUrl);
        if (!src || images.has(src)) continue;
        const alt = clean(JSON.parse(description));
        images.set(src, { key: `gallery-${new URL(src).pathname}`, label: excerpt(alt) || 'תמונת גלריה', src, alt });
      } catch {
        // Ignore entries that do not conform to the literal record format.
      }
    }
    return [...images.values()];
  }

  async function load(page) {
    const known = pages.get(typeof page === 'string' ? page : page?.id);
    if (!known?.file) throw new Error('העמוד לא נמצא.');
    const url = new URL(known.file, window.location.href);
    const html = await readText(url);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const scopes = primaryContent(doc);
    if (!scopes.length) throw new Error('תוכן העמוד לא נמצא.');
    const fields = textFields(scopes);
    const images = known.id === 'gallery' ? await galleryImages(url) : imageFields(scopes, url);
    return { fields, images };
  }

  window.GAD_SIMPLE_CONTENT = { groups, load };
})();
