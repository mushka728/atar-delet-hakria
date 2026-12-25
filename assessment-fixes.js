/*
 * assessment-fixes.js — תיקוני ממשק למבדק הקריאה (games/assessment.html).
 *
 * איך להזריק: בסוף גוף העמוד של המבדק, אחרי הסקריפט הקיים של העמוד.
 *
 * מה זה עושה:
 * 1. הוראות למורה מקופלות תחת "איך זה עובד?" (סגור כברירת מחדל).
 * 2. כפתורי "בחר הכול" / "נקי הכול" לאותיות — מעל רשת האותיות, נגישים מיד.
 * 3. כפתור התחלה נגיש בלי גלילה ארוכה: סרגל קבוע בתחתית מסך ההכנה.
 *
 * מה זה לא נוגע בו במפורש:
 * - סימון צהוב/תכלת במבדק עצמו (mark-yes / mark-no).
 * - שעון מוסתר/גלוי בלחיצה והמשך מדידה.
 * - קמץ־פתח נעול תמיד מסומן.
 * - כל לוגיקת הבחירה: כפתורים קיימים מוזזים, לא משוכפלים, כדי שמטפלי
 *   הלחיצה המקוריים (#lettersAll / #lettersNone / #startBtn) יישמרו.
 */
(function () {
  'use strict';
  if (window.__deletAssessmentFixes) return;
  window.__deletAssessmentFixes = 1;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function txt(el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function safe(name, fn) {
    try { fn(); } catch (e) {
      if (window.console && console.warn) console.warn('[assessment-fixes] ' + name, e);
    }
  }

  var css = document.createElement('style');
  css.id = 'af-style';
  css.textContent = [
    '.af-how{margin:14px 0;border:2px solid #e5ddf5;border-radius:16px;background:#faf6ff;overflow:hidden}',
    '.af-how>summary{cursor:pointer;padding:13px 16px;font-weight:800;font-size:17px;color:#4a2d82;' +
      'list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.af-how>summary::-webkit-details-marker{display:none}',
    '.af-how>summary::after{content:"▾";font-size:15px;color:#7c5cbf}',
    '.af-how[open]>summary::after{content:"▴"}',
    '.af-how .teacher-box{margin:0!important;border:none!important;border-radius:0!important;background:transparent!important}',
    '.af-how .teacher-box h2{display:none!important}',
    '.af-letters-row{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0 10px}',
    '.af-letters-row button{flex:1 1 140px;min-height:48px;font-size:16px;font-weight:800;border-radius:14px;cursor:pointer}',
    /* סרגל התחלה קבוע בתחתית מסך ההכנה בלבד (בתוך #setupScreen, נעלם איתו) */
    '.af-start-bar{position:fixed;inset-inline:0;bottom:0;z-index:60;background:rgba(255,255,255,.96);' +
      'backdrop-filter:blur(6px);border-top:2px solid #e5ddf5;padding:10px 14px calc(10px + env(safe-area-inset-bottom));' +
      'box-sizing:border-box}',
    '.af-start-inner{max-width:760px;margin:0 auto}',
    '.af-start-bar #startBtn{width:100%;min-height:56px;font-size:20px;font-weight:800}',
    '.af-start-bar .status{margin:0 0 8px}',
    '.af-start-bar .status:empty{display:none}',
    '#setupScreen .card{padding-bottom:110px!important}',
    '@media print{.af-start-bar{display:none!important}}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);

  /* 1. הוראות מקופלות "איך זה עובד?" */
  function foldInstructions() {
    var box = $('.teacher-box');
    if (!box || box.dataset.afFolded) return;
    box.dataset.afFolded = '1';
    var details = document.createElement('details');
    details.className = 'af-how';
    var summary = document.createElement('summary');
    summary.textContent = 'איך זה עובד?';
    box.parentNode.insertBefore(details, box);
    details.appendChild(summary);
    details.appendChild(box); /* מזיזים את ההוראות המקוריות כמו שהן */
  }

  /* 2. בחר הכול / נקי הכול לאותיות, מעל הרשת */
  function letterButtons() {
    var all = $('#lettersAll');
    var none = $('#lettersNone');
    var chips = $('#letterChips');
    if (!all || !none || !chips) return;
    if (txt(all) !== 'בחר הכול') all.textContent = 'בחר הכול';
    if (txt(none) !== 'נקי הכול') none.textContent = 'נקי הכול';
    var row = all.parentNode;
    if (!row || row.parentNode !== chips.parentNode) return;
    if (row && !row.classList.contains('af-letters-row')) {
      row.classList.add('af-letters-row');
      /* מעל רשת האותיות, כדי שלא צריך לגלול את כל הרשת כדי להגיע אליהם */
      chips.parentNode.insertBefore(row, chips);
    }
  }

  /* 3. כפתור התחלה נגיש בלי גלילה ארוכה */
  function stickyStart() {
    var setup = $('#setupScreen');
    var start = $('#startBtn');
    if (!setup || !start || $('.af-start-bar', setup)) return;
    var bar = document.createElement('div');
    bar.className = 'af-start-bar';
    var inner = document.createElement('div');
    inner.className = 'af-start-inner';
    bar.appendChild(inner);
    var warn = $('#setupWarn');
    if (warn) inner.appendChild(warn);   /* אזהרת הכנה נשארת צמודה לכפתור */
    inner.appendChild(start);             /* אותו כפתור, אותו מטפל לחיצה */
    setup.appendChild(bar);
  }

  function runAll() {
    safe('fold-instructions', foldInstructions);
    safe('letter-buttons', letterButtons);
    safe('sticky-start', stickyStart);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAll);
  } else {
    runAll();
  }
  /* למקרה שהעמוד מרנדר את מסך ההכנה מאוחר */
  [300, 1000].forEach(function (ms) { setTimeout(runAll, ms); });
})();
