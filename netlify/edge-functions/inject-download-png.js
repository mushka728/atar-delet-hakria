// Load helper scripts on the home page. index.html is a single very large
// file, so the script tags are added here instead of editing that file.
// NOTE: the tags go before the LAST </body> in the file, because earlier
// ones occur inside the page's own print templates.
//
// Also adds a small, prominent "back to home" button whenever something is
// open on the site (category window, file/image viewer, game, worksheet
// generator or any other inner window), so visitors arriving from a shared
// category link (?cat=...) can always reach the home page in one click.
// On pages under /games/ (including the worksheet generator) only the home
// button is injected; the other helpers stay home-page only.
const HOME_BUTTON = `<script>if(location.pathname.indexOf('/api/game/')===0){['/active-pupil.js?v=20261226c'].concat(location.pathname==='/api/game/assessment'?['/assessment-fixes.js?v=20261226c']:[]).forEach(function(u){var t=document.createElement('script');t.src=u;t.defer=true;document.head.appendChild(t);});var _s=document.createElement('script');_s.src='/personal-bridge.js?v=3';_s.defer=true;document.head.appendChild(_s);}</script><script>
(function () {
  if (window.__deletHomeBtn) return;
  window.__deletHomeBtn = 1;
  var a = document.createElement('a');
  a.id = 'delet-home-btn';
  a.href = '/';
  a.textContent = '\uD83C\uDFE0 \u05D7\u05D6\u05E8\u05D4 \u05DC\u05E2\u05DE\u05D5\u05D3 \u05D4\u05E8\u05D0\u05E9\u05D9';
  a.setAttribute('aria-label', a.textContent);
  a.title = a.textContent;
  a.style.cssText = 'position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));' +
    'z-index:2147483000;display:none;align-items:center;justify-content:center;gap:6px;' +
    'background:#6d28d9;color:#fff;font:700 15px/1.2 system-ui,Arial,sans-serif;' +
    'padding:11px 16px;min-height:44px;box-sizing:border-box;border:2px solid #fff;' +
    'border-radius:999px;box-shadow:0 4px 16px rgba(0,0,0,.35);text-decoration:none;' +
    'direction:rtl;cursor:pointer;-webkit-tap-highlight-color:transparent';
  a.onmouseenter = function () { a.style.background = '#5b21b6'; };
  a.onmouseleave = function () { a.style.background = '#6d28d9'; };
  a.addEventListener('pointerdown', function () { a.style.transform = 'scale(.96)'; a.style.opacity = '.85'; });
  a.addEventListener('click', function (e) {
    var p = location.pathname;
    if (p !== '/' && p !== '/index.html') { a.textContent = a.textContent + ' \u2026'; return; }
    e.preventDefault();
    a.style.display = 'none';
    try {
      var guard = 0;
      while (guard++ < 8) {
        var btns = [].slice.call(document.querySelectorAll('button,a,[role=button]')).filter(function (b) {
          if (b === a || !vis(b)) return false;
          var t = (b.textContent || '').trim();
          var lab = (b.getAttribute('aria-label') || '') + ' ' + (b.title || '');
          var closeTxt = '\u05E1\u05D2\u05D9\u05E8\u05D4';
          if (!(t === '\u2715' || t === '\u00D7' || t === closeTxt || t.indexOf(closeTxt) === 0 || /close/i.test(lab) || lab.indexOf(closeTxt) >= 0)) return false;
          var n = b;
          while (n && n !== document.body) { if (getComputedStyle(n).position === 'fixed') return true; n = n.parentElement; }
          return false;
        });
        if (!btns.length) break;
        btns[btns.length - 1].click();
      }
    } catch (err) {}
    try {
      [].slice.call(document.querySelectorAll('body *')).forEach(function (el) {
        if (el === a) return;
        var s = getComputedStyle(el);
        if (s.position === 'fixed' && vis(el)) {
          var r = el.getBoundingClientRect();
          if (r.width > innerWidth * 0.7 && r.height > innerHeight * 0.5) el.style.display = 'none';
        }
      });
    } catch (err) {}
    try {
      var u = new URL(location.href);
      u.searchParams.delete('cat');
      history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
    } catch (err) {}
    document.documentElement.style.overflow = '';
    if (document.body) document.body.style.overflow = '';
    window.scrollTo(0, 0);
  });
  if (location.pathname !== '/' && location.pathname !== '/index.html') {
    try {
      var pf = document.createElement('link');
      pf.rel = 'prefetch'; pf.href = '/';
      document.head.appendChild(pf);
      var sr = document.createElement('script');
      sr.type = 'speculationrules';
      sr.textContent = JSON.stringify({ prerender: [{ source: 'list', urls: ['/'], eagerness: 'moderate' }] });
      document.head.appendChild(sr);
    } catch (err) {}
  }
  var st = document.createElement('style');
  st.textContent = '@media print{#delet-home-btn{display:none !important}}';
  (document.head || document.documentElement).appendChild(st);
  function vis(el) {
    if (!el || el === a) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return false;
    var s = getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0;
  }
  function isOpen() {
    var p = location.pathname;
    if (p !== '/' && p !== '/index.html') return true;
    try {
      if (new URLSearchParams(location.search).has('cat')) return true;
    } catch (e) {}
    if ((document.body && document.body.style.overflow === 'hidden') ||
        document.documentElement.style.overflow === 'hidden') return true;
    var els = document.querySelectorAll('[role="dialog"],[aria-modal="true"],' +
      '[class*="modal" i],[class*="lightbox" i],[class*="overlay" i],' +
      '[class*="popup" i],[class*="viewer" i]');
    for (var i = 0; i < els.length; i++) {
      if (!vis(els[i])) continue;
      var r = els[i].getBoundingClientRect();
      if (r.width > 220 && r.height > 160) return true;
    }
    var btns = document.querySelectorAll('button,[role="button"]');
    for (var j = 0; j < btns.length; j++) {
      var b = btns[j];
      var label = b.getAttribute('aria-label') || '';
      var txt = (b.textContent || '').trim();
      var isClose = label.indexOf('\u05E1\u05D2\u05D9\u05E8\u05D4') !== -1 ||
        txt === '\u2715' || txt === '\u00D7' || txt === '\u2716';
      if (!isClose || !vis(b)) continue;
      var n = b;
      for (var k = 0; k < 8 && n; k++) {
        if (getComputedStyle(n).position === 'fixed') return true;
        n = n.parentElement;
      }
    }
    return false;
  }
  var queued = false;
  function upd() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      if (!document.body) return;
      if (!a.isConnected) document.body.appendChild(a);
      var want = isOpen() ? 'inline-flex' : 'none';
      if (a.style.display !== want) a.style.display = want;
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', upd);
  } else {
    upd();
  }
  new MutationObserver(upd).observe(document.documentElement, {
    childList: true, subtree: true, attributes: true,
    attributeFilter: ['class', 'style', 'hidden']
  });
  setInterval(upd, 700);
  window.addEventListener('popstate', upd);
})();
<\/script>`;

export default async (request, context) => {   const _p = new URL(request.url).pathname;   const _games = {'/games/assessment.html':'/api/game/assessment','/games/alef.html':'/api/game/alef','/games/reading-generator.html':'/api/game/reading-generator'};   if (_games[_p]) return Response.redirect(new URL(_games[_p], request.url), 302);
  const response = await context.next();
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html')) return response;
  let html = await response.text();
  if (html.includes('delet-home-btn')) {
    return new Response(html, { status: response.status, headers: response.headers });
  }
  const pathname = new URL(request.url).pathname;
  const isHome = pathname === '/' || pathname === '/index.html';
  const tag = isHome
    ? '<script src="/visibility.js?v=4" defer></script><script src="/personal.js?v=5" defer></script><script src="/download-png.js?v=4" defer></script>' +
      '<script src="/reading-general.js?v=21" defer></script>' +
      '<script src="/share-file.js?v=4" defer></script>' +
      '<script src="/contact-admin.js?v=20261226c" defer></script>' +
      '<script src="/share-category.js?v=6" defer></script>' + '<script src="/pyramid-stories.js?v=3" defer></script>' + '<script src="/site-fixes.js?v=20261226c" defer></script>' + '<script src="/active-pupil.js?v=20261226c" defer></script>' +
      HOME_BUTTON
    : HOME_BUTTON;
  const at = html.lastIndexOf('</body>');
  html = at === -1 ? html + tag : html.slice(0, at) + tag + html.slice(at);
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(html, { status: response.status, headers });
};

export const config = { path: ['/', '/index.html', '/games/*', '/api/game/*'] };
