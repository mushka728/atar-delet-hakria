(function(){
var OLD='פעילויות אינטראקטיביות';
function style(){
if(document.getElementById('rg-style'))return;
var s=document.createElement('style');s.id='rg-style';
s.textContent=
'.rg-container{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;gap:10px!important;width:100%!important;max-width:780px;margin:0 auto!important;box-sizing:border-box;overflow:hidden}'+
'.rg-container>*{position:relative!important;flex:1 1 0!important;width:auto!important;max-width:none!important;min-width:0!important;height:auto!important;min-height:0!important;aspect-ratio:1/1;margin:0!important;box-sizing:border-box!important}'+
'.rg-container>*>button:not(.rg-eye),.rg-container>button:not(.rg-eye),.rg-container>a{width:100%!important;height:100%!important;min-height:0!important;margin:0!important;padding:12px 8px!important;box-sizing:border-box!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:6px;text-align:center!important;font-family:inherit!important;font-weight:800!important;text-decoration:none!important;overflow:hidden!important}'+
'.rg-icon{font-size:34px;line-height:1;display:block}'+
'.rg-title{font-weight:800!important;font-size:clamp(15px,4.6vw,22px)!important;line-height:1.2!important;display:block;font-family:inherit!important}'+
'.rg-desc{font-weight:600!important;font-size:clamp(11px,3.3vw,15px)!important;line-height:1.25!important;display:block;font-family:inherit!important;opacity:.85}'+
'.rg-badge{font-weight:700!important;font-size:12px!important;background:rgba(255,255,255,.65);border-radius:999px;padding:2px 10px;display:inline-block;font-family:inherit!important}'+
'.rg-container .rg-eye{position:absolute!important;top:6px;inset-inline-end:6px;z-index:5;width:auto!important;height:auto!important;flex:none!important}'+
'@media(max-width:640px){.rg-container{gap:8px!important}.rg-icon{font-size:24px}.rg-desc{display:none!important}.rg-title{font-size:15px!important}.rg-badge{font-size:11px!important}}';
document.head.appendChild(s);}
function rebuild(el,icon,title,desc,badge){
if(!el||el.querySelector('.rg-title'))return;
el.dataset.rgDone=title;
el.innerHTML='<span class="rg-icon">'+icon+'</span><strong class="rg-title">'+title+'</strong><small class="rg-desc">'+desc+'</small>'+(badge?'<span class="rg-badge">'+badge+'</span>':'');}
function badgeOf(el){var m=(el.textContent||'').match(/\d+\s*קישור[^\d]*/);return m?m[0].trim():'';}
function apply(){
style();
var hs=[].slice.call(document.querySelectorAll('h1,h2,h3'));
var heading=hs.filter(function(h){var t=h.textContent.trim();return t===OLD||t==='קריאה, כללי';})[0];
var bs=[].slice.call(document.querySelectorAll('button'));
var card=bs.filter(function(b){return b.textContent.indexOf(OLD)!==-1;})[0];
if(!heading||!card||!card.parentElement)return;
if(heading.textContent.trim()===OLD)heading.textContent='קריאה, כללי';
var region=heading;while(region.parentElement&&!region.contains(card))region=region.parentElement;
var tests=[].slice.call(region.querySelectorAll('button,a')).filter(function(b){var t=(b.textContent||'').replace(/\s+/g,' ').trim();return t.indexOf('מבדקים')!==-1&&t.length<90&&b.id!=='reading-by-days';})[0];
var container=null;
if(tests){var el=card;while(el.parentElement&&el.parentElement!==region.parentElement){if(el.parentElement.contains(tests)&&el.parentElement.children.length<=6){container=el.parentElement;break;}el=el.parentElement;}}
if(!container)container=[].slice.call(region.children).filter(function(c){return c.contains(card)&&!c.contains(heading);})[0]||card.parentElement.parentElement;
if(!container||container===document.body)return;
container.classList.add('rg-container');
[].slice.call(container.querySelectorAll('button')).forEach(function(b){if((b.textContent||'').indexOf('באתר הכללי')!==-1)b.classList.add('rg-eye');});
var cardBadge=badgeOf(card)||'7 קישורים';
var testsBadge=tests?badgeOf(tests):'';
rebuild(card,'🎮',OLD,'קישורים לפעילויות ולמשחקים',cardBadge);
if(tests)rebuild(tests,'📝','מבדקים','מבדקי קריאה',testsBadge);
var link=document.getElementById('reading-by-days');
if(!link){link=document.createElement('a');link.id='reading-by-days';link.href='/api/game/reading-generator';link.target='_blank';link.rel='noopener';link.className=card.className;
var testsItem=tests?[].slice.call(container.children).filter(function(c){return c.contains(tests);})[0]:null;
if(testsItem)container.insertBefore(link,testsItem);else container.appendChild(link);}
rebuild(link,'📅','תרגול קריאה לפי ימים','מחולל דף תרגול שבועי להדפסה','');}
function start(){apply();new MutationObserver(function(){apply();}).observe(document.documentElement,{childList:true,subtree:true});setInterval(apply,1000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
