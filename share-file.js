// כפתור שיתוף לכל קובץ בתצוגת הקובץ (ליד הורדה ו-PDF).
// בטלפון: תפריט השיתוף של המכשיר עם הקובץ עצמו (וואטסאפ, מייל וכו').
// במחשב בלי Web Share: תפריט קטן עם וואטסאפ, מייל והעתקת קישור.
(function () {
  'use strict';
  var BTN_ID = 'share-file-btn';
  var MENU_ID = 'share-file-menu';
  var current = null;
  var prepared = { href: null, file: null, promise: null };

  function findTarget() {
    var dl = document.querySelector('a[download]');
    if (dl) return { anchor: dl, isFile: true };
    var links = document.querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i++) {
      if ((links[i].textContent || '').indexOf('פתיחת הקישור') !== -1) {
        return { anchor: links[i], isFile: false };
      }
    }
    return null;
  }

  function targetInfo(t) {
    var href = t.anchor.href || '';
    var fileName = t.isFile
      ? (t.anchor.getAttribute('download') || '').replace(/\.[a-z0-9]{2,5}$/i, '').trim()
      : '';
    var title = '';
    var node = t.anchor;
    for (var i = 0; i < 6 && node; i++) {
      node = node.parentElement;
      if (!node) break;
      var head = node.querySelector('h3');
      if (head && (head.textContent || '').trim()) {
        title = head.textContent.trim();
        break;
      }
    }
    if (!title) title = fileName;
    if (!title) title = 'דלת הקריאה';
    var url = /^https?:\/\//.test(href) ? href : location.origin + '/';
    return { anchor: t.anchor, isFile: t.isFile, href: href, url: url, title: title, fileName: fileName };
  }

  function countShare(info) {    try {      if (window.countSiteEvent) window.countSiteEvent('share', { id: '', title: info.title });    } catch (e) { /* counting must never block sharing */ }  }  function baseName(title) {
    var n = title.replace(/\.[a-z0-9]{2,5}$/i, '').trim();
    return n || 'דלת-הקריאה';
  }

  function blobToPng(blob) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var objUrl = URL.createObjectURL(blob);
      img.onload = function () {
        try {
          var canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          canvas.getContext('2d').drawImage(img, 0, 0);
          canvas.toBlob(function (b) {
            URL.revokeObjectURL(objUrl);
            if (b) resolve(b); else reject(new Error('convert'));
          }, 'image/png');
        } catch (e) { URL.revokeObjectURL(objUrl); reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(objUrl); reject(new Error('image')); };
      img.src = objUrl;
    });
  }

  // בונה את הקובץ לשיתוף באותו פורמט כמו ההורדה: PNG/JPG לתמונה, PDF כמו שהוא.
  function buildFile(info) {
    return fetch(info.href).then(function (res) {
      if (!res.ok) throw new Error('fetch');
      return res.blob();
    }).then(function (blob) {
      var type = blob.type || '';
      var name = baseName(info.fileName || info.title);
      if (type === 'application/pdf') return new File([blob], name + '.pdf', { type: type });
      if (type === 'image/png') return new File([blob], name + '.png', { type: type });
      if (type === 'image/jpeg') return new File([blob], name + '.jpg', { type: type });
      if (type.indexOf('image/') === 0) {
        return blobToPng(blob).then(function (png) {
          return new File([png], name + '.png', { type: 'image/png' });
        });
      }
      var ext = type.split('/')[1] || 'bin';
      return new File([blob], name + '.' + ext, { type: type || 'application/octet-stream' });
    });
  }

  // מכין את הקובץ מראש עם פתיחת התצוגה, כדי שהשיתוף ייפתח מיד בלחיצה.
  function prepare(info) {
    if (!info.isFile || !navigator.share) return;
    if (prepared.href === info.href) return;
    prepared = { href: info.href, file: null, promise: null };
    prepared.promise = buildFile(info).then(function (f) {
      if (prepared.href === info.href) prepared.file = f;
      return f;
    }).catch(function () { return null; });
  }

  function closeMenu() {
    var m = document.getElementById(MENU_ID);
    if (m) m.remove();
  }

  function copyLink(url, item) {
    function done(ok) {
      item.textContent = ok ? '✓ הקישור הועתק' : 'ההעתקה נכשלה';
      if (ok) setTimeout(closeMenu, 1200);
    }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        ta.remove();
        done(ok);
      } catch (e) { done(false); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { done(true); }, fallback);
    } else {
      fallback();
    }
  }

  function showMenu(btn, info) {
    if (document.getElementById(MENU_ID)) { closeMenu(); return; }
    var text = info.title + '\n' + info.url;
    var menu = document.createElement('div');
    menu.id = MENU_ID;
    menu.setAttribute('dir', 'rtl');
    menu.style.cssText = 'position:fixed;z-index:100000;background:#fff;border:1px solid #e3d5bd;border-radius:14px;box-shadow:0 10px 32px rgba(60,40,10,.25);padding:6px;min-width:210px;font-family:inherit;';
    var wa = document.createElement('a');
    wa.href = 'https://wa.me/?text=' + encodeURIComponent(text);
    wa.target = '_blank';
    wa.rel = 'noopener';
    wa.textContent = '💬 שיתוף בוואטסאפ';
    var mail = document.createElement('a');
    mail.href = 'mailto:?subject=' + encodeURIComponent(info.title) + '&body=' + encodeURIComponent(text);
    mail.textContent = '✉️ שיתוף במייל';
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = '🔗 העתקת קישור';
    copy.addEventListener('click', function () { countShare(info); copyLink(info.url, copy); });
    [wa, mail, copy].forEach(function (el) {
      el.style.cssText = 'display:block;width:100%;box-sizing:border-box;text-align:right;background:none;border:none;padding:10px 14px;border-radius:10px;color:#4a3520;font-size:15px;font-weight:600;text-decoration:none;cursor:pointer;font-family:inherit;';
      el.addEventListener('mouseenter', function () { el.style.background = '#faf3e3'; });
      el.addEventListener('mouseleave', function () { el.style.background = 'none'; });
      menu.appendChild(el);
    });
    wa.addEventListener('click', function () { countShare(info); setTimeout(closeMenu, 300); });
    mail.addEventListener('click', function () { countShare(info); setTimeout(closeMenu, 300); });
    document.body.appendChild(menu);
    var r = btn.getBoundingClientRect();
    var w = menu.offsetWidth;
    var left = Math.min(Math.max(8, r.right - w), window.innerWidth - w - 8);
    menu.style.left = left + 'px';
    menu.style.top = (r.bottom + 8) + 'px';
  }

  document.addEventListener('click', function (e) {
    var m = document.getElementById(MENU_ID);
    if (m && !m.contains(e.target) && e.target.id !== BTN_ID) closeMenu();
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });

  function onShareClick(btn) {
    var info = current;
    if (!info) return;
    if (!navigator.share) { showMenu(btn, info); return; } countShare(info);
    var shareText = info.title + ' — מדלת הקריאה';
    function shareUrl() {
      return navigator.share({ title: info.title, text: shareText, url: info.url });
    }
    function fail(e) {
      if (e && e.name === 'AbortError') return;
      showMenu(btn, info);
    }
    if (!info.isFile) { shareUrl().catch(fail); return; }
    var filePromise;
    if (prepared.file && prepared.href === info.href) {
      filePromise = Promise.resolve(prepared.file);
    } else if (prepared.href === info.href && prepared.promise) {
      filePromise = prepared.promise;
    } else {
      filePromise = buildFile(info).catch(function () { return null; });
    }
    filePromise.then(function (file) {
      if (file && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        return navigator.share({ files: [file], title: info.title, text: shareText });
      }
      return shareUrl();
    }).catch(function (e) {
      if (e && e.name === 'AbortError') return;
      shareUrl().catch(fail);
    });
  }

  function sync() {
    var t = findTarget();
    var btn = document.getElementById(BTN_ID);
    if (!t) {
      current = null;
      if (btn) btn.remove();
      closeMenu();
      return;
    }
    var info = targetInfo(t);
    if (!current || current.href !== info.href || current.title !== info.title) closeMenu();
    current = info;
    prepare(info);
    if (!btn) {
      btn = document.createElement('button');
      btn.id = BTN_ID;
      btn.type = 'button';
      btn.textContent = '🔗 שיתוף';
      btn.style.cssText = 'padding:8px 14px;border-radius:999px;border:1px solid #c9a86a;background:#fff;color:#5b4326;font-weight:700;cursor:pointer;font-size:14px;font-family:inherit;white-space:nowrap;margin-inline-start:6px;';
      btn.addEventListener('click', function () { onShareClick(btn); });
    }
    // כפתור ה-PDF של download-png.js מסומן ב-data-pdf-button (אין לו id),
    // וחייב להישאר צמוד לקישור ההורדה, לכן השיתוף נכנס אחריו.
    var pdfBtn = document.querySelector('[data-pdf-button]');
    if (pdfBtn && pdfBtn.parentNode) {
      if (btn.previousSibling !== pdfBtn) pdfBtn.parentNode.insertBefore(btn, pdfBtn.nextSibling);
    } else if (info.anchor.parentNode) {
      if (btn.previousSibling !== info.anchor) info.anchor.parentNode.insertBefore(btn, info.anchor.nextSibling);
    }
  }

  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true });
  sync();
})();
