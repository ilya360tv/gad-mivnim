(function () {
  'use strict';

  var imageData = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

  function render(preview, project, showPlaceholder) {
    project = project || {};
    var name = typeof project.name === 'string' ? project.name.trim() : '';
    var description = typeof project.description === 'string' ? project.description.trim() : '';
    var image = typeof project.image === 'string' && imageData.test(project.image) ? project.image : '';
    preview.hidden = !(showPlaceholder || name || description || image);

    if (!preview.querySelector('[data-project-card]')) {
      preview.innerHTML =
        '<article class="ve-project-card" data-project-card><img data-project-photo alt="" hidden>' +
        '<div class="ve-project-copy"><h3 data-project-title></h3><p data-project-copy hidden></p></div></article>';
    }

    preview.querySelector('[data-project-title]').textContent = name || 'שם הפרויקט';
    var copy = preview.querySelector('[data-project-copy]');
    copy.textContent = description;
    copy.hidden = !description;
    var photo = preview.querySelector('[data-project-photo]');
    photo.hidden = !image;
    if (!image) { photo.removeAttribute('src'); }
    else if (photo.getAttribute('src') !== image) { photo.src = image; }
  }

  function mount(options) {
    var form = options.form;
    var preview = options.preview;
    var readPhoto = options.readPhoto;
    var onChange = options.onChange || function () {};
    var pending = false;
    var selection = 0;
    var image = '';

    form.innerHTML =
      '<label class="ve-project-field"><span>שם הפרויקט</span><input required maxlength="200" data-project-name></label>' +
      '<label class="ve-project-field"><span>תיאור קצר</span><textarea rows="3" maxlength="600" data-project-description></textarea></label>' +
      '<label class="ve-project-field"><span>תמונת הפרויקט</span><input type="file" accept="image/jpeg,image/png,image/webp" data-project-file></label>' +
      '<button type="button" class="ve-project-remove" data-project-remove hidden>הסרת תמונה</button>' +
      '<p class="ve-project-error" data-project-error role="status" hidden></p>';

    var name = form.querySelector('[data-project-name]');
    var description = form.querySelector('[data-project-description]');
    var upload = form.querySelector('[data-project-file]');
    var remove = form.querySelector('[data-project-remove]');
    var error = form.querySelector('[data-project-error]');

    function getValue() {
      return { name: name.value.trim(), description: description.value.trim(), image: image };
    }

    function isValid() {
      return !!name.value.trim() && !pending;
    }

    function paint() {
      var project = getValue();
      render(preview, project, true);
      remove.hidden = !project.image;
    }

    function changed() {
      paint();
      onChange(getValue(), isValid());
    }

    function report(message) {
      error.textContent = message;
      error.hidden = !message;
    }

    function setValue(project) {
      project = project || {};
      selection++;
      pending = false;
      name.value = typeof project.name === 'string' ? project.name.slice(0, 200) : '';
      description.value = typeof project.description === 'string' ? project.description.slice(0, 600) : '';
      image = typeof project.image === 'string' && imageData.test(project.image) ? project.image : '';
      report('');
      paint();
    }

    name.addEventListener('input', changed);
    description.addEventListener('input', changed);
    upload.addEventListener('change', function () {
      var file = upload.files[0];
      upload.value = '';
      if (!file) { return; }

      var thisSelection = ++selection;
      pending = true;
      report('מכין את התמונה…');
      changed();
      Promise.resolve().then(function () { return readPhoto(file); }).then(function (data) {
        if (thisSelection !== selection) { return; }
        pending = false;
        if (typeof data === 'string' && imageData.test(data)) {
          image = data;
          report('');
        } else {
          report('לא הצלחנו להכין את התמונה. בחרו קובץ אחר.');
        }
        changed();
      }, function (failure) {
        if (thisSelection !== selection) { return; }
        pending = false;
        report(failure && failure.message ? failure.message : 'לא הצלחנו להכין את התמונה. בחרו קובץ אחר.');
        changed();
      });
    });
    remove.addEventListener('click', function () {
      selection++;
      pending = false;
      image = '';
      report('');
      changed();
      upload.focus();
    });

    setValue(options.project);
    return { getValue: getValue, isValid: isValid, setValue: setValue, focus: function () { name.focus(); } };
  }

  window.VisualEditProjects = { mount: mount, render: render };
})();
