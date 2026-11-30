(function () {
  'use strict';

  const languages = [['he', 'עברית'], ['en', 'אנגלית'], ['ru', 'רוסית'], ['fr', 'צרפתית']];

  function mount(root, options) {
    const document = root.ownerDocument;
    const form = element('form', 'st-page-texts');
    const cards = element('div', 'st-text-cards');
    const actions = element('div', 'st-text-actions');
    const status = element('p', 'st-text-status');
    const publish = button('adm-btn adm-btn-primary', 'פרסם שינויים', 'submit');
    const items = [];
    let busy = false;

    form.noValidate = true;
    status.setAttribute('role', 'status');
    actions.append(publish, status);
    form.append(actions, cards);

    function element(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function button(className, text, type = 'button') {
      const node = element('button', className, text);
      node.type = type;
      return node;
    }

    function message(text, error = false) {
      status.textContent = text;
      status.dataset.error = String(error);
    }

    function normalized(item, field) {
      const control = item.controls[field];
      if (!item.rich) return control.value.trim();
      return options.cleanRich(control.innerHTML).replace(/^(<br>)+|(<br>)+$/g, '').trim();
    }

    function readPatch(item, mode) {
      const patch = { ...item.changes };
      if (mode !== item.row.status) patch.status = mode;
      return patch;
    }

    function hasChanges(item) {
      return Object.keys(item.changes).length > 0;
    }

    function rowError(item, text) {
      item.error.textContent = text;
      item.error.hidden = !text;
    }

    function paintState(item) {
      const dirty = hasChanges(item);
      const published = item.row.status === 'published';
      item.badge.hidden = !dirty && published;
      item.badge.textContent = dirty ? 'טרם פורסם' : 'טיוטה';
      item.badge.dataset.state = dirty ? 'dirty' : published ? 'published' : 'draft';
      item.saveDraft.textContent = published ? 'העבר לטיוטה' : 'שמור כטיוטה';
      item.saveDraft.disabled = busy || (!published && !dirty);
      item.publishDraft.hidden = published;
      item.publishDraft.disabled = busy;
      item.history.disabled = busy;
      item.toolbar?.querySelectorAll('button').forEach(control => { control.disabled = busy; });
      for (const control of Object.values(item.controls)) {
        if (item.rich) {
          control.setAttribute('contenteditable', String(!busy));
          control.setAttribute('aria-disabled', String(busy));
        } else control.disabled = busy;
      }
      return dirty;
    }

    function refresh() {
      const dirty = items.map(paintState).some(Boolean);
      publish.disabled = busy || !dirty;
      form.setAttribute('aria-busy', String(busy));
    }

    function apply(item, row) {
      Object.assign(item.row, row);
      item.heading.textContent = options.label(item.row, item.index);
      for (const [language] of languages) {
        const key = `value_${language}`;
        const control = item.controls[key];
        const value = item.row[key] || '';
        if (item.rich) control.innerHTML = options.cleanRich(value);
        else control.value = options.plainText(value);
        item.baseline[key] = normalized(item, key);
        control.removeAttribute('aria-invalid');
      }
      item.changes = {};
    }

    function makeField(item, label, language, titleId, index) {
      const key = `value_${language}`;
      const id = `studio-page-text-${index}-${language}`;
      const wrap = element('div', 'adm-field');
      const caption = element('label', '', label);
      const control = element(item.rich ? 'div' : 'textarea', item.rich ? 'st-rich adm-input' : 'adm-input');
      caption.htmlFor = id;
      caption.id = `${id}-label`;
      if (language === 'he') caption.className = 'st-text-language';
      control.id = id;
      control.dir = language === 'he' ? 'rtl' : 'ltr';
      control.lang = language;
      control.setAttribute('aria-labelledby', `${titleId} ${caption.id}`);
      if (item.rich) {
        control.setAttribute('contenteditable', 'true');
        control.setAttribute('role', 'textbox');
        control.setAttribute('aria-multiline', 'true');
        control.addEventListener('paste', event => {
          if (!event.clipboardData) return;
          event.preventDefault();
          const pastedHtml = event.clipboardData.getData('text/html');
          if (pastedHtml) document.execCommand('insertHTML', false, options.cleanRich(pastedHtml));
          else document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
          control.dispatchEvent(new Event('input'));
        });
      } else {
        const original = item.row[key] || '';
        control.rows = original.length > 130 || original.includes('\n') ? 4 : 2;
      }
      control.addEventListener('input', () => {
        if (busy) return;
        const value = normalized(item, key);
        if (value === item.baseline[key]) delete item.changes[key];
        else item.changes[key] = value || null;
        rowError(item, '');
        control.removeAttribute('aria-invalid');
        message('');
        paintState(item);
        publish.disabled = busy || !items.some(hasChanges);
      });
      item.controls[key] = control;
      wrap.append(caption, control);
      return wrap;
    }

    function assertHebrew(item) {
      const text = normalized(item, 'value_he');
      if ((item.rich ? options.plainText(text) : text).trim()) return true;
      rowError(item, 'יש למלא את הטקסט בעברית.');
      const control = item.controls.value_he;
      control.setAttribute('aria-invalid', 'true');
      control.focus();
      return false;
    }

    async function save(requests, mode) {
      if (busy || !requests.length) return;
      if (!requests.every(({ item }) => assertHebrew(item))) return;
      busy = true;
      for (const { item } of requests) rowError(item, '');
      refresh();
      message(mode === 'draft' ? 'שומר כטיוטה…' : 'מפרסם את השינויים…');

      const results = await Promise.all(requests.map(async ({ item, patch }) => {
        try {
          const row = await options.update(item.row, patch);
          apply(item, { ...patch, ...row });
          return true;
        } catch (error) {
          rowError(item, error?.he || 'שמירת הטקסט נכשלה. אפשר לנסות שוב.');
          return false;
        }
      }));
      busy = false;
      refresh();
      const saved = results.filter(Boolean).length;
      const failed = results.length - saved;
      if (failed) {
        message(saved ? 'חלק מהשינויים נשמרו. אפשר לנסות שוב עבור הקטעים שלא נשמרו.' : 'השינויים לא נשמרו. אפשר לנסות שוב.', true);
        return;
      }
      const notice = mode === 'draft' ? 'הטקסט נשמר כטיוטה.' : 'השינויים פורסמו לאתר.';
      message(notice);
      if (form.isConnected) options.toast?.(notice);
    }

    for (const [index, row] of options.rows.entries()) {
      if (row.type !== 'text' && row.type !== 'rich') continue;
      const card = element('article', 'st-text-card');
      const headingId = `studio-page-text-title-${index}`;
      const head = element('div', 'st-text-card-head');
      const heading = element('h3', '', options.label(row, index));
      heading.id = headingId;
      const badge = element('span', 'st-text-state');
      head.append(heading, badge);
      const main = element('div', 'st-text-main');
      const advanced = element('details', 'st-text-options');
      advanced.append(element('summary', '', 'תרגומים ואפשרויות נוספות'));
      const secondary = element('div', 'st-text-options-body');
      advanced.append(secondary);
      const history = button('adm-btn adm-btn-ghost', 'גרסאות');
      const saveDraft = button('adm-btn', 'שמור כטיוטה');
      const publishDraft = button('adm-btn', 'פרסם טיוטה');
      const error = element('p', 'adm-error st-text-error');
      error.setAttribute('role', 'alert');
      error.hidden = true;
      const item = { row, index, rich: row.type === 'rich', controls: {}, baseline: {}, changes: {}, heading, badge, history, saveDraft, publishDraft, error };
      for (const [language, label] of languages) {
        (language === 'he' ? main : secondary).append(makeField(item, label, language, headingId, index));
      }

      if (item.rich) {
        const richOptions = element('details', 'st-text-format');
        richOptions.append(element('summary', '', 'עיצוב הטקסט בעברית'));
        const tools = element('div');
        tools.innerHTML = options.toolbar();
        options.bindTools(tools, item.controls.value_he);
        richOptions.append(tools);
        secondary.prepend(richOptions);
        item.toolbar = tools;
      }

      history.addEventListener('click', () => {
        if (busy) return;
        options.versions(row, restored => {
          if (!restored) return;
          apply(item, restored);
          rowError(item, '');
          message('הגרסה שוחזרה.');
          refresh();
        });
      });
      saveDraft.addEventListener('click', () => {
        if (busy) return;
        if (row.status === 'published' && !window.confirm('העברה לטיוטה תסתיר באתר את העריכה המפורסמת של קטע זה. להמשיך?')) return;
        const patch = readPatch(item, 'draft');
        if (Object.keys(patch).length) save([{ item, patch }], 'draft');
      });
      publishDraft.addEventListener('click', () => {
        if (busy || row.status === 'published') return;
        save([{ item, patch: readPatch(item, 'published') }], 'published');
      });
      const secondaryActions = element('div', 'adm-form-actions');
      secondaryActions.append(history, saveDraft, publishDraft);
      secondary.append(secondaryActions);
      card.append(head, main, advanced, error);
      cards.append(card);
      apply(item, row);
      items.push(item);
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      save(items.filter(hasChanges).map(item => ({ item, patch: readPatch(item, 'published') })), 'published');
    });

    if (!items.length) {
      root.replaceChildren(element('p', 'adm-empty adm-card', 'אין טקסטים לעריכה בעמוד הזה.'));
      return;
    }
    root.replaceChildren(form);
    refresh();
  }

  window.GMStudioPageEditor = { mount };
})();
