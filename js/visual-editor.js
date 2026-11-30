(function () {
  'use strict';

  const publishedKey = 'gm:visual-editor:trial:published:v1';
  const draftKey = 'gm:visual-editor:trial:draft:v1';
  const rasterData = /^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/;
  const pages = {
    home: { file: 'index.html', title: 'דף הבית', hint: 'לחצו על כותרת או תמונה כדי לערוך.' },
    projects: { file: 'projects.html', title: 'פרויקטים', hint: 'לחצו על הוספת פרויקט כדי להוסיף כרטיס לניסוי.' }
  };
  const homeFields = [
    { key: 'heading', selector: '.hero-title--mq', label: 'עריכת הכותרת' },
    { key: 'intro', selector: '[data-i18n="hero_showroom"]', label: 'עריכת שורת התיאור' },
    { key: 'photo', selector: '[data-cms-img="img.home.showroom"]', label: 'החלפת תמונה' }
  ];

  const frame = document.getElementById('veFrame');
  const panel = document.getElementById('vePanel');
  const panelTitle = document.getElementById('vePanelTitle');
  const fields = document.getElementById('veFields');
  const form = document.getElementById('veForm');
  const done = document.getElementById('veDone');
  const mode = document.getElementById('veMode');
  const publish = document.getElementById('vePublish');
  const hint = document.getElementById('veHint');
  const status = document.getElementById('veStatus');
  const pageButtons = document.querySelectorAll('[data-page]');

  let published = readState('localStorage', publishedKey) || cleanState();
  let draft = readState('sessionStorage', draftKey) || cleanState(published);
  let activePage;
  let context;
  let activeEditor;
  let editing = true;
  let statusTimer;

  function cleanState(value = {}) {
    const project = value.project;
    return {
      heading: safeText(value.heading, 80),
      intro: safeText(value.intro, 160),
      photo: safePhoto(value.photo),
      project: project && safeText(project.name, 200) ? {
        name: safeText(project.name, 200),
        description: safeText(project.description, 600),
        image: safePhoto(project.image)
      } : null
    };
  }

  function safeText(value, max) {
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
  }

  function safePhoto(value) {
    return typeof value === 'string' && value.length < 1_650_000 && rasterData.test(value) ? value : '';
  }

  function readState(storage, key) {
    try {
      const value = JSON.parse(window[storage].getItem(key));
      return value && typeof value === 'object' ? cleanState(value) : null;
    } catch {
      return null;
    }
  }

  function saveDraft() {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      // The current page still holds the draft if browser storage is unavailable.
    }
    renderActions();
  }

  function showStatus(message, duration = 4800) {
    clearTimeout(statusTimer);
    status.textContent = message;
    if (duration) statusTimer = setTimeout(() => { status.textContent = ''; }, duration);
  }

  function renderActions() {
    const busy = activeEditor && activeEditor.invalid;
    publish.disabled = !context || !!busy || JSON.stringify(draft) === JSON.stringify(published);
    mode.disabled = !context;
    mode.textContent = editing ? 'תצוגה מקדימה' : 'חזרה לעריכה';
    hint.textContent = editing ? pages[activePage].hint : 'כאן רואים איך העמוד נראה אחרי השינויים.';
  }

  function closeEditor(restoreFocus = true) {
    const editor = activeEditor;
    activeEditor = null;
    panel.hidden = true;
    fields.replaceChildren();
    if (editor && restoreFocus && editor.trigger.isConnected) editor.trigger.focus();
    refreshPage();
  }

  function choosePage(key) {
    if (key === activePage && context) return;
    closeEditor(false);
    context?.disconnect();
    context = null;
    activePage = key;
    pageButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.page === key)));
    frame.title = `${pages[key].title} בתצוגת עריכה`;
    frame.src = pages[key].file;
    renderActions();
  }

  function addFrameStyle(doc) {
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('css/visual-editor-preview.css', location.href).href;
    doc.head.append(link);
  }

  function control(doc, label, handler) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 've-preview-control';
    button.textContent = label;
    button.addEventListener('click', () => handler(button));
    return button;
  }

  function headlineNode(title) {
    const source = title.querySelector('.hero-mq__src');
    return source && Array.from(source.childNodes).find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
  }

  function homeValue(key, target) {
    if (key === 'heading') return headlineNode(target)?.textContent.trim() || '';
    if (key === 'intro') return target.textContent.trim();
    return target.getAttribute('src') || '';
  }

  function showHomeValue(key, target, value) {
    if (key === 'heading') {
      const node = headlineNode(target);
      if (node && node.textContent.trim() !== value) node.textContent = ` ${value}`;
    } else if (key === 'intro') {
      if (target.textContent !== value) target.textContent = value;
    } else {
      target.classList.toggle('ve-photo-override', !!draft.photo);
      if (target.getAttribute('src') !== value) target.setAttribute('src', value);
    }
  }

  function mountHome(doc, view) {
    const entries = homeFields.flatMap(field => {
      const target = doc.querySelector(field.selector);
      if (!target) return [];
      const button = control(doc, field.label, trigger => editHome(field, target, trigger));
      button.classList.add('ve-preview-handle');
      doc.body.append(button);
      return [{ ...field, target, button }];
    });
    let positionFrame;

    function position() {
      view.cancelAnimationFrame(positionFrame);
      positionFrame = view.requestAnimationFrame(() => {
        entries.forEach(entry => {
          const rect = entry.target.getBoundingClientRect();
          const visible = rect.height && rect.bottom > 8 && rect.top < view.innerHeight - 8;
          entry.button.hidden = !editing || !visible;
          if (entry.button.hidden) return;
          const left = Math.min(view.innerWidth - entry.button.offsetWidth - 8, Math.max(8, rect.right - entry.button.offsetWidth));
          const top = Math.min(view.innerHeight - entry.button.offsetHeight - 8, Math.max(8, rect.top - entry.button.offsetHeight / 2));
          entry.button.style.left = `${left}px`;
          entry.button.style.top = `${top}px`;
        });
      });
    }

    function render() {
      entries.forEach(({ key, target }) => {
        target.toggleAttribute('data-ve-target', editing);
        if (draft[key]) showHomeValue(key, target, draft[key]);
      });
      position();
    }

    const resize = new ResizeObserver(position);
    const mutation = new MutationObserver(render);
    entries.forEach(({ key, target }) => {
      resize.observe(target);
      const source = key === 'heading' ? target.querySelector('.hero-mq__src') : target;
      if (source) mutation.observe(source, key === 'photo' ? { attributes: true, attributeFilter: ['src'] } : { childList: true, subtree: true, characterData: true });
    });
    view.addEventListener('scroll', position, { passive: true });
    view.addEventListener('resize', position);
    doc.addEventListener('click', event => {
      if (!editing) return;
      const entry = entries.find(item => item.target.contains(event.target));
      if (!entry) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      editHome(entry, entry.target, entry.button);
    }, true);

    return {
      render,
      disconnect() {
        resize.disconnect();
        mutation.disconnect();
        view.cancelAnimationFrame(positionFrame);
        view.removeEventListener('scroll', position);
        view.removeEventListener('resize', position);
      }
    };
  }

  function mountProjects(doc) {
    const stage = doc.querySelector('.projects-stage');
    if (!stage) return null;
    const slot = doc.createElement('div');
    slot.id = 'veProjectSlot';
    const add = control(doc, 'הוסף פרויקט', trigger => editProject(slot, trigger));
    add.classList.add('ve-preview-project-action');
    stage.before(add, slot);
    return {
      render() {
        add.hidden = !editing;
        add.textContent = draft.project ? 'ערוך את פרויקט הניסיון' : 'הוסף פרויקט';
        if (activeEditor?.key !== 'project') window.VisualEditProjects.render(slot, draft.project);
      },
      disconnect() {}
    };
  }

  function refreshPage() {
    if (!activePage) return;
    context?.render();
    renderActions();
  }

  function openEditor(key, label, trigger) {
    if (activeEditor?.key === key && activeEditor.trigger === trigger) return null;
    closeEditor(false);
    const editor = { key, trigger, invalid: false };
    activeEditor = editor;
    panelTitle.textContent = label;
    done.disabled = false;
    panel.hidden = false;
    return editor;
  }

  function setValidity(editor, valid) {
    if (activeEditor !== editor) return;
    editor.invalid = !valid;
    done.disabled = !valid;
    renderActions();
  }

  function fieldInput(type, label) {
    const wrapper = document.createElement('label');
    const name = document.createElement('span');
    name.textContent = label;
    const input = document.createElement(type);
    wrapper.append(name, input);
    fields.append(wrapper);
    return input;
  }

  function editHome(field, target, trigger) {
    const editor = openEditor(field.key, field.label, trigger);
    if (!editor) return;
    if (field.key === 'photo') {
      editPhoto(editor);
      return;
    }

    const input = fieldInput(field.key === 'heading' ? 'input' : 'textarea', field.key === 'heading' ? 'כותרת ראשית' : 'שורת תיאור');
    input.maxLength = field.key === 'heading' ? 80 : 160;
    input.required = true;
    input.value = draft[field.key] || homeValue(field.key, target);
    input.addEventListener('input', () => {
      const text = safeText(input.value, input.maxLength);
      setValidity(editor, !!text);
      if (!text || activeEditor !== editor) return;
      draft[field.key] = text;
      showHomeValue(field.key, target, text);
      saveDraft();
    });
    input.focus();
    input.select();
  }

  function editPhoto(editor) {
    const upload = fieldInput('input', 'בחרו תמונה');
    upload.type = 'file';
    upload.accept = 'image/jpeg,image/png,image/webp';
    const feedback = document.createElement('p');
    feedback.className = 've-field-status';
    feedback.setAttribute('role', 'status');
    fields.append(feedback);
    let selection = 0;
    upload.addEventListener('change', async () => {
      const file = upload.files[0];
      if (!file) return;
      const currentSelection = ++selection;
      setValidity(editor, false);
      feedback.textContent = 'מכין את התמונה…';
      try {
        const photo = await readPhoto(file);
        if (activeEditor !== editor || currentSelection !== selection) return;
        draft.photo = photo;
        feedback.textContent = 'התמונה מוצגת בעמוד.';
        refreshPage();
        saveDraft();
      } catch (error) {
        if (activeEditor !== editor || currentSelection !== selection) return;
        feedback.textContent = error.message;
      } finally {
        if (currentSelection === selection) setValidity(editor, true);
      }
    });
    upload.focus();
  }

  async function readPhoto(file) {
    if (!/^image\/(?:jpeg|png|webp)$/.test(file.type) || file.size > 15_000_000) {
      throw new Error('בחרו תמונת JPG, PNG או WebP עד 15 מגה־בייט.');
    }

    let image;
    try {
      image = await createImageBitmap(file);
      const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const pixels = canvas.getContext('2d');
      pixels.fillStyle = '#fff';
      pixels.fillRect(0, 0, canvas.width, canvas.height);
      pixels.drawImage(image, 0, 0, canvas.width, canvas.height);
      const result = safePhoto(canvas.toDataURL('image/jpeg', .85));
      if (result) return result;
    } catch {
      // An invalid image can pass the file type check and fail to decode.
    } finally {
      image?.close();
    }
    throw new Error('לא הצלחנו לפתוח את התמונה. נסו קובץ אחר.');
  }

  function editProject(slot, trigger) {
    const editor = openEditor('project', draft.project ? 'עריכת פרויקט' : 'הוספת פרויקט', trigger);
    if (!editor) return;
    const project = window.VisualEditProjects.mount({
      form: fields,
      preview: slot,
      project: draft.project,
      readPhoto,
      onChange(value, valid) {
        if (activeEditor !== editor) return;
        setValidity(editor, valid);
        if (!valid) return;
        draft.project = value;
        saveDraft();
      }
    });
    setValidity(editor, project.isValid());
    project.focus();
  }

  frame.addEventListener('load', () => {
    const doc = frame.contentDocument;
    if (!activePage || !doc || doc.URL === 'about:blank') return;
    const page = new URL(doc.URL).pathname.split('/').at(-1);
    if (page !== pages[activePage].file) {
      showStatus('העמוד לא נטען. נסו לבחור אותו שוב.', 0);
      return;
    }

    closeEditor(false);
    context?.disconnect();
    const view = frame.contentWindow;
    doc.addEventListener('submit', event => event.preventDefault(), true);
    doc.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link) return;
      const url = new URL(link.href, doc.URL);
      if (url.origin === location.origin && url.hash && url.pathname === new URL(doc.URL).pathname) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (url.origin !== location.origin) return;
      const route = Object.entries(pages).find(([, item]) => url.pathname === `/${item.file}`);
      if (route) choosePage(route[0]);
    }, true);
    addFrameStyle(doc);
    context = activePage === 'home' ? mountHome(doc, view) : mountProjects(doc);
    if (context) showStatus('');
    refreshPage();
  });

  pageButtons.forEach(button => button.addEventListener('click', () => choosePage(button.dataset.page)));
  document.getElementById('veClose').addEventListener('click', () => closeEditor());
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeEditor();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!activeEditor?.invalid) closeEditor();
  });

  mode.addEventListener('click', () => {
    editing = !editing;
    closeEditor(false);
  });

  publish.addEventListener('click', () => {
    try {
      localStorage.setItem(publishedKey, JSON.stringify(draft));
    } catch {
      showStatus('השמירה בדפדפן נכשלה. נסו תמונה קטנה יותר או פתחו את הניסוי בחלון רגיל.');
      return;
    }
    published = cleanState(draft);
    try { sessionStorage.removeItem(draftKey); } catch { /* Published state is already stored. */ }
    editing = false;
    closeEditor(false);
    showStatus('נשמר בתצוגת הניסיון בדפדפן הזה.');
  });

  choosePage('home');
})();
