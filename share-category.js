// שיתוף קישור לכל קטגוריה + קישור עמוק (?cat=...)
(function(){
'use strict';
if(window.__shareCategoryInstalled)return;window.__shareCategoryInstalled=true;
var VOWELS=['קמץ ופתח','צירי וסגול','חיריק','חולם','שורוק וקובוץ','שווא','קמץ פתח','צירה סגול','שורוק קובוץ'];
function norm(s){return (s||'').replace(/[\u200f\u200e]/g,'').replace(/[,،]/g,' ').replace(/\s+/g,' ').trim();}
function catForHeading(t){
 t=norm(t).replace(/^[^\u0590-\u05FF]+/,'');
 if(t==='קריאה כללי')return['reading-general','קריאה כללי'];
 if(t==='תנועות וניקוד')return['vowels','תנועות וניקוד'];
 if(t==='אותיות האלף-בית'||t==='אותיות')return['letters','אותיות'];
 if(t==='פעילויות אינטראקטיביות')return['interactive','פעילויות אינטראקטיביות'];
 if(t==='תרגול קריאה לפי ימים')return['generator','תרגול קריאה לפי ימים']; if(t==='סיפורי פירמידה')return['pyramid','סיפורי פירמידה'];
 var m=t.match(/^ה?אות\s+(\S+)$/);if(m)return['letter-'+m[1],'אות '+m[1]];
 for(var i=0;i<VOWELS.length;i++){if(t===VOWELS[i])return['vowel-'+VOWELS[i],VOWELS[i]];}
 return null;
}
function urlFor(cat){return location.origin+'/?cat='+encodeURIComponent(cat);}
function toast(msg){var d=document.createElement('div');d.textContent=msg;d.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#2d2a26;color:#fff;padding:10px 20px;border-radius:10px;z-index:99999;font-family:inherit;font-size:15px;box-shadow:0 4px 16px rgba(0,0,0,.3)';document.body.appendChild(d);setTimeout(function(){d.remove();},2600);}
function closeMenu(){var m=document.getElementById('share-cat-menu');if(m)m.remove();}
function openMenu(label,url,text){
 closeMenu();
 var menu=document.createElement('div');menu.id='share-cat-menu';menu.dir='rtl';
 menu.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px';
 var box=document.createElement('div');
 box.style.cssText='background:#fff;border-radius:16px;padding:22px;max-width:340px;width:100%;text-align:center;font-family:inherit;box-shadow:0 10px 40px rgba(0,0,0,.25)';
 var h=document.createElement('div');h.textContent='🔗 שיתוף: '+label;h.style.cssText='font-size:18px;font-weight:700;margin-bottom:6px;color:#2d2a26';box.appendChild(h);
 var p=document.createElement('div');p.textContent='הקישור נפתח למי שיש גישה לאתר';p.style.cssText='font-size:13px;color:#777;margin-bottom:16px';box.appendChild(p);
 function item(txt,bg,fn){var b=document.createElement('button');b.type='button';b.textContent=txt;b.style.cssText='display:block;width:100%;margin:8px 0;padding:12px;border:none;border-radius:10px;background:'+bg+';color:#fff;font-size:16px;font-weight:600;cursor:pointer;font-family:inherit';b.onclick=fn;box.appendChild(b);}
 item('💬 וואטסאפ','#25D366',function(){window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank');closeMenu();});
 item('✉️ מייל','#5b7fa6',function(){location.href='mailto:?subject='+encodeURIComponent(label+' — דלת הקריאה')+'&body='+encodeURIComponent(text);closeMenu();});
 item('📋 העתקת קישור','#b06a3b',function(){closeMenu();if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(function(){toast('הקישור הועתק ✓');},function(){prompt('העתיקי את הקישור:',url);});}else prompt('העתיקי את הקישור:',url);});
 var c=document.createElement('button');c.type='button';c.textContent='ביטול';c.style.cssText='background:none;border:none;color:#888;font-size:15px;cursor:pointer;margin-top:6px;font-family:inherit';c.onclick=closeMenu;box.appendChild(c);
 menu.appendChild(box);menu.onclick=function(e){if(e.target===menu)closeMenu();};
 document.body.appendChild(menu);
}
function share(label,cat){ try{if(window.countSiteEvent)window.countSiteEvent('share',{id:'cat_'+cat,title:label});}catch(e){}
 var url=urlFor(cat);
 var text=label+' באתר דלת הקריאה: '+url+' (הקישור נפתח למי שיש גישה לאתר)';
 var isMobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.maxTouchPoints>0&&window.innerWidth<900);
 if(isMobile&&navigator.share){navigator.share({title:label+' — דלת הקריאה',text:text,url:url}).catch(function(){});}
 else openMenu(label,url,text);
}
function bindBtn(b,label,cat){
 b.setAttribute('aria-label','שיתוף קישור לקטגוריה '+label);b.title='שיתוף קישור לקטגוריה '+label;
 b.onclick=function(e){e.preventDefault();e.stopPropagation();share(label,cat);};
}
function makeBtn(label,cat){
 var b=document.createElement('button');b.type='button';b.className='share-cat-btn';b.textContent='🔗 שיתוף';
 b.style.cssText='display:inline-flex;align-items:center;align-self:center;gap:4px;margin-inline-start:10px;padding:4px 10px;border:1.5px solid #d8a05a;border-radius:999px;background:#fff8ee;color:#8a5a1e;font-size:13.5px;font-weight:700;cursor:pointer;font-family:inherit;vertical-align:middle;white-space:nowrap';
 bindBtn(b,label,cat);return b;
}
function addAfter(el,label,cat){
 if(!el)return;
 var next=el.nextElementSibling;
 if(next&&next.classList&&next.classList.contains('share-cat-btn')){if(el.dataset.shareCatAdded!==cat){el.dataset.shareCatAdded=cat;bindBtn(next,label,cat);}return;}
 el.dataset.shareCatAdded=cat;
 el.insertAdjacentElement('afterend',makeBtn(label,cat));
}
/* שיתוף רק בתוך הקטגוריה: כותרת פנימית (h3) או כותרת בתוך חלון צף; לא ליד כותרות דף הבית */ function insideCategory(h){if(h.tagName==='H3')return true;if(h.tagName!=='H2')return false;var el=h.parentElement;while(el){try{if(getComputedStyle(el).position==='fixed')return true;}catch(e){}el=el.parentElement;}return false;} function scan(){document.querySelectorAll('.share-cat-btn').forEach(function(b){var p=b.previousElementSibling;if(!p||!insideCategory(p))b.remove();});
 var heads=document.querySelectorAll('h2,h3');
 heads.forEach(function(h){if(!insideCategory(h))return;var c=catForHeading(h.textContent);if(c)addAfter(h,c[1],c[0]);});
                                                                                                                                                                                                                                                                                                                                                   }
function visible(el){return !!(el&&el.getClientRects&&el.getClientRects().length);}
function loginShowing(){
 var els=document.querySelectorAll('h1,h2,h3,div,p');
 for(var i=0;i<els.length;i++){var t=norm(els[i].textContent);if((t==='כניסה לאתר'||t.indexOf('הזיני קוד גישה')===0)&&visible(els[i]))return true;}
 return false;
}
function findHeading(cat){
 var heads=document.querySelectorAll('h2,h3');
 for(var i=0;i<heads.length;i++){var c=catForHeading(heads[i].textContent);if(c&&c[0]===cat&&visible(heads[i]))return heads[i];}
 return null;
}
function findClickable(cat){
 var els=document.querySelectorAll('button,a');
 for(var i=0;i<els.length;i++){
  var el=els[i];if(el.classList.contains('share-cat-btn')||!visible(el))continue;
  var t=norm(el.textContent),aria=norm(el.getAttribute&&el.getAttribute('aria-label'));
  if(cat==='interactive'&&t.indexOf('פעילויות אינטראקטיביות')!==-1)return el;
  if(cat.indexOf('letter-')===0){var L=cat.slice(7);if(aria==='האות '+L||t===L||t.indexOf(L+' ')===0)return el;}
  if(cat.indexOf('vowel-')===0){var V=cat.slice(6);if(t.indexOf(V)!==-1)return el;}
 }
 return null;
}
function openDeepLink(){
 var cat=new URLSearchParams(location.search).get('cat');if(!cat||cat==='pyramid'||cat==='weekly')return;
 var tries=0;
 var iv=setInterval(function(){
  tries++;if(tries>200){clearInterval(iv);return;}
  if(loginShowing())return;
  if(cat==='generator'){clearInterval(iv);location.href='/api/game/reading-generator';return;}
  if(cat==='letters'||cat==='vowels'||cat==='reading-general'){
   var h=findHeading(cat);if(h){h.scrollIntoView({behavior:'smooth',block:'start'});clearInterval(iv);}return;
  }
  var el=findClickable(cat);if(el){el.scrollIntoView({block:'center'});el.click();clearInterval(iv);}
 },600);
}
function init(){
 scan();openDeepLink();
 var pending=false;
 new MutationObserver(function(){if(pending)return;pending=true;setTimeout(function(){pending=false;scan();},250);}).observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
