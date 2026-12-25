(function(){
var OLD='פעילויות אינטראקטיביות';
function style(){
if(document.getElementById('rg-style'))return;
var s=document.createElement('style');s.id='rg-style';
s.textContent=
'.rg-container{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:10px!important;width:100%!important;max-width:780px;margin:0 auto!important;box-sizing:border-box}'+
'.rg-container>*{position:relative!important;width:100%!important;max-width:none!important;min-width:0!important;height:100%!important;min-height:0!important;aspect-ratio:1/1;margin:0!important;box-sizing:border-box!important;grid-column:auto!important;grid-row:auto!important}'+
'.rg-container>*>button:not(.rg-eye),.rg-container>a{width:100%!important;height:100%!important;min-height:0!important;margin:0!important;padding:12px 8px!important;box-sizing:border-box!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:6px;text-align:center!important;font-family:inherit!important;font-weight:800!important;font-size:clamp(15px,4.6vw,22px)!important;line-height:1.25!important;text-decoration:none!important;overflow:hidden!important}'+
'.rg-container>*>button:not(.rg-eye)>*,.rg-container>a>*{position:static!important;max-width:100%!important;min-width:0!important;text-align:center!important;overflow-wrap:break-word;font-family:inherit!important}'+
'.rg-container strong{font-weight:800!important;font-size:clamp(15px,4.6vw,22px)!important;line-height:1.2!important;display:block}'+
'.rg-container small{font-weight:600!important;font-size:clamp(11px,3.3vw,15px)!important;line-height:1.25!important;display:block}'+
'.rg-container .rg-eye{position:absolute!important;top:6px;inset-inline-end:6px;z-index:5;width:auto!important;height:auto!important}'+
'@media(max-width:640px){.rg-container{gap:8px!important}}';
document.head.appendChild(s);}
function testsCard(){
var bs=[].slice.call(document.querySelectorAll('button,a'));
return bs.filter(function(b){var t=(b.textContent||'').replace(/\s+/g,' ').trim();return t.indexOf('מבדקים')!==-1&&t.length<90&&b.id!=='reading-by-days';})[0];}
function apply(){
style();
var hs=[].slice.call(document.querySelectorAll('h1,h2,h3'));
var heading=hs.filter(function(h){var t=h.textContent.trim();return t===OLD||t==='קריאה, כללי';})[0];
var bs=[].slice.call(document.querySelectorAll('button'));
var card=bs.filter(function(b){return b.textContent.indexOf(OLD)!==-1&&b.textContent.indexOf('קישורים לפעילויות')!==-1;})[0];
if(!heading||!card||!card.parentElement||!card.parentElement.parentElement)return;
if(heading.textContent.trim()===OLD)heading.textContent='קריאה, כללי';
var tests0=testsCard();var el=card;while(el.parentElement&&!(tests0&&el.parentElement.contains(tests0)&&el.parentElement.children.length<=5)&&el.parentElement!==document.body)el=el.parentElement;var container=el.parentElement||card.parentElement.parentElement;
container.classList.add('rg-container');
[].slice.call(container.querySelectorAll('button')).forEach(function(b){if((b.textContent||'').indexOf('באתר הכללי')!==-1)b.classList.add('rg-eye');});
if(!document.getElementById('reading-by-days')){
var link=document.createElement('a');
link.id='reading-by-days';link.href='/api/game/reading-generator';link.target='_blank';link.rel='noopener';link.className=card.className;
link.innerHTML=card.innerHTML.replace(OLD,'תרגול קריאה לפי ימים').replace('קישורים לפעילויות ולמשחקים','מחולל דף תרגול שבועי להדפסה').replace('7 קישורים','').replace('🎮','📅');
var tests=testsCard();
var testsItem=tests?[].slice.call(container.children).filter(function(c){return c.contains(tests);})[0]:null;
if(testsItem)container.insertBefore(link,testsItem);else container.appendChild(link);}
var visible=[].slice.call(container.children).filter(function(el){return getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden';}).length;
if(visible>0)container.style.setProperty('grid-template-columns','repeat('+visible+',minmax(0,1fr))','important');}
function start(){apply();new MutationObserver(function(){apply();}).observe(document.documentElement,{childList:true,subtree:true});setInterval(apply,1000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
