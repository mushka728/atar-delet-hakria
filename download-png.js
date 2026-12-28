// Download images as a normal PNG (or JPG for photos) with a matching
// file extension, whatever format the stored file is really in
// (WebP/AVIF/GIF, a JPEG saved with a .png name, no extension, ...).
// Also adds a "save as PDF" button next to the download button: the PDF
// is a single A4 page, landscape for a wide image and portrait for a
// tall one, with the image fitted inside small margins, undistorted.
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

  // Fetch and decode the image behind a download link.
  async function decode(a) {
    var wanted = a.getAttribute('download') || '';
    var res = await fetch(a.href, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('download fetch failed: ' + res.status);
    var blob = await res.blob();
    var type = (blob.type || '').toLowerCase();
    if (type === 'application/pdf' || type === 'application/msword' ||
        type.indexOf('officedocument') !== -1) {
      return { wanted: wanted, blob: blob, type: type, notImage: true };
    }
    var bmp = null;
    if (window.createImageBitmap) {
      try { bmp = await createImageBitmap(blob); } catch (e) { bmp = null; }
    }
    if (!bmp) bmp = await loadImage(URL.createObjectURL(blob));
    var w = bmp.naturalWidth || bmp.width;
    var h = bmp.naturalHeight || bmp.height;
    if (!w || !h) throw new Error('image has no size');
    return { wanted: wanted, blob: blob, type: type, bmp: bmp, w: w, h: h };
  }

  function drawToCanvas(img, whiteBackground) {
    var canvas = document.createElement('canvas');
    canvas.width = img.w;
    canvas.height = img.h;
    var ctx = canvas.getContext('2d');
    if (whiteBackground) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, img.w, img.h);
    }
    ctx.drawImage(img.bmp, 0, 0);
    return canvas;
  }

  async function convert(a) {
    var img = await decode(a);
    // Not an image (PDF / Word): download it exactly as before.
    if (img.notImage) {
      trigger(URL.createObjectURL(img.blob), img.wanted || 'file');
      return;
    }
    // Photos stay JPG (small file); everything else becomes PNG.
    var asJpg = /\.jpe?g$/i.test(img.wanted) || img.type === 'image/jpeg';
    var canvas = drawToCanvas(img, asJpg);
    var out = await new Promise(function (resolve) {
      canvas.toBlob(resolve, asJpg ? 'image/jpeg' : 'image/png', 0.92);
    });
    if (!out) throw new Error('image conversion failed');
    trigger(URL.createObjectURL(out), baseName(img.wanted) + (asJpg ? '.jpg' : '.png'));
  }

  // Build a one-page A4 PDF holding the JPEG, fitted with small margins.
  // Page orientation follows the image: wide image -> landscape page.
  function buildPdf(jpeg, w, h) {
    var landscape = w >= h;
    var pageW = landscape ? 841.89 : 595.28;
    var pageH = landscape ? 595.28 : 841.89;
    var margin = 28; // points, about 10mm
    var scale = Math.min((pageW - 2 * margin) / w, (pageH - 2 * margin) / h);
    var dw = w * scale;
    var dh = h * scale;
    var x = (pageW - dw) / 2;
    var y = (pageH - dh) / 2;
    var content = 'q ' + dw.toFixed(2) + ' 0 0 ' + dh.toFixed(2) + ' ' +
      x.toFixed(2) + ' ' + y.toFixed(2) + ' cm /Im1 Do Q';
    var chunks = [];
    var offsets = [];
    var length = 0;
    var encoder = new TextEncoder();
    function push(data) {
      var bytes = typeof data === 'string' ? encoder.encode(data) : data;
      chunks.push(bytes);
      length += bytes.length;
    }
    function obj(n, body) {
      offsets[n] = length;
      push(n + ' 0 obj\n' + body + '\nendobj\n');
    }
    push('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
      pageW.toFixed(2) + ' ' + pageH.toFixed(2) +
      '] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>');
    offsets[4] = length;
    push('4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + w +
      ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8' +
      ' /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n');
    push(jpeg);
    push('\nendstream\nendobj\n');
    obj(5, '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
    var xrefAt = length;
    push('xref\n0 6\n0000000000 65535 f \n');
    for (var i = 1; i <= 5; i++) {
      push(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    }
    push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefAt + '\n%%EOF');
    return new Blob(chunks, { type: 'application/pdf' });
  }

  async function savePdf(a) {
    var img = await decode(a);
    if (img.notImage) throw new Error('not an image');
    var canvas = drawToCanvas(img, true);
    var jpegBlob = await new Promise(function (resolve) {
      canvas.toBlob(resolve, 'image/jpeg', 0.92);
    });
    if (!jpegBlob) throw new Error('image conversion failed');
    var jpeg = new Uint8Array(await jpegBlob.arrayBuffer());
    var pdf = buildPdf(jpeg, img.w, img.h);
    trigger(URL.createObjectURL(pdf), baseName(img.wanted) + '.pdf');
  }

  // Add a "save as PDF" button next to every image download button.
  // The button reads the link's current href/name when clicked, so it
  // follows the image shown in the lightbox as the user browses.
  function syncPdfButtons() {
    var links = document.querySelectorAll('a[download]');
    links.forEach(function (a) {
      if (a.parentNode && a.parentNode.style) { a.parentNode.style.flexWrap = 'wrap'; a.parentNode.style.rowGap = '8px'; a.parentNode.style.maxWidth = '100%'; } var btn = a.nextElementSibling;
      var hasBtn = btn && btn.dataset && btn.dataset.pdfButton;
      if (!isImageLink(a)) {
        if (hasBtn) btn.style.display = 'none';
        return;
      }
      if (hasBtn) {
        btn.style.display = '';
        return;
      }
      btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.pdfButton = '1';
      btn.textContent = '📄 שמירה כ־PDF';
      btn.style.cssText = 'font:inherit;font-weight:700;cursor:pointer;' +
        'background:#fff7ed;color:#c2410c;border:2px solid #fb923c;' +
        'border-radius:999px;padding:6px 10px;margin-inline-start:6px;font-size:0.85em;' +
        'white-space:nowrap;';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (btn.disabled) return;
        btn.disabled = true;
        var label = btn.textContent;
        btn.textContent = 'מכינה PDF…';
        savePdf(a).then(function () { try { if (window.countSiteEvent) window.countSiteEvent('pdf', { id: '', title: baseName(a.getAttribute('download') || '') }); } catch (e) { /* counting must never block the PDF */ } }).catch(function () {
          alert('לא הצלחנו ליצור PDF מהתמונה הזו. אפשר להוריד אותה כרגיל.');
        }).then(function () {
          btn.disabled = false;
          btn.textContent = label;
        });
      });
      if (a.parentNode && a.parentNode.style) { a.parentNode.style.flexWrap = 'wrap'; a.parentNode.style.rowGap = '8px'; } a.parentNode.insertBefore(btn, a.nextSibling);
    });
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

  syncPdfButtons();
  setInterval(syncPdfButtons, 600);
})();
