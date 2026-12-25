(function () {
  var OLD = 'פעילויות אינטראקטיביות';
  var applying = false;
  function injectStyle() {
    if (document.getElementById('reading-general-style')) return;
    var s = document.createElement('style');
    s.id = 'reading-general-style';
    s.textContent =
      '#reading-general-wrap{display:grid;gap:12px;width:100%;max-width:780px;margin:0 auto;box-sizing:border-box;grid-column:1/-1}' +
      '#reading-general-wrap>*{position:relative!important;width:100%!important;max-width:none!important;min-width:0!important;height:100%!important;min-height:0!important;aspect-ratio:1/1;margin:0!important;box-sizing:border-box!important}' +
      '#reading-general-wrap>*>button:not(.rg-eye),#reading-general-wrap>*>a{width:100%!important;height:100%!important;min-height:0!important;margin:0!important;padding:14px 10px!important;box-sizing:border-box!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;text-align:center!important;font-family:inherit!important;font-weight:800!important;font-size:clamp(15px,4.6vw,22px)!important;line-height:1.25!important;text-decoration:none!important}' +
      '#reading-general-wrap{grid-template-columns:repeat(3,minmax(0,1fr))}' + '#reading-general-wrap>*{grid-column:auto!important;grid-row:auto!important}' + '#reading-general-wrap>*>button:not(.rg-eye),#reading-general-wrap>*>a{overflow:hidden!important;gap:6px}' + '#reading-general-wrap>*>button:not(.rg-eye)>*,#reading-general-wrap>*>a>*{position:static!important;max-width:100%!important;min-width:0!important;text-align:center!important;overflow-wrap:break-word;font-family:inherit!important}' + '#reading-general-wrap strong{font-weight:800!important;font-size:clamp(15px,4.6vw,22px)!important;line-height:1.2!important;display:block}' + '#reading-general-wrap small{font-weight:600!important;font-size:clamp(11px,3.3vw,15px)!important;line-height:1.25!important;display:block}' +
      '#reading-general-wrap .rg-eye{position:absolute!important;top:6px;inset-inline-end:6px;z-index:5;width:auto!important;height:auto!important;aspect-ratio:auto!important}' +
      '@media(max-width:640px){#reading-general-wrap{gap:8px}#reading-general-wrap>*>button:not(.rg-eye),#reading-general-wrap>*>a{padding:10px 6px!important}}';
    document.head.appendChild(s);
  }
  function findTestsCard() {
    var buttons = Array.prototype.slice.call(document.querySelectorAll('button,a'));
    return buttons.filter(function (b) {
      var t = (b.textContent || '').replace(/\s+/g, ' ').trim();
      return t.indexOf('מבדקים') !== -1 && t.length < 90 && b.id !== 'reading-by-days';
    })[0];
  }
  function adjust() {
    var wrap = document.getElementById('reading-general-wrap');
    if (!wrap) return;
    var tests = findTestsCard();
    if (tests && !wrap.contains(tests)) {
      var item = tests.parentElement;
      wrap.appendChild(item && item.children.length <= 4 ? item : tests);
    }
    Array.prototype.slice.call(wrap.querySelectorAll('button')).forEach(function (b) {
      if ((b.textContent || '').indexOf('באתר הכללי') !== -1) {
        b.classList.add('rg-eye');
        if (b.parentNode === wrap && b.previousElementSibling) b.previousElementSibling.appendChild(b);
      }
    });
    var visible = Array.prototype.slice.call(wrap.children).filter(function (el) {
      return !el.classList.contains('rg-eye') && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
    }).length;
    if (visible > 0) wrap.style.setProperty('grid-template-columns','repeat(' + visible + ',minmax(0,1fr))','important');
  }
  function apply() {
    if (applying) return;
    var existing=document.getElementById('reading-by-days');var existingWrap=document.getElementById('reading-general-wrap');if(existing&&existingWrap&&existingWrap.contains(existing)&&existingWrap.children.length>=3){adjust();return;}if(existing)existing.remove();if(existingWrap)existingWrap.remove();
    var headings = Array.prototype.slice.call(document.querySelectorAll('h1,h2,h3'));
    var heading = headings.filter(function (h) { var t=h.textContent.trim();return t===OLD||t==='קריאה, כללי'; })[0];
    var buttons = Array.prototype.slice.call(document.querySelectorAll('button'));
    var card = buttons.filter(function (b) {
      return b.textContent.indexOf(OLD) !== -1 && b.textContent.indexOf('קישורים לפעילויות') !== -1;
    })[0];
    if (!heading || !card || !card.parentElement || !card.parentElement.parentElement) return;
    applying = true; setTimeout(function(){applying=false;},50);
    injectStyle();
    heading.textContent = 'קריאה, כללי';
    heading.id = 'reading-general-heading';
    var item = card.parentElement;
    var container = item.parentElement;
    var link = document.createElement('a');
    link.id = 'reading-by-days';
    link.href = '/api/game/reading-generator';
    link.target = '_blank';
    link.rel = 'noopener';
    link.className = card.className;
    link.innerHTML = card.innerHTML
      .replace(OLD, 'תרגול קריאה לפי ימים')
      .replace('קישורים לפעילויות ולמשחקים', 'מחולל דף תרגול שבועי להדפסה')
      .replace('7 קישורים', '').replace('🎮', '📅');
    var linkItem = document.createElement('div');
    linkItem.className = item.className;
    linkItem.appendChild(link);
    var wrap = document.createElement('div');
    wrap.id = 'reading-general-wrap';
    container.insertBefore(wrap, item);
    wrap.appendChild(item);
    wrap.appendChild(linkItem);
    var tests = findTestsCard();
    if (tests && !wrap.contains(tests)) {
      var testsItem = tests.parentElement;
      wrap.appendChild(testsItem && testsItem.children.length <= 4 ? testsItem : tests);
    }
    adjust();
    applying = false;
  }
  function start() { applying=false;
    apply();
    new MutationObserver(function () { apply(); }).observe(document.documentElement, { childList: true, subtree: true });
    setInterval(apply, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
