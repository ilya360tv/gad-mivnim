(function () {
  'use strict';

  const mediaTools = window.GADSimpleAdMedia;

  function mount(root, storage) {
    const form = root.querySelector('[data-ad-form]');
    const listSection = root.querySelector('[data-ad-list-section]');
    const list = root.querySelector('[data-ad-list]');
    const name = root.querySelector('#simpleAdName');
    const file = root.querySelector('#simpleAdFile');
    const link = root.querySelector('#simpleAdLink');
    const preview = root.querySelector('[data-ad-preview]');
    const mediaStatus = root.querySelector('[data-ad-media-status]');
    const status = root.querySelector('[data-ad-status]');
    const add = root.querySelector('[data-ad-new]');
    const cancel = root.querySelector('[data-ad-cancel]');
    const submit = root.querySelector('[data-ad-save]');

    let items;
    let draft;
    let isActive = false;
    let loading = false;
    let saving = false;
    let processing = false;
    let selection = 0;
    let renderedMedia;
    let videoUrl = '';

    function message(text, error = false) {
      status.textContent = text;
      status.dataset.error = String(error);
    }

    function clearPreview() {
      preview.replaceChildren();
      preview.hidden = true;
      renderedMedia = null;
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      videoUrl = '';
    }

    function drawPreview() {
      if (!isActive || !draft?.media) {
        clearPreview();
        return;
      }
      if (renderedMedia === draft.media) {
        preview.firstElementChild.setAttribute(renderedMedia.kind === 'image' ? 'alt' : 'aria-label', name.value.trim());
        return;
      }
      clearPreview();
      renderedMedia = draft.media;
      const isVideo = renderedMedia.kind === 'video';
      const media = document.createElement(isVideo ? 'video' : 'img');
      if (isVideo) {
        videoUrl = URL.createObjectURL(renderedMedia.value);
        media.src = videoUrl;
        media.controls = true;
        media.playsInline = true;
        media.preload = 'metadata';
        media.setAttribute('aria-label', name.value.trim());
        media.addEventListener('error', () => {
          if (preview.firstElementChild === media) mediaStatus.textContent = 'הדפדפן לא הצליח להציג את הסרטון. אפשר לבחור קובץ אחר.';
        });
      } else {
        media.src = renderedMedia.value;
        media.alt = name.value.trim();
      }
      preview.append(media);
      preview.hidden = false;
    }

    function sync() {
      form.hidden = !draft;
      listSection.hidden = !items?.length || !!draft;
      cancel.hidden = !items?.length;
      submit.disabled = !draft?.media || !name.value.trim() || processing || saving;
      name.disabled = link.disabled = file.disabled = cancel.disabled = saving;
      drawPreview();
    }

    function edit(ad, focus = true) {
      selection++;
      processing = false;
      draft = ad ? { ...ad } : { media: null };
      name.value = ad?.name || '';
      link.value = ad?.link || '';
      file.value = '';
      mediaStatus.textContent = '';
      message('');
      sync();
      if (focus) name.focus();
    }

    function drawList() {
      list.replaceChildren(...items.map(ad => {
        const row = document.createElement('li');
        row.className = 'ad-row';
        const caption = document.createElement('span');
        caption.textContent = ad.name;
        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.textContent = 'ערוך';
        editButton.setAttribute('aria-label', `ערוך ${ad.name}`);
        editButton.addEventListener('click', () => edit(ad));
        row.append(caption, editButton);
        return row;
      }));
    }

    async function loadList() {
      loading = true;
      message('טוען את הפרסומות…');
      try {
        const saved = await storage.load();
        items = Array.isArray(saved) ? saved.filter(ad => ad && typeof ad.name === 'string' && mediaTools.isValid(ad.media)) : [];
        drawList();
        if (!items.length) edit(null, false);
        message('');
      } catch {
        message('לא הצלחנו לפתוח את האחסון בדפדפן. בחרו שוב בקטגוריית פרסומות כדי לנסות מחדש.', true);
      } finally {
        loading = false;
        sync();
      }
    }

    function show(active) {
      isActive = active;
      root.hidden = !active;
      if (active && !items && !loading) loadList();
      sync();
    }

    add.addEventListener('click', () => edit(null));
    cancel.addEventListener('click', () => {
      draft = null;
      selection++;
      processing = false;
      message('');
      sync();
      add.focus();
    });
    name.addEventListener('input', sync);
    link.addEventListener('input', () => message(''));
    file.addEventListener('change', async () => {
      const selected = file.files[0];
      file.value = '';
      if (!selected) return;
      const ticket = ++selection;
      processing = true;
      mediaStatus.textContent = 'מכין את הקובץ…';
      sync();
      try {
        const media = await mediaTools.prepare(selected);
        if (ticket !== selection || !draft) return;
        draft.media = media;
        mediaStatus.textContent = '';
      } catch (error) {
        if (ticket === selection) mediaStatus.textContent = error.message;
      } finally {
        if (ticket === selection) {
          processing = false;
          sync();
        }
      }
    });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const description = name.value.trim();
      if (!draft?.media || !description || processing || saving) return;
      const href = mediaTools.href(link.value);
      if (link.value.trim() && !href) {
        message('הקלידו כתובת שמתחילה ב־https:// או קישור לעמוד באתר, למשל /contact.html.', true);
        link.focus();
        return;
      }

      const ad = { id: draft.id || crypto.randomUUID(), name: description, link: href, media: draft.media };
      const next = draft.id ? items.map(item => item.id === ad.id ? ad : item) : [ad, ...items];
      saving = true;
      message('שומר את הפרסומת…');
      sync();
      try {
        await storage.save(next);
        items = next;
        draft = null;
        drawList();
        message('הפרסומת נשמרה בדפדפן.');
      } catch {
        message('לא הצלחנו לשמור. אפשר לנסות שוב או לבחור קובץ קטן יותר.', true);
      } finally {
        saving = false;
        sync();
        if (!draft && isActive) add.focus();
      }
    });

    return { show };
  }

  window.GADSimpleAds = { mount };
})();
