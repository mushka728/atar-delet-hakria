/*
 * site-fixes.js — תיקוני ממשק לעמוד הראשי של "דלת הקריאה" (הזרקה עתידית, פרסום אחד).
 *
 * איך להזריק: אחרי שאר סקריפטי העזר הקיימים (visibility, personal, download-png,
 * reading-general, share-file, contact-admin, share-category, pyramid-stories),
 * כדי שאפשר יהיה לסדר מחדש את מה שהם כבר יצרו. הסקריפט גם עוקב אחרי שינויים
 * ב-DOM (MutationObserver) ומתקן מחדש מה שנוצר מאוחר או נוצר מחדש, ולכן סדר
 * ההזרקה לא קריטי — אבל אחרי כולם הוא הנקי ביותר.
 *
 * עקרונות בטיחות:
 * - לא נוגעים בלוגיקת הסתרות/גילוי, לא בשמירה אוטומטית, לא בשרת. רק DOM קיים.
 * - כפתורים קיימים מוזזים (appendChild/insertBefore), לא משוכפלים ולא נבנים
 *   מחדש, כדי שמטפלי הלחיצה שלהם (onclick / addEventListener) יישמרו.
 * - כל מודול עטוף ב-try/catch: כשל במודול אחד לא מפיל את השאר.
 * - אידמפוטנטי: הרצה חוזרת / MutationObserver לא יוצרים כפילויות (סימוני data-sf-*).
 */
(function () {
  'use strict';
  if (window.__deletSiteFixes) return;
  window.__deletSiteFixes = 1;

  /* ---------- עזרים ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function txt(el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function norm(s) {
    return String(s || '')
      .replace(/[\u0591-\u05C7]/g, '')        // הסרת ניקוד לצורך חיפוש
      .replace(/["'׳״`]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
  function make(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  }
  function safe(name, fn) {
    try { fn(); } catch (e) {
      if (window.console && console.warn) console.warn('[site-fixes] ' + name, e);
    }
  }
  function isAdmin() { return !!window.isAdminMode; }
  /* מסדר צמתים רק אם הסדר היחסי שלהם שונה — אחרת MutationObserver ירוץ בלולאה */
  function orderNodes(parent, nodes) {
    var present = nodes.filter(function (n) { return n && n.parentNode === parent; });
    if (present.length < 2) return;
    var current = Array.prototype.slice.call(parent.children)
      .filter(function (c) { return present.indexOf(c) !== -1; });
    var same = current.length === present.length &&
      current.every(function (c, i) { return c === present[i]; });
    if (same) return;
    present.forEach(function (n) { parent.appendChild(n); });
  }

  /* ---------- CSS ---------- */
  var css = document.createElement('style');
  css.id = 'sf-style';
  css.textContent = [
    /* 1. שורת מנהלת מקופלת + כפתורים לא דביקים */
    '.ca-bar{position:static!important;top:auto!important}', '@media (max-width:640px){#admin-header-controls{height:100px!important;min-height:100px!important;max-height:100px!important;box-sizing:border-box!important;padding:6px!important;flex-wrap:wrap!important;align-content:flex-start!important;row-gap:6px!important;column-gap:6px!important}#admin-header-controls::after{content:"";flex:0 0 100%;height:0;order:4}.sf-admin-status{order:1!important}.sf-admin-menu-wrap{order:2!important}.sf-admin-logout{order:3!important}#admin-header-controls>#personal-btn{order:5!important}#admin-header-controls>.ap-wrap{order:6!important}#admin-header-controls>*{flex:0 0 auto!important;height:38px!important;max-height:38px!important;box-sizing:border-box!important}.ca-bar{min-height:46px!important;height:46px!important;align-items:center!important}.ca-bar>*{height:38px!important;box-sizing:border-box!important}}',
    '#personal-btn.sf-personal-inline{position:static!important;bottom:auto!important;right:auto!important;' +
      'padding:9px 16px!important;font-size:14px!important;box-shadow:none!important}',
    '.sf-admin-menu-wrap{position:relative;display:inline-flex}',
    '.sf-admin-menu-btn{display:inline-flex;align-items:center;gap:6px;padding:9px 16px;border-radius:999px;' +
      'background:#fff;border:2px solid #e2d9f3;color:#4a2d82;font:inherit;font-size:14px;font-weight:800;cursor:pointer}',
    '.sf-admin-menu{position:absolute;top:calc(100% + 8px);inset-inline-end:0;z-index:2147483001;min-width:230px;' +
      'background:#fff;border:2px solid #e5ddf5;border-radius:18px;box-shadow:0 16px 40px rgba(60,30,90,.22);' +
      'padding:10px;display:flex;flex-direction:column;gap:8px}',
    '.sf-admin-menu[hidden]{display:none!important}',
    '.sf-admin-menu>button,.sf-admin-menu>.ca-inbox-btn{width:100%!important;justify-content:flex-start!important;' +
      'text-align:right;box-sizing:border-box}',
    '.sf-admin-menu>.ca-inbox-btn{padding:10px 14px!important;font-size:14px!important;font-weight:800!important;' +
      'border-radius:999px!important;background:#fbf7fb!important;color:#7b1e63!important;border:2px solid #ecd7ea!important}',
    /* 2. בחירת קובץ לשיעור */
    '.sf-file-search{font:inherit;font-size:16px;padding:11px 14px;border:2px solid #d9cdf2;border-radius:14px;' +
      'flex:1 1 220px;min-width:180px;box-sizing:border-box;background:#fff}',
    '#p-file-select{flex:2 1 260px}',
    /* 3. רשת קבצים: 2 בעמודה במובייל, שם מעל תמונה, עין קטנה */
    '@media (max-width:640px){' +
      '#category-uploaded-list,#global-search-results-list{grid-template-columns:1fr 1fr!important;gap:10px!important}' +
    '}',
    '.sf-card-name{padding:10px 12px 2px;font-weight:800;font-size:14px;line-height:1.35;color:#26263a;' +
      'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.sf-eye{display:inline-flex!important;align-items:center;justify-content:center;width:32px!important;' +
      'height:32px!important;min-width:32px;padding:0!important;margin:2px!important;border-radius:999px!important;' +
      'font-size:15px!important;line-height:1!important;flex:0 0 auto}',
    '.sf-eye-wrap{width:auto!important;flex:0 0 auto!important;margin:0!important}',
    '.sf-delete-btn{position:static!important;width:auto!important;height:auto!important;min-height:36px;' +
      'padding:6px 12px!important;border-radius:12px!important;background:#fff!important;color:#8a7a7a!important;' +
      'border:2px solid #e8e0e0!important;box-shadow:none!important;font:inherit;font-size:13px;font-weight:800;' +
      'display:inline-flex;align-items:center;gap:6px;cursor:pointer}',
    '.sf-delete-btn:hover{background:#fdf2f2!important;color:#b03a3a!important;border-color:#eec9c9!important}',
    /* גילוי/הסתרת קטגוריה נשארים שורה רחבה בתוך הקטגוריה */
    '.vis3-bar{display:flex!important;flex:1 1 100%!important;width:100%!important;max-width:100%!important;' +
      'box-sizing:border-box!important;flex-wrap:wrap!important;align-items:center!important}',
    '.vis3-bar>button{flex:1 1 160px!important;min-height:48px!important;font-size:16px!important;font-weight:800!important}',
    /* 4. כרטיסי תוצאה מיוחדים בחיפוש */
    '.sf-special-card{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px;' +
      'border-radius:16px;background:#f6f0ff;border:2px solid #d9cdf2;text-decoration:none;color:#26263a}',
    '.sf-special-card strong{display:block;font-size:15px}',
    '.sf-special-card small{display:block;color:#6b5b8a;font-weight:700;margin-top:2px}',
    '.sf-special-open{flex:0 0 auto;font-size:12px;font-weight:800;color:#5b3a9e;background:#fff;' +
      'padding:6px 10px;border-radius:10px;border:1px solid #d9cdf2}',
    /* 6. ראש עמוד קצר */
    '.logo-transparent-wrap{max-width:190px!important;margin-bottom:6px!important}',
    '@media (min-width:641px){.logo-transparent-wrap{max-width:240px!important}}',
    'main{padding-top:0!important}',
    'main>section{margin-top:22px!important}',
    'main>section:first-of-type{margin-top:4px!important;padding-top:2px!important}',
    /* 7. כותרת חלונית רזה, בלי ייצוא PDF */
    '#btn-export-category-pdf{display:none!important}',
    '#worksheets-modal>div>div:first-child,#viewer-modal>div>div:first-child{padding:8px 12px!important}',
    '#modal-category-badge{width:42px!important;height:42px!important;font-size:20px!important;border-radius:14px!important}',
    '#modal-category-title{font-size:19px!important;line-height:1.2!important}',
    '#modal-category-subtitle{font-size:12.5px!important;margin-top:0!important}',
    /* 8. אזור אישי קומפקטי */
    '#personal-panel{padding:12px!important}',
    '#personal-panel .p-head h2{font-size:23px!important;margin:2px 0!important}',
    '#personal-panel .p-card{padding:10px 12px!important;margin:8px 0!important;border-radius:16px!important}',
    '#personal-panel .p-btn{padding:9px 15px!important;font-size:15px!important}',
    '#personal-panel .p-btn.big{padding:13px 18px!important;font-size:18px!important}',
    '#personal-panel .p-input{padding:10px 12px!important;font-size:16px!important}',
    '.sf-folder-search{font:inherit;font-size:16px;padding:11px 14px;border:2px solid #d9cdf2;border-radius:14px;' +
      'width:100%;box-sizing:border-box;margin:8px 0 2px;background:#fff}',
    '.sf-folder-menu-wrap{position:relative;display:inline-flex;margin-inline-start:auto}',
    '.sf-folder-menu-btn{background:#fff;border:2px solid #e5ddf5;color:#776;border-radius:999px;width:38px;height:38px;' +
      'font:inherit;font-size:18px;font-weight:800;cursor:pointer;line-height:1}',
    '.sf-folder-menu{position:absolute;top:calc(100% + 6px);inset-inline-end:0;z-index:20;background:#fff;' +
      'border:2px solid #e5ddf5;border-radius:14px;box-shadow:0 12px 30px rgba(60,30,90,.18);padding:8px;min-width:190px}',
    '.sf-folder-menu[hidden]{display:none!important}',
    '.sf-folder-menu .p-btn{width:100%;margin:0!important;background:#fff!important;color:#8a7a7a!important;' +
      'border:1px solid #eee!important;font-size:14px!important;padding:8px 12px!important}',
    /* 9. צפיית קובץ: כפתורים ברורים, חזרה לא מכסה תוכן */
    '#viewer-modal{padding-bottom:5.5rem!important}',
    '#viewer-modal>div{max-height:calc(100dvh - 7.5rem)!important}',
    '#worksheets-modal{padding-bottom:5.5rem!important}',
    '#worksheets-modal>div{max-height:calc(100dvh - 7.5rem)!important}',
    '#delet-home-btn{padding:8px 13px!important;min-height:40px!important;font-size:13.5px!important;' +
      'left:10px!important;bottom:calc(10px + env(safe-area-inset-bottom))!important}',
    '.sf-viewer-btn{min-height:44px!important;display:inline-flex!important;align-items:center;gap:6px;' +
      'font-size:14px!important;font-weight:800!important}',
    /* 10. הודעה קצרה אחרי יציאת מנהל */
    '.sf-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(64px + env(safe-area-inset-bottom));' +
      'z-index:2147483002;background:#26263a;color:#fff;padding:12px 20px;border-radius:999px;font-weight:800;' +
      'font-size:15px;box-shadow:0 12px 30px rgba(0,0,0,.3);direction:rtl;text-align:center;max-width:92vw;box-sizing:border-box}',
    /* 11. טופס קשר בלי כותרת כפולה, כפתור שקט */
    '.sf-contact-card .ca-card-head h2{display:none!important}',
    '.ca-main-btn{font-size:13px!important;opacity:.92}',
    /* 12. תרגול אינטראקטיבי ליד סיפור פירמידה */
    '.sf-pyramid-practice{flex:0 0 auto;display:inline-flex;align-items:center;min-height:44px;padding:10px 16px;' +
      'border-radius:999px;background:#eaf7ee;border:1.5px solid #a9d8b8;color:#1e6b3a;font-size:14.5px;' +
      'font-weight:800;text-decoration:none;box-sizing:border-box}',
    /* 13. פעולות מהכרטיס בלחיצה אחת + סימון נעשה עם התלמיד הפעיל */
    '.sf-card-actions{display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px 10px}',
    '.sf-card-action{display:inline-flex;align-items:center;gap:4px;min-height:38px;padding:7px 12px;' +
      'border-radius:999px;background:#fff;border:1.5px solid #e2d9f3;color:#4a2d82;font:inherit;' +
      'font-size:13px;font-weight:800;cursor:pointer;text-decoration:none;box-sizing:border-box}',
    '.sf-card-action.sf-pdf{background:#fff7ed;border-color:#fb923c;color:#c2410c}',
    '.sf-card-action.sf-practice{background:#eaf7ee;border-color:#a9d8b8;color:#1e6b3a}',
    '.sf-card-actions [data-pdf-button]{display:none!important}',
    '.sf-done-check{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;' +
      'border-radius:999px;background:#2e9e6b;color:#fff;font-size:14px;font-weight:900;flex:0 0 auto;' +
      'margin-inline-start:6px;vertical-align:middle}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);

  /* ---------- 1. שורת מנהלת מקופלת לתפריט "⚙️ ניהול" ---------- */
  var adminMenu = null, adminMenuBtn = null;
  function closeAdminMenu() {
    if (adminMenu) adminMenu.hidden = true;
    if (adminMenuBtn) adminMenuBtn.setAttribute('aria-expanded', 'false');
  }
  function fixAdminBar() {
    if (window.__sfAdminSettled) return; var bar = $('#admin-header-controls');
    if (!bar) return;
    var wrap = $('.sf-admin-menu-wrap', bar);
    if (!wrap) {
      wrap = make('span', 'sf-admin-menu-wrap');
      adminMenuBtn = make('button', 'sf-admin-menu-btn', '⚙️ ניהול');
      adminMenuBtn.type = 'button';
      adminMenuBtn.setAttribute('aria-haspopup', 'true');
      adminMenuBtn.setAttribute('aria-expanded', 'false');
      adminMenu = make('div', 'sf-admin-menu');
      adminMenu.hidden = true;
      adminMenu.setAttribute('role', 'menu');
      wrap.appendChild(adminMenuBtn);
      wrap.appendChild(adminMenu);
      bar.appendChild(wrap);
      adminMenuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = adminMenu.hidden;
        adminMenu.hidden = !open;
        adminMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      adminMenu.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('button')) closeAdminMenu();
      });
      document.addEventListener('click', function (e) {
        if (!wrap.contains(e.target)) closeAdminMenu();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeAdminMenu();
      });
    } else {
      adminMenu = $('.sf-admin-menu', wrap);
      adminMenuBtn = $('.sf-admin-menu-btn', wrap);
    }

    /* מיון ילדי השורה: גלויים = אזור אישי, מצב מנהלת פעיל, ⚙️ ניהול, יציאה.
       לתוך התפריט = קישורי כניסה, כמויות, גיבוי, שחזור, העלאה, הודעות. */
    var status = null, logout = null;
    $$(':scope > *', bar).forEach(function (node) {
      if (node === wrap) return;
      var oc = node.getAttribute && (node.getAttribute('onclick') || '');
      var t = txt(node);
      if (t.indexOf('מצב מנהלת פעיל') !== -1) { status = node; return; }
      if (oc.indexOf('logoutAdmin') !== -1 || t.indexOf('יציאת מנהל') !== -1) { logout = node; return; }
      if (node.id === 'personal-btn' || (node.classList && node.classList.contains('ap-wrap'))) return; /* מטופל למטה */
      if (node.tagName === 'BUTTON' || node.tagName === 'INPUT') adminMenu.appendChild(node);
    });

    /* הודעות שהתקבלו — לתוך התפריט (נוצר על ידי contact-admin.js, אולי מאוחר) */
    var inbox = $('.ca-inbox-btn');
    if (inbox && inbox.parentNode !== adminMenu) adminMenu.appendChild(inbox);

    /* אזור אישי גלוי בשורה העליונה, לא כפתור צף שמכסה תוכן */
    var personal = $('#personal-btn');
    if (personal) {
      if (!personal.classList.contains('sf-personal-inline')) personal.classList.add('sf-personal-inline');
      if (personal.parentNode !== bar) bar.insertBefore(personal, bar.firstChild);
    }

    /* סדר גלוי קבוע: אזור אישי → מצב מנהלת פעיל → ⚙️ ניהול → יציאה */
    var apWrap = document.querySelector('.ap-wrap'); if (apWrap && apWrap.parentNode !== bar) bar.appendChild(apWrap); if (status && !status.classList.contains('sf-admin-status')) status.classList.add('sf-admin-status'); if (logout && !logout.classList.contains('sf-admin-logout')) logout.classList.add('sf-admin-logout'); orderNodes(bar, [status, wrap, logout, personal, apWrap]); if (status && logout && personal && apWrap && personal.parentNode === bar && apWrap.parentNode === bar && (!inbox || inbox.parentNode === adminMenu)) window.__sfAdminSettled = 1;
  }

  /* ---------- 2. בחירת קובץ לשיעור: חיפוש + קיבוץ + פורמט ---------- */
  var VOWEL_TITLES = {
    'kamatz-patach': 'קמץ ופתח', 'tzere-segol': 'צירי וסגול', 'chirik': 'חיריק', 'hiriq': 'חיריק',
    'holam': 'חולם', 'shuruk-kubutz': 'שורוק וקובוץ', 'shva': 'שווא'
  };
  function fileFormat(f, title) {
    var type = (f && f.fileType) || '';
    var name = ((f && f.fileName) || title || '').toLowerCase();
    if (type === 'application/pdf' || /\.pdf($|\?)/.test(name) || /\(pdf\)/i.test(title || '')) return 'PDF';
    if (type.indexOf('presentation') !== -1 || /\.pptx?($|\?)/.test(name) || /powerpoint/i.test(title || '')) return 'PowerPoint';
    if (type.indexOf('image/') === 0 || /\.(png|jpe?g|webp|gif)($|\?)/.test(name)) return 'תמונה';
    if ((f && f.externalLink) || type.indexOf('link') !== -1) return 'קישור';
    return '';
  }
  function fileGroup(f, title) {
    if (f) {
      if (f.categoryId === 'pyramid') return 'סיפורי פירמידה';
      if (f.categoryId === 'assessments' || f.id === 'builtin-assessment') return 'מבדקים';
      if (f.letterChar) return 'אותיות';
      if (f.vowelId) return 'ניקוד';
    }
    var t = norm(title);
    if (t.indexOf('פירמידה') !== -1) return 'סיפורי פירמידה';
    if (t.indexOf('מבדק') !== -1) return 'מבדקים';
    return 'כללי';
  }
  var scriptStart = Date.now();
  function enhanceFileSelect(select) {
    if (!select || select.dataset.sfEnhanced) return;
    var options = $$('option', select);
    if (!options.length) return;

    var byId = {};
    (window.allSharedFiles || []).forEach(function (f) { if (f && f.id) byId[f.id] = f; });
    /* אם מטא־דאטה של קבצים עוד לא נטען, מחכים לרינדור הבא כדי לקבץ נכון;
       אחרי 10 שניות משפרים גם בלי מטא־דאטה (קיבוץ לפי כותרת). */
    var matched = options.some(function (o) { return byId[o.value]; });
    if (!matched && options.length > 3 && Date.now() - scriptStart < 10000) return;
    select.dataset.sfEnhanced = '1';

    var items = options.map(function (opt) {
      var f = byId[opt.value] || null;
      var rawTitle = (f && f.title) || opt.textContent || '';
      var clean = rawTitle.replace(/\s*\((PDF|PowerPoint[^)]*)\)\s*$/i, '').trim();
      var group = fileGroup(f, rawTitle);
      var sub = '';
      if (f && f.letterChar) sub = 'האות ' + f.letterChar;
      else if (f && f.vowelId && VOWEL_TITLES[f.vowelId]) sub = VOWEL_TITLES[f.vowelId];
      var fmt = fileFormat(f, rawTitle);
      var label = clean + (sub ? ' · ' + sub : '') + (fmt ? ' · ' + fmt : '');
      return { value: opt.value, label: label, group: group, search: norm(label + ' ' + rawTitle) };
    });

    var order = ['אותיות', 'ניקוד', 'סיפורי פירמידה', 'מבדקים', 'כללי'];
    var selected = select.value;
    select.innerHTML = '';
    order.forEach(function (groupName) {
      var inGroup = items.filter(function (i) { return i.group === groupName; });
      if (!inGroup.length) return;
      inGroup.sort(function (a, b) { return a.label.localeCompare(b.label, 'he'); });
      var og = document.createElement('optgroup');
      og.label = groupName + ' (' + inGroup.length + ')';
      inGroup.forEach(function (i) {
        var o = document.createElement('option');
        o.value = i.value;
        o.textContent = i.label;
        o.dataset.sfSearch = i.search;
        og.appendChild(o);
      });
      select.appendChild(og);
    });
    if (selected) select.value = selected;

    /* חיפוש מעל הרשימה: מסנן אפשרויות, לא נוגע בבחירה הקיימת */
    var row = select.parentNode;
    if (row && !$('.sf-file-search', row)) {
      var search = make('input', 'sf-file-search');
      search.type = 'search';
      search.placeholder = 'חיפוש קובץ לשיעור…';
      search.setAttribute('aria-label', 'חיפוש קובץ לשיעור');
      if(search.parentNode!==row||search.nextElementSibling!==select)row.insertBefore(search,select);
      search.addEventListener('input', function () {
        var q = norm(search.value);
        $$('optgroup', select).forEach(function (og) {
          var anyVisible = false;
          $$('option', og).forEach(function (o) {
            var show = !q || scoreQuery(tokensOf(search.value), tokensOf(o.dataset.sfSearch || '')).all;
            o.hidden = !show;
            if (show) anyVisible = true;
          });
          og.hidden = !anyVisible;
        });
      });
      /* הקלדה בחיפוש לא אמורה להפעיל שמירה/רינדור של האזור האישי */
      search.addEventListener('change', function (e) { e.stopPropagation(); });
      search.addEventListener('input', function (e) { e.stopPropagation(); });
    }
  }
  function fixFileSelects() {
    $$('#p-file-select').forEach(enhanceFileSelect);
  }

  /* ---------- 3. רשת קבצים ---------- */
  function shrinkEye(btn) {
    if (!btn) return;
    if (btn.classList.contains('sf-eye') && txt(btn).length <= 2) return;
    var full = txt(btn);
    var hiddenState = btn.classList.contains('vis-is-hidden') || full.indexOf('מוסתר') !== -1;
    btn.classList.add('sf-eye');
    btn.dataset.sfFullLabel = full;
    btn.title = full || (hiddenState ? 'מוסתר מהאתר הכללי — לחצי לגילוי' : 'גלוי באתר הכללי — לחצי להסתרה');
    btn.setAttribute('aria-label', btn.title);
    btn.textContent = hiddenState ? '🙈' : '👁';
    var wrap = btn.closest ? btn.closest('.vis2-wrap') : null;
    if (wrap) wrap.classList.add('sf-eye-wrap');
  }
  function fixFileCards() {
    var list = $('#category-uploaded-list');
    if (!list) return;
    $$(':scope > *', list).forEach(function (card) {
      if (card.classList.contains('vis2-wrap')) {
        /* שורת עין שנוצרה כפריט רשת נפרד — מעבירים את העין לכרטיס שלפניה */
        var eyeBtn = $('.vis-toggle', card);
        var prev = card.previousElementSibling;
        if (eyeBtn && prev) {
          shrinkEye(eyeBtn);
          var titleRow = $('h5', prev);
          (titleRow ? titleRow.parentNode : prev).appendChild(eyeBtn);
          if (!txt(card)) card.remove();
        }
        return;
      }
      if (card.dataset.sfCard) {
        /* כרטיס שכבר טופל: רק לוודא שהעין נשארה קטנה (visibility מרנדר מחדש) */
        $$('.vis-toggle', card).forEach(function (eye) {
          shrinkEye(eye);
          var title = $('h5', card);
          if (title && title.parentNode && eye.parentNode !== title.parentNode) {
            title.parentNode.appendChild(eye);
          }
        });
        return;
      }
      /* לא נוגעים בהודעת "לא נמצאו קבצים" */
      if (!card.querySelector('img') && !/openLightboxById/.test(card.innerHTML || '')) return;
      card.dataset.sfCard = '1';

      /* שם מעל התמונה */
      var h5 = $('h5', card);
      if (h5) {
        var titleBlock = h5.parentNode;
        var previewWrap = titleBlock.previousElementSibling;
        if (previewWrap && titleBlock.parentNode) {
          if(titleBlock.nextElementSibling!==previewWrap)titleBlock.parentNode.insertBefore(titleBlock,previewWrap);
          titleBlock.style.display = 'flex';
          titleBlock.style.alignItems = 'center';
          titleBlock.style.gap = '6px';
        }
      } else {
        var img = $('img', card);
        var name = img ? (img.getAttribute('alt') || '') : '';
        var preview = card.firstElementChild;
        if (!name && preview) {
          var spans = $$('span', preview).filter(function (s) { return txt(s).length > 2; });
          if (spans.length) name = txt(spans[0]);
        }
        if (name && preview && !$('.sf-card-name', card)) {
          card.insertBefore(make('div', 'sf-card-name', name), preview);
          /* כותרת כפולה בתוך תצוגת PDF/קישור — מסתירים את הפנימית */
          $$('span', preview).forEach(function (s) {
            if (txt(s) === name) s.style.display = 'none';
          });
        }
      }

      /* בלי כפתור צפייה כפול — התמונה עצמה פותחת */
      $$('button', card).forEach(function (b) {
        var oc = b.getAttribute('onclick') || '';
        if (oc.indexOf('openLightboxById') !== -1 && txt(b).indexOf('צפייה') !== -1) b.remove();
      });

      /* מחיקה: לא פח אדום על התמונה — כפתור קטן ושקט בשורת הפעולות */
      var del = $$('button', card).filter(function (b) {
        return (b.getAttribute('onclick') || '').indexOf('promptDeleteSharedFile') !== -1;
      })[0];
      if (del) {
        del.classList.add('sf-delete-btn');
        del.title = 'מחיקת הקובץ';
        del.setAttribute('aria-label', 'מחיקת הקובץ');
        if (!del.dataset.sfLabeled) {
          del.dataset.sfLabeled = '1';
          del.appendChild(make('span', '', 'מחיקה'));
        }
        var actions = $$('div', card).filter(function (d) {
          return $$('button', d).some(function (b) {
            return (b.getAttribute('onclick') || '').indexOf('openEditSingleModal') !== -1;
          });
        })[0];
        if (actions && del.parentNode !== actions) actions.appendChild(del);
      }

      /* עין קטנה להסתרה/גילוי במקום כפתור שורה */
      $$('.vis-toggle', card).forEach(function (eye) {
        shrinkEye(eye);
        var title = $('h5', card);
        if (title && title.parentNode && eye.parentNode !== title.parentNode) {
          title.parentNode.appendChild(eye);
        }
      });
    });
  }

  /* ---------- 4. חיפוש ראשי: מחולל / מבדק / פירמידה ---------- */
  var SPECIALS = [
    {
      key: 'generator', href: '/?cat=generator', icon: '✨',
      title: 'מחולל דפי תרגול קריאה', desc: 'קריאה, כללי · תרגול קריאה לפי ימים',
      words: ['מחולל', 'תרגול קריאה', 'דף תרגול', 'דפי תרגול', 'תרגול שבועי', 'generator']
    },
    {
      key: 'assessments', href: '/?cat=assessments', icon: '📝', adminOnly: true,
      title: 'מבדק קריאה', desc: 'מבדקים · למנהלת בלבד',
      words: ['מבדק', 'מבדקים', 'assessment']
    },
    {
      key: 'pyramid', href: '/?cat=pyramid', icon: '🔺',
      title: 'סיפורי פירמידה', desc: 'סיפורי פירמידה · PDF, PowerPoint ותרגול',
      words: ['פירמידה', 'סיפור', 'סיפורי', 'pyramid']
    },
    {
      key: 'interactive', href: '/?cat=interactive', icon: '🎮',
      title: 'פעילויות אינטראקטיביות', desc: 'קריאה, כללי · פעילויות אינטראקטיביות',
      words: ['משחק', 'משחקים', 'אינטראקטיבי', 'פעילות', 'פעילויות']
    },
    {
      key: 'alef-game', href: '/api/game/alef', icon: '🅰️',
      title: 'משחק האות א', desc: 'פעילויות אינטראקטיביות · משחק האות א',
      words: ['משחק האות א', 'האות א', 'א']
    },
    {
      key: 'big-hat', href: '/api/game/big-hat', icon: '🎩', adminOnly: true,
      title: 'תרגול אינטראקטיבי – הכובע הגדול', desc: 'מבדקים · למנהלת בלבד',
      words: ['הכובע', 'כובע גדול', 'הכובע הגדול']
    }
  ];
  /* חיפוש חכם וסלחני: כל סדר מילים, נרדפות, שגיאות כתיב קלות,
     בלי/עם ניקוד, סופיות, שׁ/שׂ וב/בּ כ/כּ פ/פּ. מדויק קודם, חלקי אחר כך. */
  var SYNONYMS = {
    'לצבוע': 'צביעה', 'צובעים': 'צביעה', 'צבע': 'צביעה',
    'דפים': 'דף', 'עמוד': 'דף', 'עמודים': 'דף',
    'משחקים': 'משחק', 'פעילות': 'משחק', 'פעילויות': 'משחק', 'אינטראקטיבי': 'משחק',
    'בדיקה': 'מבדק', 'מבדקים': 'מבדק',
    'סיפורי': 'סיפור', 'סיפורים': 'סיפור',
    'תרגולים': 'תרגול', 'אותיות': 'אות', 'תנועות': 'ניקוד', 'ניקודים': 'ניקוד',
    'שבועיים': 'שבועי', 'שבועית': 'שבועי'
  };
  var FINAL_TO_REG = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  function canonToken(t) {
    t = norm(t).replace(/[^א-תa-z0-9]/g, '');
    t = t.split('').map(function (c) { return FINAL_TO_REG[c] || c; }).join('');
    return SYNONYMS[t] || t;
  }
  function tokensOf(text) {
    return norm(text).split(/[^א-תa-z0-9]+/).filter(Boolean).map(canonToken).filter(Boolean);
  }
  function editDist(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1,
          prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }
  /* ציון התאמה של מילת חיפוש אחת מול מילות הפריט */
  function tokenScore(q, itemTokens) {
    var best = 0;
    itemTokens.forEach(function (t) {
      var sc = 0;
      if (t === q) sc = 10;
      else if (q.length >= 2 && t.indexOf(q) === 0) sc = 7;
      else if (q.length >= 3 && t.indexOf(q) !== -1) sc = 5;
      else if (q.length >= 3 && editDist(q, t) <= (q.length >= 6 ? 2 : 1)) sc = 4;
      if (sc > best) best = sc;
    });
    return best;
  }
  function scoreQuery(queryTokens, itemTokens) {
    var total = 0, matched = 0;
    queryTokens.forEach(function (q) {
      var sc = tokenScore(q, itemTokens);
      total += sc;
      if (sc > 0) matched++;
    });
    return { total: total, matched: matched, all: matched === queryTokens.length };
  }
  function fileSearchText(f) {
    var parts = [f.title || '', f.fileName || ''];
    if (f.letterChar) parts.push('האות ' + f.letterChar + ' אות ' + f.letterChar);
    if (f.vowelId && VOWEL_TITLES[f.vowelId]) parts.push(VOWEL_TITLES[f.vowelId] + ' ניקוד דף');
    if (f.categoryId === 'pyramid') parts.push('סיפור פירמידה סיפורי פירמידה');
    if (f.categoryId === 'interactive') parts.push('משחק פעילויות אינטראקטיביות');
    if (f.categoryId === 'assessments') parts.push('מבדק מבדקים');
    /* דפי צביעה לאותיות: גם אם בכותרת אין את המילה צביעה */
    if (f.letterChar) parts.push('צביעה דף');
    return parts.join(' ');
  }
  function fileSectionLabel(f) {
    if (f.categoryId === 'pyramid') return 'סיפורי פירמידה';
    if (f.categoryId === 'assessments') return 'מבדקים';
    if (f.categoryId === 'interactive') return 'פעילויות אינטראקטיביות';
    if (f.letterChar) return 'האות ' + f.letterChar;
    if (f.vowelId && VOWEL_TITLES[f.vowelId]) return VOWEL_TITLES[f.vowelId];
    return 'כללי';
  }
  function smartSearch(rawQuery) {
    var qTokens = tokensOf(rawQuery);
    if (!qTokens.length) return { results: [], suggestion: '' };
    var items = [];
    (window.allSharedFiles || []).forEach(function (f) {
      if (!f || !f.id) return;
      if (!isAdmin() && (f.categoryId === 'assessments' ||
          f.id === 'builtin-assessment' || f.id === 'builtin-big-hat')) return;
      var fmt = fileFormat(f, f.title || '');
      items.push({
        kind: 'file', id: f.id,
        title: (f.title || f.fileName || 'קובץ') + (fmt ? ' · ' + fmt : ''),
        desc: fileSectionLabel(f),
        titleTokens: tokensOf(f.title || ''),
        tokens: tokensOf(fileSearchText(f))
      });
    });
    SPECIALS.forEach(function (sp) {
      if (sp.adminOnly && !isAdmin()) return;
      items.push({
        kind: 'special', key: sp.key, href: sp.href,
        title: sp.icon + ' ' + sp.title, desc: sp.desc,
        titleTokens: tokensOf(sp.title),
        tokens: tokensOf(sp.title + ' ' + sp.desc + ' ' + sp.words.join(' '))
      });
    });
    var scored = items.map(function (it) {
      var r = scoreQuery(qTokens, it.tokens);
      /* התאמה בכותרת עצמה שווה יותר מהתאמה בתגית מדור */
      qTokens.forEach(function (q) {
        if ((it.titleTokens || []).indexOf(q) !== -1) r.total += 3;
      });
      it.score = r.total; it.all = r.all; it.matched = r.matched;
      return it;
    }).filter(function (it) { return it.score > 0; });
    scored.sort(function (a, b) {
      if (a.all !== b.all) return a.all ? -1 : 1;
      if (b.matched !== a.matched) return b.matched - a.matched;
      return b.score - a.score;
    });
    var full = scored.filter(function (it) { return it.all; });
    var results = (full.length ? full : scored).slice(0, 60);
    var suggestion = '';
    if (!full.length && scored.length) {
      /* אולי התכוונת: המילה הקרובה ביותר למילת חיפוש שלא התאימה בדיוק */
      var vocab = {};
      items.forEach(function (it) { it.tokens.forEach(function (t) { vocab[t] = 1; }); });
      qTokens.forEach(function (q) {
        if (suggestion || q.length < 3 || vocab[q]) return;
        var bestT = '', bestD = 99;
        Object.keys(vocab).forEach(function (t) {
          var d = editDist(q, t);
          if (d < bestD) { bestD = d; bestT = t; }
        });
        if (bestT && bestD <= 2) suggestion = bestT;
      });
    }
    return { results: results, suggestion: suggestion, partial: !full.length && scored.length > 0 };
  }
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function renderSmartSearch(rawQuery) {
    var panel = $('#global-search-results-panel');
    var list = $('#global-search-results-list');
    var summary = $('#global-search-summary');
    var clearBtn = $('#global-search-clear-btn');
    if (!panel || !list || !summary) return false;
    var q = String(rawQuery || '').trim();
    if (clearBtn) clearBtn.classList.toggle('hidden', !q);
    if (!q) { panel.classList.add('hidden'); list.innerHTML = ''; return true; }
    var out = smartSearch(q);
    panel.classList.remove('hidden');
    if (!out.results.length) {
      summary.textContent = 'לא נמצאו תוצאות עבור ״' + q + '״';
      list.innerHTML = '<div class="col-span-full text-center py-6 px-4 rounded-2xl bg-rose-50/60 border border-dashed border-rose-200 text-xs sm:text-sm font-bold text-muted">נסי מילה אחרת, שם אות או שם ניקוד. אפשר גם כמה מילים, למשל: ג צביעה.</div>';
      return true;
    }
    summary.textContent = (out.partial
      ? 'לא נמצאה התאמה מלאה ל״' + q + '״' +
        (out.suggestion ? ', אולי התכוונת ל״' + out.suggestion + '״? ' : '. ') +
        'הנה הקרובות ביותר:'
      : 'נמצאו ' + out.results.length + ' תוצאות עבור ״' + q + '״');
    var fileIds = out.results.filter(function (r) { return r.kind === 'file'; })
      .map(function (r) { return r.id; });
    list.innerHTML = out.results.map(function (r) {
      var inner = '<div class="min-w-0"><p class="text-sm font-black text-ink truncate">' +
        escHtml(r.title) + '</p><p class="text-[11px] font-bold text-muted truncate mt-0.5">' +
        escHtml(r.desc) + '</p></div>' +
        '<span class="text-xs font-black text-rose-700 bg-white px-2.5 py-1 rounded-xl border border-rose-200 shrink-0">פתיחה</span>';
      var cls = 'flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-rose-50/50 hover:bg-rose-50 border border-rose-200/80 hover:border-rose-300 transition cursor-pointer';
      if (r.kind === 'special') {
        return '<a href="' + escHtml(r.href) + '" class="' + cls + ' sf-special-card" data-sf-special="' +
          escHtml(r.key) + '">' + inner + '</a>';
      }
      return '<div data-sf-file-id="' + escHtml(r.id) + '" class="' + cls + '">' + inner + '</div>';
    }).join('');
    $$('[data-sf-file-id]', list).forEach(function (card) {
      card.addEventListener('click', function () {
        if (typeof window.openLightboxById === 'function') {
          window.openLightboxById(card.dataset.sfFileId, fileIds);
        }
      });
    });
    return true;
  }
  function fixSearch() {
    var input = $('#global-site-search-input');
    if (!input) return;
    if(input.placeholder!=='חיפוש: אות, ניקוד, דף או משחק…')input.placeholder='חיפוש: אות, ניקוד, דף או משחק…';
    /* מחליפים את מטפל החיפוש של האתר בגרסה החכמה, באותו ממשק בדיוק */
    if (!window.__sfSmartSearchInstalled) {
      window.__sfSmartSearchInstalled = 1;
      window.handleGlobalSiteSearch = function (raw) {
        safe('smart-search', function () { renderSmartSearch(raw); });
      };
    }
    if(input.value&&input.value.trim()&&input.dataset.sfQ!==input.value){input.dataset.sfQ=input.value;renderSmartSearch(input.value);}
  }

  /* ---------- 5. בלי "0 קבצים" לפני טעינה ---------- */
  var countsLoaded = false;
  function markCountsLoaded() { countsLoaded = true; }
  function fixCounts() {
    if ((window.allSharedFiles || []).length > 0) countsLoaded = true;
    if (typeof window.renderSharedUploadsUI === 'function' &&
        !window.renderSharedUploadsUI.__sfWrapped) {
      var orig = window.renderSharedUploadsUI;
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        markCountsLoaded();
        return r;
      };
      wrapped.__sfWrapped = 1;
      window.renderSharedUploadsUI = wrapped;
    }
    if (countsLoaded) return;
    $$('[data-vowel-count],[data-interactive-count]').forEach(function (el) {
      var t = txt(el);
      if (/^0\s/.test(t)) {
        el.dataset.sfWasZero = t;
        el.textContent = 'טוען…';
      }
    });
  }
  /* רשת ביטחון: אם הספירות לא התעדכנו תוך 20 שניות, מחזירים את ה-0 האמיתי */
  setTimeout(function () {
    if (countsLoaded) return;
    countsLoaded = true;
    $$('[data-vowel-count],[data-interactive-count]').forEach(function (el) {
      if (txt(el) === 'טוען…' && el.dataset.sfWasZero) el.textContent = el.dataset.sfWasZero;
    });
  }, 20000);

  /* ---------- 6. ראש עמוד קצר ---------- */
  function fixHero() {
    var logoWrap = $('.logo-transparent-wrap');
    var section = logoWrap && logoWrap.closest ? logoWrap.closest('section') : null;
    if (!section || section.dataset.sfHero) return;
    section.dataset.sfHero = '1';
    var h1 = $('h1', section);
    var p = $('p', section);
    if (p) p.textContent = 'דפי עבודה, משחקים וחומרי תרגול לראשית הקריאה — לפי תנועות ולפי אותיות.';
    if (h1 && h1.previousElementSibling) h1.previousElementSibling.style.display = 'none';
    var card = h1 && h1.parentNode;
    if (card) { card.style.padding = '12px 18px'; }
  }

  /* ---------- 7. חלונית: בלי "דפי עבודה" בפעילויות אינטראקטיביות ---------- */
  function fixModalWording() {
    var ctx = window.activeCategoryContext;
    var title = txt($('#modal-category-title'));
    var interactive = (ctx && ctx.type === 'interactive') ||
      title.indexOf('פעילויות אינטראקטיביות') !== -1;
    var subtitle = $('#modal-category-subtitle');
    if (interactive && subtitle && txt(subtitle).indexOf('דפי עבודה') !== -1) {
      subtitle.textContent = 'קישורים ומשחקים אינטראקטיביים';
    }
    var count = $('#category-items-count');
    var heading = count && count.parentNode;
    if (heading) {
      var label = interactive ? 'פעילויות' : 'דפי עבודה';
      Array.prototype.forEach.call(heading.childNodes, function (node) {
        if (node.nodeType === 3 && /דפי עבודה|פעילויות/.test(node.textContent)) {
          var replaced = node.textContent.replace(/דפי עבודה|פעילויות/, label);
          if (replaced !== node.textContent) node.textContent = replaced;
        }
      });
    }
    if (interactive) {
      var emptyTitle = $('#category-empty-state h4');
      if (emptyTitle && txt(emptyTitle).indexOf('דפי עבודה') !== -1) {
        emptyTitle.textContent = 'עדיין אין פעילויות כאן';
      }
    }
  }

  /* ---------- 8. אזור אישי קומפקטי ---------- */
  function fixPersonal() {
    var panel = $('#personal-panel');
    if (!panel) return;

    /* חיפוש שם תלמיד/קבוצה במסך התיקיות */
    var isFolderList = !!$('#p-new-folder', panel);
    if (isFolderList && !$('.sf-folder-search', panel)) {
      var wrap = $('.p-wrap', panel) || panel;
      var search = make('input', 'sf-folder-search');
      search.type = 'search';
      search.placeholder = 'חיפוש שם תלמיד/ה או קבוצה…';
      search.setAttribute('aria-label', 'חיפוש שם תלמיד או קבוצה');
      var head = $('.p-head', panel);
      if(head&&head.parentNode&&search.previousElementSibling!==head)head.parentNode.insertBefore(search,head.nextSibling);
      else if(search.parentNode!==wrap)wrap.insertBefore(search,wrap.firstChild);
      search.addEventListener('input', function (e) {
        e.stopPropagation();
        var q = norm(search.value);
        $$('.p-card', panel).forEach(function (card) {
          if (!$('[data-open-folder]', card)) return;
          card.style.display = (!q || norm(txt(card)).indexOf(q) !== -1) ? '' : 'none';
        });
      });
    }

    /* מחיקת תיקייה בתפריט קטן, לא כפתור בולט */
    $$('button', panel).forEach(function (b) {
      if (txt(b).indexOf('מחיקת תיקייה') === -1 || b.dataset.sfInMenu) return;
      b.dataset.sfInMenu = '1';
      var wrapM = make('span', 'sf-folder-menu-wrap');
      var btn = make('button', 'sf-folder-menu-btn', '⋯');
      btn.type = 'button';
      btn.title = 'אפשרויות תיקייה';
      btn.setAttribute('aria-label', 'אפשרויות תיקייה');
      btn.setAttribute('aria-haspopup', 'true');
      btn.setAttribute('aria-expanded', 'false');
      var menu = make('div', 'sf-folder-menu');
      menu.hidden = true;
      if(wrapM.parentNode!==b.parentNode||wrapM.nextElementSibling!==b)b.parentNode.insertBefore(wrapM,b);
      menu.appendChild(b);
      wrapM.appendChild(btn);
      wrapM.appendChild(menu);
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        menu.hidden = !menu.hidden;
        btn.setAttribute('aria-expanded', menu.hidden ? 'false' : 'true');
      });
      document.addEventListener('click', function (e) {
        if (!wrapM.contains(e.target)) menu.hidden = true;
      });
    });

    /* תאריך אחד בכל כרטיס: מסירים חזרה של אותו תאריך באותו כרטיס */
    $$('.p-card', panel).forEach(function (card) {
      if (card.dataset.sfDateDone) return;
      card.dataset.sfDateDone = '1';
      var seen = {};
      var walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (node) {
        node.textContent = node.textContent.replace(
          /\d{1,2}[./]\d{1,2}[./]\d{2,4}/g,
          function (m) {
            if (seen[m]) return '';
            seen[m] = 1;
            return m;
          }
        ).replace(/\s*·\s*·\s*/g, ' · ').replace(/\s{2,}/g, ' ');
      });
    });
  }

  /* ---------- 9. צפיית קובץ ---------- */
  function fixViewer() {
    var modal = $('#viewer-modal');
    if (!modal) return;
    var download = $('#viewer-download-btn', modal);
    var print = $('#viewer-print-btn', modal);
    var header = download && download.parentNode;
    if (!header) return;
    var pdfBtn = $$('button', modal).filter(function (b) {
      return b.dataset && b.dataset.pdfButton;
    })[0] || $$('button', modal).filter(function (b) {
      return txt(b).indexOf('שמירה כ') !== -1 && txt(b).indexOf('PDF') !== -1;
    })[0];
    var shareBtn = $$('button', modal).filter(function (b) {
      var t = txt(b);
      return t.indexOf('שיתוף') !== -1 && t.indexOf('וואטסאפ') === -1 && t.indexOf('מייל') === -1;
    })[0];
    var zoom = $('#viewer-zoom-btn', modal);
    var close = $$('button', modal).filter(function (b) {
      return (b.getAttribute('aria-label') || '') === 'סגירה';
    })[0];

    if (download && txt(download).indexOf('הורדה') === -1) download.textContent = '⬇️ הורדה';
    if (print && txt(print).indexOf('הדפסה') === -1) print.textContent = '🖨️ הדפסה';
    if (pdfBtn && txt(pdfBtn).indexOf('שמירה כ') === -1) pdfBtn.textContent = '📄 שמירה כ־PDF';
    if (shareBtn && txt(shareBtn).indexOf('שיתוף') === -1) shareBtn.textContent = '🔗 שיתוף';

    /* סדר קבוע וברור: הורדה, שמירה כ-PDF, הדפסה, שיתוף, זום, סגירה */
    [download, pdfBtn, print, shareBtn, zoom, close].forEach(function (b) {
      if (b) b.classList.add('sf-viewer-btn');
    });
    orderNodes(header, [download, pdfBtn, print, shareBtn, zoom, close]);
  }

  /* ---------- 10. יציאת מנהל לתצוגה כללית, בלי מסך נעילה ---------- */
  var toastTimer = null;
  function showToast(message) {
    var old = $('.sf-toast');
    if (old) old.remove();
    var toast = make('div', 'sf-toast', message);
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.remove(); }, 3500);
  }
  function fixLogout() {
    var bar = $('#admin-header-controls');
    if (!bar) return;
    var logout = $$('button', bar).filter(function (b) {
      return (b.getAttribute('onclick') || '').indexOf('logoutAdmin') !== -1;
    })[0];
    if (!logout || logout.dataset.sfBound) return;
    logout.dataset.sfBound = '1';
    logout.addEventListener('click', function () {
      /* אחרי שהיציאה המקורית רצה */
      setTimeout(function () {
        safe('logout-cleanup', function () {
          var lock = $('#lock-screen');
          if (lock) lock.classList.add('hidden');
          document.body.style.overflow = '';
          closeAdminMenu();
          /* מסירים מהמסך פקדי מנהלת בלבד, כדי שהתצוגה הכללית תהיה באמת כללית.
             ההסתרות עצמן בשרת לא נוגעות כאן. */
          $$('.vis-toggle,.vis3-bar,.vis3-eye,#vis-assessments-card,#vis-assess-modal,.sf-eye,.sf-done-check,.ap-wrap')
            .forEach(function (n) { n.remove(); });
          var modal = $('#worksheets-modal');
          if (modal && !modal.classList.contains('hidden') &&
              typeof window.closeModalById === 'function') {
            window.closeModalById('worksheets-modal');
          }
          showToast('יצאת ממצב מנהלת — את בתצוגה הכללית');
        });
      }, 60);
    });
  }

  /* ---------- 11. טופס קשר בלי כותרת כפולה ---------- */
  function fixContact() {
    $$('.ca-card').forEach(function (card) {
      var isContact = $$('button', card).some(function (b) {
        return txt(b).indexOf('שליחת ההודעה') !== -1;
      });
      if (!isContact) return;
      card.classList.add('sf-contact-card');
      var hint = $('.ca-hint', card);
      if (hint && hint.textContent.indexOf('כאן אפשר ליצור קשר') !== -1) {
        hint.textContent = 'אין חובה להשאיר שם או פרטי חזרה — רק אם תרצו שהמנהלת תחזור אליכן.';
      }
    });
    var mainBtn = $('.ca-main-btn');
    if (mainBtn && txt(mainBtn) !== '✉️ כאן אפשר ליצור קשר עם מנהלת האתר') {
      mainBtn.textContent = '✉️ כאן אפשר ליצור קשר עם מנהלת האתר';
    }
  }

  /* ---------- 12. תרגול אינטראקטיבי ליד כל סיפור פירמידה ---------- */
  function fixPyramidRows() {
    $$('.pyramid-row').forEach(function (row) {
      if ($('.sf-pyramid-practice', row)) return;
      var n = null;
      var bw = $('[data-pyramid-bw]', row);
      if (bw) n = parseInt(bw.getAttribute('data-pyramid-bw'), 10);
      if (!n) {
        var m = (row.getAttribute('data-search') || '').match(/^\s*(\d{1,3})\b/);
        if (m) n = parseInt(m[1], 10);
      }
      if (!n) {
        var first = row.firstElementChild;
        var m2 = txt(first).match(/^(\d{1,3})$/);
        if (m2) n = parseInt(m2[1], 10);
      }
      if (!n) return;
      var a = make('a', 'sf-pyramid-practice', '🎮 תרגול אינטראקטיבי');
      a.href = '/api/game/pyramid-practice?story=' + n;
      row.appendChild(a);
    });
  }


  /* ---------- 13. פעולות מהכרטיס בלחיצה אחת ---------- */
  function cardFileId(card) {
    var els = $$('[onclick]', card);
    for (var i = 0; i < els.length; i++) {
      var m = (els[i].getAttribute('onclick') || '')
        .match(/(?:openLightboxById|openEditSingleModal|promptDeleteSharedFile)\('([^']+)'/);
      if (m) return m[1];
    }
    return null;
  }
  function practiceHrefFor(f) {
    if (!f) return null;
    var m = String(f.id || '').match(/^pyramid_(\d+)_/);
    if (m) return '/api/game/pyramid-practice?story=' + parseInt(m[1], 10);
    if (f.externalLink) return f.externalLink;
    var t = norm(f.title);
    if (t.indexOf('מבדק') !== -1 && isAdmin()) return '/api/game/assessment';
    if (t.indexOf('מחולל') !== -1) return '/?cat=generator';
    if (t.indexOf('משחק') !== -1) return '/?cat=interactive';
    return null;
  }
  function printFile(f) {
    if (!f || !f.dataUrl) return;
    if (window.countSiteEvent) window.countSiteEvent('print', f);
    var win = window.open('', '_blank');
    if (!win) return;
    if (f.fileType && f.fileType.indexOf('image/') === 0) {
      win.document.write('<html dir="rtl"><head><title>' + (f.title || '') +
        '</title><style>@page{margin:10mm}body{margin:0;display:flex;justify-content:center;' +
        'align-items:center;min-height:100vh}img{max-width:100%;max-height:98vh;object-fit:contain}</style></head>' +
        '<body><img src="' + f.dataUrl + '" onload="window.print()"></body></html>');
      win.document.close();
    } else {
      win.location.href = f.dataUrl;
    }
  }
  function addCardActions(card, f) {
    if (!f || $('.sf-card-actions', card)) return;
    var row = make('div', 'sf-card-actions');
    var isImage = f.fileType && f.fileType.indexOf('image/') === 0;
    var isPdf = f.fileType === 'application/pdf' || /\.pdf$/i.test(f.fileName || '');
    if (f.dataUrl && (isImage || isPdf)) {
      var printBtn = make('button', 'sf-card-action', '🖨️ הדפסה');
      printBtn.type = 'button';
      printBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation(); printFile(f);
      });
      row.appendChild(printBtn);
    }
    if (f.dataUrl && isPdf) {
      var pdfLink = make('a', 'sf-card-action sf-pdf', '📄 PDF');
      pdfLink.href = f.dataUrl;
      pdfLink.setAttribute('download', f.fileName || ((f.title || 'קובץ') + '.pdf'));
      pdfLink.addEventListener('click', function (e) { e.stopPropagation(); });
      row.appendChild(pdfLink);
    } else if (f.dataUrl && isImage) {
      /* קישור הורדה מוסתר: download-png.js מצמיד אליו כפתור שמירה כ-PDF,
         והכפתור הגלוי שלנו לוחץ עליו — אותו מנגנון PDF קיים, בלי כפילות */
      var hidden = make('a');
      hidden.href = f.dataUrl;
      hidden.setAttribute('download', f.fileName || ((f.title || 'תמונה') + '.png'));
      hidden.style.display = 'none';
      hidden.setAttribute('aria-hidden', 'true');
      hidden.tabIndex = -1;
      row.appendChild(hidden);
      var pdfBtn = make('button', 'sf-card-action sf-pdf', '📄 PDF');
      pdfBtn.type = 'button';
      pdfBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var auto = hidden.nextElementSibling;
        if (auto && auto.dataset && auto.dataset.pdfButton) auto.click();
        else hidden.click();
      });
      row.appendChild(pdfBtn);
    }
    var practice = practiceHrefFor(f);
    if (practice) {
      var pLink = make('a', 'sf-card-action sf-practice', '🎮 תרגול');
      pLink.href = practice;
      pLink.addEventListener('click', function (e) { e.stopPropagation(); });
      row.appendChild(pLink);
    }
    if (row.children.length) card.appendChild(row);
  }
  function fixCardActions() {
    var list = $('#category-uploaded-list');
    if (list) {
      var byId = {};
      (window.allSharedFiles || []).forEach(function (f) { if (f && f.id) byId[f.id] = f; });
      $$(':scope > *', list).forEach(function (card) {
        if (card.classList.contains('vis2-wrap')) return;
        var id = cardFileId(card);
        if (id && byId[id]) addCardActions(card, byId[id]);
      });
    }
    /* שורות פירמידה: הדפסה ו-PDF כבר בכפתורי הסיפור, התרגול נוסף במודול 12 */
  }

  /* ---------- 14. סימון וי: נעשה עם התלמיד הפעיל ---------- */
  var doneCache = { name: null, texts: null, loading: false };
  function activePupilName() {
    try {
      var v = JSON.parse(localStorage.getItem('deletActivePupil') || 'null');
      return v && v.name ? v.name : null;
    } catch (e) { return null; }
  }
  function loadDoneTexts(name) {
    if (doneCache.name === name && (doneCache.texts || doneCache.loading)) return;
    doneCache = { name: name, texts: null, loading: true };
    fetch('/api/personal', { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('no'); return r.json(); })
      .then(function (data) {
        var folder = (data.folders || []).filter(function (f) {
          return (f.name || '').trim() === name;
        })[0];
        var texts = [];
        if (folder) {
          (folder.lessons || []).forEach(function (l) {
            (l.activities || []).forEach(function (a) {
              if (a.status === 'planned' || a.status === 'notdone') return;
              texts.push(norm([a.title, a.summary, a.report, a.fileName].join(' ')));
            });
          });
        }
        doneCache = { name: name, texts: texts, loading: false };
        schedule();
      })
      .catch(function () { doneCache = { name: name, texts: [], loading: false }; });
  }
  function isDone(title, extra) {
    if (!doneCache.texts || !doneCache.texts.length) return false;
    var t = norm(title);
    var keys = [];
    if (t.length >= 3) keys.push(t);
    if (extra) keys.push(norm(extra));
    return doneCache.texts.some(function (text) {
      return keys.some(function (k) { return k && text.indexOf(k) !== -1; });
    });
  }
  function setDoneMark(host, done, name) {
    var mark = $('.sf-done-check', host);
    if (done && !mark) {
      mark = make('span', 'sf-done-check', '✓');
      mark.title = 'נעשה עם ' + name;
      mark.setAttribute('aria-label', 'נעשה עם ' + name);
      host.appendChild(mark);
    } else if (!done && mark) {
      mark.remove();
    }
  }
  function fixDoneMarks() {
    var name = activePupilName();
    if (!name || !isAdmin()) {
      $$('.sf-done-check').forEach(function (m) { m.remove(); });
      return;
    }
    loadDoneTexts(name);
    if (!doneCache.texts) return;
    /* כרטיסי קבצים בקטגוריה */
    var list = $('#category-uploaded-list');
    if (list) {
      $$(':scope > *', list).forEach(function (card) {
        if (card.classList.contains('vis2-wrap')) return;
        var h = $('h5', card) || $('.sf-card-name', card);
        if (!h) return;
        setDoneMark(h, isDone(txt(h)), name);
      });
    }
    /* שורות סיפורי פירמידה */
    $$('.pyramid-row').forEach(function (row) {
      var titleEl = row.firstElementChild;
      var search = row.getAttribute('data-search') || '';
      var m = search.match(/^\s*(\d{1,3})\s+(.+)$/);
      var done = m
        ? (isDone(m[2], 'סיפור ' + m[1]) || isDone('פירמידה ' + m[1]))
        : isDone(search);
      if (titleEl) setDoneMark(titleEl, done, name);
    });
    /* תוצאות חיפוש */
    $$('#global-search-results-list > *').forEach(function (card) {
      if (card.classList.contains('sf-special-card')) return;
      var p = $('p', card);
      if (p) setDoneMark(p, isDone(txt(p)), name);
    });
  }
  if (window.addEventListener) {
    window.addEventListener('delet-active-pupil', function () {
      doneCache = { name: null, texts: null, loading: false };
      schedule();
    });
  }

  /* ---------- הפעלה + מעקב ---------- */
  function runAll() { if (applying) return; applying = true; if (sfObserver) sfObserver.disconnect(); try { runAllInner(); } finally { applying = false; if (sfObserver && document.body) sfObserver.observe(document.body, { childList: true, subtree: true }); } } function runAllInner() {
    safe('admin-bar', fixAdminBar);
    safe('file-select', fixFileSelects);
    safe('file-cards', fixFileCards);
    safe('search', fixSearch);
    safe('counts', fixCounts);
    safe('hero', fixHero);
    safe('modal-wording', fixModalWording);
    safe('personal', fixPersonal);
    safe('viewer', fixViewer);
    safe('logout', fixLogout);
    safe('contact', fixContact);
    safe('pyramid', fixPyramidRows);
    safe('card-actions', fixCardActions);
    safe('done-marks', fixDoneMarks);
  }

  var scheduled = false; var applying = false; var sfObserver = null;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; runAll(); }, 120);
  }

  function init() {
    runAll();
    if (document.body && window.MutationObserver) {
      sfObserver = new MutationObserver(function (muts) { if (applying) return; var relevant = muts.some(function (m) { var n = m.target; return !(n && n.closest && (n.closest('.ap-wrap') || n.closest('#admin-header-controls') || n.closest('#personal-btn') || n.closest('.sf-admin-menu'))); }); if (relevant) schedule(); }); sfObserver.observe(document.body, {
        childList: true, subtree: true
      });
    }
    /* רינדורים מאוחרים (קבצים מהשרת, אזור אישי, פירמידה) */
    [400, 1200, 3000].forEach(function (ms) { setTimeout(runAll, ms); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
