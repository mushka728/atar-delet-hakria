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
    heading.textContent = 'קריאה, כללי';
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
    wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:16px;align-items:stretch';
    card.parentNode.insertBefore(wrap, card);
    card.style.flex = '1 1 260px';
    link.style.flex = '1 1 260px';
    wrap.appendChild(card);
    wrap.appendChild(link);
    applying = false;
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
