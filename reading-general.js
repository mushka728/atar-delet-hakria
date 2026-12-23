(function () {
  var OLD = 'פעילויות אינטראקטיביות';
  var applying = false;
  function apply() {
    if (applying) return;
    if (document.getElementById('reading-by-days')) return;
    var headings = Array.prototype.slice.call(document.querySelectorAll('h1,h2,h3'));
    var heading = headings.filter(function (h) { return h.textContent.trim() === OLD; })[0];
    var buttons = Array.prototype.slice.call(document.querySelectorAll('button'));
    var card = buttons.filter(function (b) {
      return b.textContent.indexOf(OLD) !== -1 && b.textContent.indexOf('קישורים לפעילויות') !== -1;
    })[0];
    if (!heading || !card || !card.parentNode) return;
    applying = true;
    heading.textContent = 'קריאה, כללי'; heading.id = 'reading-general-heading'; heading.style.borderBottom = 'none'; var scope = heading.closest('section') || heading.parentNode; if (scope) { Array.prototype.forEach.call(scope.querySelectorAll('hr,p,div'), function (n) { var t = n.textContent.trim(); if (n.tagName === 'HR' || t.indexOf('לחצי לפתיחת משחקים') === 0) n.style.display = 'none'; }); } var st = document.createElement('style'); st.textContent = '#reading-general-heading::after{display:none!important;border:none!important}'; document.head.appendChild(st);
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
    link.style.textDecoration = 'none';
    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-wrap:nowrap;gap:8px;align-items:stretch;width:100%;box-sizing:border-box';
    card.parentNode.insertBefore(wrap, card);
    card.style.cssText += ';flex:1 1 0;padding:12px 8px;margin:0;box-sizing:border-box;min-width:0;width:auto';
    link.style.cssText += ';flex:1 1 0;padding:12px 8px;margin:0;box-sizing:border-box;min-width:0;width:auto';
    wrap.appendChild(card);
    wrap.appendChild(link); [card, link].forEach(function (el) { Array.prototype.slice.call(el.querySelectorAll('*')).forEach(function (n) { var t = n.textContent.trim(); if (t === 'קישורים לפעילויות ולמשחקים' || t === 'מחולל דף תרגול שבועי להדפסה') n.remove(); }); });
    [card, link].forEach(function (el) { el.style.flexDirection = 'column'; el.style.alignItems = 'center'; el.style.textAlign = 'center'; el.style.gap = '6px'; Array.prototype.forEach.call(el.querySelectorAll('*'), function (n) { n.style.whiteSpace = 'normal'; n.style.flexDirection = 'column'; if (n.children.length) n.style.display = 'flex'; n.style.alignItems = 'center'; n.style.textAlign = 'center'; n.style.minWidth = '0'; n.style.fontSize = '13px'; n.style.lineHeight = '1.25'; if (/^(\d+ קישורים|קישור \d+)$/.test(n.textContent.trim())) n.style.display = 'none'; n.style.overflow = 'visible'; n.style.webkitLineClamp = 'unset'; n.style.maxHeight = 'none'; n.style.textOverflow = 'clip'; n.style.height = 'auto'; if (n.textContent.trim().length <= 3 && (n.textContent.indexOf('🎮') !== -1 || n.textContent.indexOf('📅') !== -1)) { n.style.width = '44px'; n.style.height = '44px'; n.style.minWidth = '44px'; n.style.fontSize = '20px'; n.style.flex = '0 0 44px'; } }); }); applying = false;
  }
  function start() {
    apply();
    var tries = 0;
    var timer = setInterval(function () {
      apply();
      if (++tries > 60) clearInterval(timer);
    }, 500);
    if (window.MutationObserver && document.body) {
      new MutationObserver(function () { apply(); }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
