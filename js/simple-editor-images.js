(function () {
  'use strict';

  var maxOriginalBytes = 25 * 1024 * 1024;
  var maxSide = 1200;
  var maxDataLength = 400000;
  var acceptedImageType = /^image\/(?:jpe?g|pjpeg|png|webp|avif|gif|hei[cf](?:-sequence)?)$/i;
  var acceptedExtension = /\.(?:jpe?g|png|webp|avif|gif|heic|heif)$/i;
  var outputType = /^data:image\/(?:jpeg|webp);base64,/;

  function isImage(data) {
    if (typeof data !== 'string' || data.length > maxDataLength || !outputType.test(data)) { return false; }
    var base64 = data.slice(data.indexOf(',') + 1);
    return base64.length % 4 === 0 && /^[a-z0-9+/]+={0,2}$/i.test(base64);
  }

  function openWithImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var image = new Image();
      function release() { URL.revokeObjectURL(url); }
      image.onload = function () { resolve({ image: image, release: release }); };
      image.onerror = function () { release(); reject(new Error('image_decode')); };
      image.src = url;
    });
  }

  function openPhoto(file) {
    if (typeof window.createImageBitmap !== 'function') { return openWithImage(file); }
    return Promise.resolve().then(function () {
      return window.createImageBitmap(file, { imageOrientation: 'from-image' });
    }).then(function (bitmap) {
      return { image: bitmap, release: function () { bitmap.close(); } };
    }, function () {
      return openWithImage(file);
    });
  }

  function compress(image) {
    var width = image.naturalWidth || image.width;
    var height = image.naturalHeight || image.height;
    if (!(width > 0 && height > 0)) { return ''; }

    var canvas = document.createElement('canvas');
    var context = canvas.getContext('2d');
    if (!context) { return ''; }
    var scale = Math.min(1, maxSide / Math.max(width, height));

    for (var attempt = 0; attempt < 5; attempt++) {
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      var encoded = canvas.toDataURL('image/webp', 0.82);
      if (!encoded.startsWith('data:image/webp;')) {
        context.globalCompositeOperation = 'destination-over';
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        encoded = canvas.toDataURL('image/jpeg', 0.82);
      }
      if (isImage(encoded)) { return encoded; }
      scale *= 0.75;
    }
    return '';
  }

  function prepare(file) {
    if (!file || !file.size) { return Promise.reject(new Error('יש לבחור קובץ תמונה.')); }
    var type = String(file.type || '');
    var name = String(file.name || '');
    var unknownType = !type || type.toLowerCase() === 'application/octet-stream';
    if (!acceptedImageType.test(type) && !(unknownType && acceptedExtension.test(name))) {
      return Promise.reject(new Error('הקובץ הזה אינו תמונה נתמכת. כדאי לנסות JPG, PNG או WebP.'));
    }
    if (file.size > maxOriginalBytes) { return Promise.reject(new Error('בחרו תמונה בגודל עד 25 MB.')); }

    return openPhoto(file).then(function (asset) {
      var data;
      try { data = compress(asset.image); } catch (error) { data = ''; }
      finally { asset.release(); }
      if (!data) { throw new Error('לא הצלחנו להכין את התמונה. כדאי לנסות קובץ קטן יותר.'); }
      return data;
    }, function () {
      if (/hei[cf]/i.test(type) || /\.hei[cf]$/i.test(name)) {
        throw new Error('הדפדפן לא הצליח לפתוח את תמונת ה־HEIC. שמרו אותה כ־JPG או PNG ונסו שוב.');
      }
      throw new Error('לא הצלחנו לפתוח את התמונה. בחרו קובץ אחר.');
    });
  }

  window.GADSimpleImages = { prepare: prepare, isImage: isImage };
})();
