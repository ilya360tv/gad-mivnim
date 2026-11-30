(function () {
  'use strict';

  const content = window.GAD_SIMPLE_CONTENT;
  const imageTools = window.GADSimpleImages;
  const pages = new Map(content.groups.flatMap(group => group.pages.map(page => [page.id, page])));
  const records = new Map();
  const nav = document.getElementById('simpleCategories');
  const pageForm = document.getElementById('simpleForm');
  const select = document.getElementById('simpleCategorySelect');
  const title = document.getElementById('simpleTitle');
  const loading = document.getElementById('simpleLoading');
  const body = document.getElementById('simpleBody');
  const textFields = document.getElementById('simpleFields');
  const paragraphs = document.getElementById('simpleParagraphs');
  const photos = document.getElementById('simpleImages');
  const status = document.getElementById('simpleStatus');
  const imageStatus = document.getElementById('simpleImageStatus');
  const upload = document.getElementById('simpleUpload');
  const save = document.getElementById('simpleSave');
  let current;
  let database;
  const ads = window.GADSimpleAds.mount(document.getElementById('simpleAds'), {
    load: () => readSaved('trial:ads'),
    save: items => writeSaved('trial:ads', items)
  });

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(className, text) {
    const node = element('button', className, text);
    node.type = 'button';
    return node;
  }

  function openDatabase() {
    if (!database) {
      database = new Promise((resolve, reject) => {
        const request = indexedDB.open('gm-simple-content-pilot', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('pages');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('Storage is busy'));
      }).catch(error => { database = null; throw error; });
    }
    return database;
  }

  async function readSaved(key) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = db.transaction('pages').objectStore('pages').get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function writeSaved(key, data) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('pages', 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onabort = transaction.onerror = () => reject(transaction.error);
      transaction.objectStore('pages').put(data, key);
    });
  }

  function cleanState(raw, baseline) {
    const data = raw || {};
    const fields = Object.fromEntries(baseline.fields.flatMap(({ key }) => typeof data.fields?.[key] === 'string' ? [[key, data.fields[key]]] : []));
    const replacements = Object.fromEntries(baseline.images.flatMap(({ key }) => imageTools.isImage(data.replacements?.[key]) ? [[key, data.replacements[key]]] : []));
    return {
      fields,
      paragraphs: Array.isArray(data.paragraphs) ? data.paragraphs.filter(item => typeof item === 'string') : [],
      replacements,
      addedImages: Array.isArray(data.addedImages) ? data.addedImages.filter(imageTools.isImage) : []
    };
  }

  function setStatus(text, tone = '') {
    status.textContent = text;
    status.dataset.tone = tone;
  }

  function refresh(record) {
    if (record !== current?.record) return;
    const dirty = record.dirty;
    save.disabled = !dirty || !!record.pending || record.saving;
    if (record.saving) setStatus('שומר את השינויים…');
    else if (record.saveError) setStatus('השמירה בדפדפן נכשלה. השינויים עדיין כאן ואפשר לנסות שוב.', 'error');
    else if (dirty) setStatus('יש שינויים שלא נשמרו.');
    else if (record.justSaved) setStatus('השינויים נשמרו בדפדפן.', 'ok');
    else setStatus('');
    imageStatus.textContent = record.pending ? 'מכין את התמונה…' : record.imageError;
  }

  function changed(record) {
    record.revision++;
    record.dirty = true;
    record.justSaved = false;
    record.saveError = false;
    refresh(record);
  }

  function textField(labelText, value, multiline, id) {
    const wrapper = element('div', 'text-field');
    const label = element('label', '', labelText);
    const input = element(multiline ? 'textarea' : 'input');
    input.id = id;
    label.htmlFor = id;
    input.value = value;
    input.dir = 'auto';
    if (multiline) input.rows = value.length > 300 ? 5 : 3;
    wrapper.append(label, input);
    return { wrapper, label, input };
  }

  function renderFields(record) {
    const inputs = record.baseline.fields.map(({ key, label, text, multiline }, index) => {
      const value = record.draft.fields[key] ?? text;
      const { wrapper, input } = textField(label, value, multiline, `field-${index}`);
      input.dataset.field = key;
      input.addEventListener('input', () => {
        if (input.value === text) delete record.draft.fields[key];
        else record.draft.fields[key] = input.value;
        changed(record);
      });
      return wrapper;
    });
    textFields.replaceChildren(...inputs.slice(0, 5));
    if (inputs.length > 5) {
      const more = element('details', 'more-fields');
      const rest = element('div', 'text-fields');
      rest.append(...inputs.slice(5));
      more.append(element('summary', '', 'טקסטים נוספים'), rest);
      textFields.append(more);
    }
  }

  function renderParagraphs(record) {
    paragraphs.replaceChildren(...record.draft.paragraphs.map((text, index) => {
      const { wrapper, label, input } = textField('פסקה נוספת', text, true, `paragraph-${index}`);
      const head = element('div', 'paragraph-header');
      const remove = button('remove-paragraph', 'הסר פסקה');
      input.dataset.paragraph = String(index);
      input.placeholder = 'כתבו כאן את הפסקה';
      input.addEventListener('input', () => {
        record.draft.paragraphs[index] = input.value;
        changed(record);
      });
      remove.addEventListener('click', () => {
        record.draft.paragraphs.splice(index, 1);
        changed(record);
        renderParagraphs(record);
        const remaining = paragraphs.querySelectorAll('textarea');
        (remaining[Math.min(index, remaining.length - 1)] || document.getElementById('simpleAdd')).focus();
      });
      wrapper.prepend(head);
      head.append(label, remove);
      return wrapper;
    }));
  }

  async function prepareImage(record, file, key) {
    if (!file) return;
    const ticket = Symbol();
    if (key) record.imageSelections.set(key, ticket);
    record.pending++;
    record.imageError = '';
    refresh(record);
    try {
      const src = await imageTools.prepare(file);
      if (key && record.imageSelections.get(key) !== ticket) return;
      if (key) record.draft.replacements[key] = src;
      else record.draft.addedImages.push(src);
      changed(record);
      if (record === current?.record) renderImages(record);
    } catch (error) {
      if (!key || record.imageSelections.get(key) === ticket) record.imageError = error.message;
    } finally {
      record.pending--;
      if (key && record.imageSelections.get(key) === ticket) record.imageSelections.delete(key);
      refresh(record);
    }
  }

  function imageCard(src, alt, captionText) {
    const card = element('figure', 'image-card');
    const image = element('img');
    image.src = src;
    image.alt = alt;
    image.loading = 'lazy';
    const caption = element('figcaption', 'image-caption');
    const name = element('span', '', captionText);
    name.title = captionText;
    caption.append(name);
    card.append(image, caption);
    return { card, caption };
  }

  function renderImages(record) {
    const existing = record.baseline.images.map(image => {
      const { card, caption } = imageCard(record.draft.replacements[image.key] || image.src, image.alt, image.label);
      const label = element('label', 'replace-image', 'החלף תמונה');
      const input = element('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.addEventListener('change', () => prepareImage(record, input.files[0], image.key));
      label.append(input);
      caption.append(label);
      return card;
    });
    const added = record.draft.addedImages.map((src, index) => {
      const { card, caption } = imageCard(src, '', 'תמונה נוספת');
      const remove = button('remove-paragraph', 'הסר תמונה');
      remove.addEventListener('click', () => {
        record.draft.addedImages.splice(index, 1);
        record.imageError = '';
        changed(record);
        renderImages(record);
        upload.focus();
      });
      caption.append(remove);
      return card;
    });
    photos.replaceChildren(...added, ...existing);
  }

  function loadRecord(page) {
    if (!records.has(page.id)) {
      records.set(page.id, Promise.all([content.load(page), readSaved(page.id).catch(() => null)]).then(([baseline, stored]) => ({
        page, baseline, draft: cleanState(stored, baseline), dirty: false, revision: 0, pending: 0, imageSelections: new Map(), imageError: ''
      })).catch(error => {
        records.delete(page.id);
        throw error;
      }));
    }
    return records.get(page.id);
  }

  async function choose(page) {
    const selection = { page, record: null };
    current = selection;
    select.value = page.id;
    title.textContent = page.label;
    nav.querySelectorAll('[data-category]').forEach(item => {
      if (item.dataset.category === page.id) {
        item.setAttribute('aria-current', 'true');
        const group = item.closest('details');
        if (group) group.open = true;
      } else item.removeAttribute('aria-current');
    });
    history.replaceState(null, '', `#${page.id}`);
    const showAds = page.id === 'ads';
    pageForm.hidden = showAds;
    ads.show(showAds);
    if (showAds) return;
    body.hidden = true;
    loading.hidden = false;
    loading.textContent = 'טוען את התוכן…';
    save.disabled = true;
    setStatus('');
    try {
      const record = await loadRecord(page);
      if (current !== selection) return;
      current.record = record;
      renderFields(record);
      renderParagraphs(record);
      renderImages(record);
      refresh(record);
      loading.hidden = true;
      body.hidden = false;
    } catch {
      if (current !== selection) return;
      const retry = button('add-paragraph', 'נסה שוב');
      retry.addEventListener('click', () => choose(page));
      loading.textContent = 'לא הצלחנו לטעון את הקטגוריה. ';
      loading.append(retry);
    }
  }

  content.groups.forEach(group => {
    const list = group.label ? element('details') : nav;
    const options = group.label ? element('optgroup') : select;
    if (group.label) {
      list.append(element('summary', '', group.label));
      nav.append(list);
      options.label = group.label;
      select.append(options);
    }
    group.pages.forEach(page => {
      const choice = button('', page.label);
      choice.dataset.category = page.id;
      choice.addEventListener('click', () => { if (current?.page !== page || !current.record) choose(page); });
      list.append(choice);
      const option = element('option', '', page.label);
      option.value = page.id;
      options.append(option);
    });
  });

  select.addEventListener('change', () => choose(pages.get(select.value)));
  document.getElementById('simpleAdd').addEventListener('click', () => {
    const record = current.record;
    record.draft.paragraphs.push('');
    changed(record);
    renderParagraphs(record);
    paragraphs.lastElementChild.querySelector('textarea').focus();
  });
  upload.addEventListener('change', () => {
    const file = upload.files[0];
    upload.value = '';
    prepareImage(current.record, file);
  });
  pageForm.addEventListener('submit', async event => {
    event.preventDefault();
    const record = current?.record;
    if (!record?.dirty || record.pending || record.saving) return;
    const version = record.revision;
    const saved = cleanState(record.draft, record.baseline);
    saved.paragraphs = saved.paragraphs.filter(text => text.trim());
    record.saving = true;
    record.saveError = false;
    refresh(record);
    try {
      await writeSaved(record.page.id, saved);
      if (record.revision === version) {
        record.draft = saved;
        record.dirty = false;
        record.justSaved = true;
        if (record === current?.record) renderParagraphs(record);
      }
    } catch {
      record.saveError = true;
    } finally {
      record.saving = false;
      refresh(record);
    }
  });

  choose(pages.get(location.hash.slice(1)) || pages.get('about'));
})();
