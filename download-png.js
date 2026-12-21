// Download images as a normal PNG (or JPG for photos) with a matching
// file extension, whatever format the stored file is really in
// (WebP/AVIF/GIF, a JPEG saved with a .png name, no extension, ...).
// Only the download is converted; the images on the site are untouched.
(function () {
  'use strict';

  function baseName(name) {
    var n = (name || 'image').trim();
    n = n.replace(/\.(png|jpe?g|webp|avif|heic|heif|gif|bmp|tiff?|svg)$/i, '');
    n = n.replace(/[\\\/:*?"<>|]/g, '-').trim();
    return n || 'image';
  }

  function isImageLink(a) {
    if (a.dataset && a.dataset.pngConverted) return false;
    var href = a.getAttribute('href') || '';
    var dl = (a.getAttribute('download') || '').toLowerCase();
    if (/\.(pdf|docx?|xlsx?|pptx?|zip)$/.test(dl)) return false;
    if (href.indexOf('data:image/') === 0) return true;
    if (href.indexOf('/api/file/') !== -1) return true;
    return /\.(png|jpe?g|webp|avif|heic|heif|gif|bmp)$/i.test(href.split('?')[0]);
  }

  function trigger(url, name) {
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.dataset.pngConverted = '1';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  async function convert(a) {
    var wanted = a.getAttribute('download') || '';
    var res = await fetch(a.href, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('download fetch failed: ' + res.status);
    var blob = await res.blob();
    var type = (blob.type || '').toLowerCase();
    // Not an image (PDF / Word): download it exactly as before.
    if (type === 'application/pdf' || type === 'application/msword' ||
        type.indexOf('officedocument') !== -1) {
      trigger(URL.createObjectURL(blob), wanted || 'file');
      return;
    }
    var bmp;
    if (window.createImageBitmap) {
      try { bmp = await createImageBitmap(blob); } catch (e) { bmp = null; }
    }
    if (!bmp) bmp = await loadImage(URL.createObjectURL(blob));
    var w = bmp.naturalWidth || bmp.width;
    var h = bmp.naturalHeight || bmp.height;
    if (!w || !h) throw new Error('image has no size');
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    // Photos stay JPG (small file); everything else becomes PNG.
    var asJpg = /\.jpe?g$/i.test(wanted) || type === 'image/jpeg';
    if (asJpg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(bmp, 0, 0);
    var out = await new Promise(function (resolve) {
      canvas.toBlob(resolve, asJpg ? 'image/jpeg' : 'image/png', 0.92);
    });
    if (!out) throw new Error('image conversion failed');
    trigger(URL.createObjectURL(out), baseName(wanted) + (asJpg ? '.jpg' : '.png'));
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (!a || !isImageLink(a)) return;
    e.preventDefault();
    convert(a).catch(function () {
      // Conversion failed: fall back to the original download.
      var t = document.createElement('a');
      t.href = a.href;
      var dl = a.getAttribute('download');
      if (dl) t.download = dl;
      t.dataset.pngConverted = '1';
      document.body.appendChild(t);
      t.click();
      t.remove();
    });
  }, true);
})();
