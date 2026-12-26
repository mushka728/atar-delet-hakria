/*
 * active-pupil.js — תלמיד פעיל (מנהלת בלבד).
 * צ'יפ קטן בשורה העליונה בעמוד הראשי: בחירת תיקייה קיימת או שם פרטי פעם אחת.
 * השם נשמר במכשיר, מתמלא לבד בכל כלי עם שדה שם, והדוחות נשמרים לתיקייה
 * במנגנון הקיים (personal-bridge) לפי שם מדויק עם תאריך ושעה.
 * בלי מסך הגדרות, שם פרטי בלבד. לא נוגע בקטגוריות או בשמות מדורים.
 * הזרקה: עמוד הבית + עמודי המשחקים/כלים (/api/game/*).
 */
(function () {
  'use strict';
  if (window.__deletActivePupil) return;
  window.__deletActivePupil = 1;

  var KEY = 'deletActivePupil';
  var folders = null; /* null = עוד לא נבדק אם מנהלת */
  var isAdminVerified = false;

  function getActive() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      return v && v.name ? v : null;
    } catch (e) { return null; }
  }
  function setActiveLocal(v) {
    try {
      if (v) localStorage.setItem(KEY, JSON.stringify(v));
      else localStorage.removeItem(KEY);
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('delet-active-pupil', { detail: v }));
  }
  window.DeletActivePupil = { get: getActive };

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- מילוי שם אוטומטי בכלים ---------- */
  var lastFilled = '';
  function nameInputs() {
    return Array.prototype.slice.call(
      document.querySelectorAll('input[type="text"],input:not([type])')
    ).filter(function (el) {
      var hint = [el.id, el.name, el.placeholder, el.getAttribute('aria-label') || ''].join(' ');
      if (/חיפוש|search|סיסמה|password|מייל|email|טלפון|phone/i.test(hint)) return false;
      if (/childName|studentName|pupilName/i.test(el.id || '')) return true;
      var lab = '';
      if (el.id) {
        var l = document.querySelector('label[for="' + el.id + '"]');
        if (l) lab = l.textContent || '';
      }
      return /שם פרטי|שם התלמיד|שם הילד/.test(hint + ' ' + lab);
    });
  }
  function prefillName() {
    if (!isAdminVerified) return;
    var active = getActive();
    nameInputs().forEach(function (el) {
      if (!active) {
        if (el.value && el.value === lastFilled) {
          el.value = '';
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return;
      }
      if (!el.value || el.value === lastFilled) {
        if (el.value !== active.name) {
          el.value = active.name;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    });
    lastFilled = active ? active.name : '';
  }

  /* ---------- צ'יפ בשורה העליונה (עמוד ראשי, מנהלת) ---------- */
  var css = document.createElement('style');
  css.id = 'ap-style';
  css.textContent = [
    '.ap-wrap{position:relative;display:inline-flex}',
    '.ap-chip{display:inline-flex;align-items:center;gap:6px;padding:9px 16px;border-radius:999px;' +
      'background:#eaf7ee;border:2px solid #a9d8b8;color:#1e6b3a;font:inherit;font-size:14px;' +
      'font-weight:800;cursor:pointer;white-space:nowrap}',
    '.ap-chip.ap-empty{background:#fff;border-color:#e2d9f3;color:#4a2d82}',
    '.ap-menu{position:absolute;top:calc(100% + 8px);inset-inline-end:0;z-index:2147483001;width:min(300px,88vw);' +
      'background:#fff;border:2px solid #e5ddf5;border-radius:18px;box-shadow:0 16px 40px rgba(60,30,90,.22);' +
      'padding:12px;display:flex;flex-direction:column;gap:8px;direction:rtl;text-align:right}',
    '.ap-menu[hidden]{display:none!important}',
    '.ap-menu h4{margin:0;font-size:15px;color:#26263a}',
    '.ap-menu .ap-note{margin:0;font-size:12.5px;color:#6b5b8a;font-weight:700;line-height:1.45}',
    '.ap-folder{display:flex;align-items:center;gap:8px;width:100%;padding:10px 14px;border-radius:12px;' +
      'background:#f6f0ff;border:1.5px solid #d9cdf2;font:inherit;font-size:15px;font-weight:800;' +
      'color:#26263a;cursor:pointer;text-align:right;box-sizing:border-box}',
    '.ap-folder.ap-current{background:#eaf7ee;border-color:#a9d8b8}',
    '.ap-row{display:flex;gap:8px}',
    '.ap-input{font:inherit;font-size:16px;padding:10px 12px;border:2px solid #d9cdf2;border-radius:12px;' +
      'flex:1;min-width:0;box-sizing:border-box}',
    '.ap-set{padding:10px 16px;border-radius:12px;background:#5b3a9e;color:#fff;border:none;' +
      'font:inherit;font-size:15px;font-weight:800;cursor:pointer;white-space:nowrap}',
    '.ap-exit{padding:9px 14px;border-radius:12px;background:#fff;color:#8a7a7a;' +
      'border:1.5px solid #e8e0e0;font:inherit;font-size:14px;font-weight:800;cursor:pointer}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);

  var wrap = null, chip = null, menu = null;
  function closeMenu() {
    if (menu) menu.hidden = true;
    if (chip) chip.setAttribute('aria-expanded', 'false');
  }
  function renderChip() {
    if (!chip) return;
    var active = getActive();
    var name = active ? active.name : ''; var t = name ? '👤 ' + name + ' ✓' : '👤 תלמיד פעיל'; if (chip.textContent !== t) chip.textContent = t; if (chip.getAttribute('data-ap-name') !== name) chip.setAttribute('data-ap-name', name);
    chip.classList.toggle('ap-empty', !active);
    var ti = active
      ? 'תלמיד פעיל: ' + active.name + ' — לחצי להחלפה או יציאה'
      : 'בחירת תלמיד פעיל'; if (chip.title !== ti) chip.title = ti;
  }
  function renderMenu() {
    if (!menu) return;
    var active = getActive();
    var html = '<h4>תלמיד פעיל</h4>' +
      '<p class="ap-note">בוחרים פעם אחת. השם יתמלא לבד בכל כלי, והדוחות יישמרו בתיקייה עם תאריך ושעה.</p>';
    (folders || []).forEach(function (f) {
      var current = active && active.name === f.name;
      html += '<button type="button" class="ap-folder' + (current ? ' ap-current' : '') +
        '" data-ap-folder="' + esc(f.id) + '">📁 ' + esc(f.name) + (current ? ' ✓' : '') + '</button>';
    });
    html += '<div class="ap-row">' +
      '<input class="ap-input" id="ap-new-name" type="text" placeholder="שם פרטי בלבד" autocomplete="off">' +
      '<button type="button" class="ap-set" id="ap-set-name">קביעה</button></div>';
    if (active) html += '<button type="button" class="ap-exit" id="ap-exit">יציאה מתלמיד פעיל</button>';
    menu.innerHTML = html;

    Array.prototype.forEach.call(menu.querySelectorAll('[data-ap-folder]'), function (b) {
      b.addEventListener('click', function () {
        var f = (folders || []).filter(function (x) { return x.id === b.getAttribute('data-ap-folder'); })[0];
        if (!f) return;
        setActiveLocal({ name: f.name, folderId: f.id });
        renderChip(); closeMenu(); prefillName();
      });
    });
    var setBtn = menu.querySelector('#ap-set-name');
    var input = menu.querySelector('#ap-new-name');
    function setByName() {
      var name = (input.value || '').trim().split(/\s+/)[0];
      if (!name) { input.focus(); return; }
      var existing = (folders || []).filter(function (f) { return (f.name || '').trim() === name; })[0];
      if (existing) {
        setActiveLocal({ name: existing.name, folderId: existing.id });
        renderChip(); closeMenu(); prefillName();
        return;
      }
      /* קביעה מפורשת של שם חדש = פתיחת תיקייה בשם הזה, כדי שדוחות יישמרו אליה */
      setBtn.disabled = true;
      setBtn.textContent = 'שומרת…';
      fetch('/api/personal', { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error('no'); return r.json(); })
        .then(function (data) {
          data.folders = data.folders || [];
          var found = data.folders.filter(function (f) { return (f.name || '').trim() === name; })[0];
          if (!found) {
            found = { id: uid(), name: name, lessons: [] };
            data.folders.push(found);
          }
          return fetch('/api/personal', {
            method: 'POST', credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
          }).then(function (r) {
            if (!r.ok) throw new Error('save');
            folders = data.folders;
            setActiveLocal({ name: found.name, folderId: found.id });
            renderChip(); closeMenu(); prefillName();
          });
        })
        .catch(function () {
          setBtn.disabled = false;
          setBtn.textContent = 'קביעה';
          alert('לא הצלחתי לפתוח תיקייה בשם הזה. נסי שוב בעוד רגע.');
        });
    }
    setBtn.addEventListener('click', setByName);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') setByName(); });
    var exit = menu.querySelector('#ap-exit');
    if (exit) exit.addEventListener('click', function () {
      setActiveLocal(null);
      renderChip(); closeMenu(); prefillName();
    });
  }
  function ensureChip() {
    if (!isAdminVerified) return;
    var bar = document.getElementById('admin-header-controls');
    if (!bar) return; /* עמוד כלי — אין צ'יפ, רק מילוי שם */
    if (wrap && wrap.parentNode === bar) { var curA = getActive(); var curName = curA ? curA.name : ''; if (!chip || chip.getAttribute('data-ap-name') !== curName) renderChip(); return; }
    wrap = document.createElement('span');
    wrap.className = 'ap-wrap';
    chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'ap-chip ap-empty';
    chip.setAttribute('aria-haspopup', 'true');
    chip.setAttribute('aria-expanded', 'false');
    menu = document.createElement('div');
    menu.className = 'ap-menu';
    menu.hidden = true;
    menu.setAttribute('role', 'menu');
    wrap.appendChild(chip);
    wrap.appendChild(menu);
    var personal = document.getElementById('personal-btn');
    if (personal && personal.parentNode === bar) bar.insertBefore(wrap, personal.nextSibling);
    else bar.insertBefore(wrap, bar.firstChild);
    chip.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = menu.hidden;
      if (open) renderMenu();
      menu.hidden = !open;
      chip.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (wrap && !wrap.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
    renderChip();
  }

  /* ---------- אימות מנהלת + תיקיות ---------- */
  function start(){init();var lastTry=Date.now();setInterval(function(){var bar=document.getElementById('admin-header-controls');if(!bar)return;var wrap=document.querySelector('.ap-wrap');if(wrap&&wrap.parentNode===bar)return;if(isAdminVerified){ensureChip();return;}if(Date.now()-lastTry>4000){lastTry=Date.now();init();}},1500);} function init() {
    fetch('/api/personal', { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('not admin'); return r.json(); })
      .then(function (data) {
        isAdminVerified = true;
        folders = (data && data.folders) || [];
        ensureChip();
        prefillName();
      })
      .catch(function () {
        isAdminVerified = false;
        folders = [];
      });
    if (document.body && window.MutationObserver && !window.__apObserver) { window.__apObserver=true;
      var scheduled = false;
      new window.MutationObserver(function () {
        if (scheduled) return;
        scheduled = true;
        setTimeout(function () {
          scheduled = false;
          ensureChip();
          prefillName();
        }, 200);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
