(function () {
  'use strict';

  const mp4Type = 'video/mp4';
  const maxVideoBytes = 15 * 1024 * 1024;
  const minHeaderBytes = 16;

  function href(value) {
    if (typeof value !== 'string') return '';
    const link = value.trim();
    if (!link || link.length > 500 || /[\s\x00-\x1f\x7f\\]/.test(link)) return '';
    if (/^\/(?!\/)/.test(link)) return link;
    if (!/^https:\/\/[^/]/i.test(link)) return '';
    try {
      const parsed = new URL(link);
      return parsed.protocol === 'https:' && parsed.hostname && !parsed.username && !parsed.password ? link : '';
    } catch {
      return '';
    }
  }

  function isValid(media) {
    if (!media) return false;
    if (media.kind === 'image') return window.GADSimpleImages.isImage(media.value);
    const value = media.value;
    return media.kind === 'video' && value instanceof Blob && value.type === mp4Type &&
      value.size >= minHeaderBytes && value.size <= maxVideoBytes;
  }

  function looksLikeVideo(file) {
    const type = file.type.toLowerCase();
    if (type.startsWith('video/')) return true;
    return (!type || type === 'application/octet-stream') && /\.mp4$/i.test(file.name || '');
  }

  async function prepare(file) {
    if (!(file instanceof Blob) || !file.size) throw new Error('בחרו תמונה או סרטון MP4.');
    if (!looksLikeVideo(file)) return { kind: 'image', value: await window.GADSimpleImages.prepare(file) };

    const type = file.type.toLowerCase();
    if ((type && type !== mp4Type && type !== 'application/octet-stream') || file.size < minHeaderBytes) {
      throw new Error('יש לבחור סרטון בפורמט MP4.');
    }
    if (file.size > maxVideoBytes) throw new Error('בחרו סרטון בגודל עד 15 MB.');

    let header;
    try { header = new DataView(await file.slice(0, minHeaderBytes).arrayBuffer()); }
    catch { throw new Error('לא הצלחנו לקרוא את הסרטון. בחרו קובץ אחר.'); }
    const boxLength = header.getUint32(0);
    if (header.getUint32(4) !== 0x66747970 || boxLength < minHeaderBytes || boxLength > file.size) {
      throw new Error('הקובץ אינו סרטון MP4 תקין. בחרו סרטון אחר.');
    }
    return { kind: 'video', value: file.slice(0, file.size, mp4Type) };
  }

  window.GADSimpleAdMedia = { prepare, href, isValid };
})();
