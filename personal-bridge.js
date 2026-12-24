// personal-bridge.js — שמירה אוטומטית של תוצאת מבדק / דף שהופק לתוך השיעור (מנהלת בלבד)
(function(){
var ctx=null;try{ctx=JSON.parse(localStorage.getItem('personalContext')||'null');}catch(e){}
if(!ctx||!ctx.folderId||!ctx.lessonId||Date.now()-ctx.at>6*3600*1000)return;
var saved={};
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8);}
function saveActivity(type,title,summary,report,status){
var key=type+'|'+title+'|'+summary;if(saved[key])return;saved[key]=true;
fetch('/api/personal',{credentials:'same-origin'}).then(function(r){if(!r.ok)throw new Error('no');return r.json();}).then(function(data){
var f=(data.folders||[]).find(function(x){return x.id===ctx.folderId;});if(!f)return;
var l=(f.lessons||[]).find(function(x){return x.id===ctx.lessonId;});if(!l)return;
var planned=(l.activities||[]).find(function(a){return a.type===type&&a.status==='planned';});
if(planned){planned.status=status||'done';planned.summary=summary;if(report)planned.report=report;}
else l.activities.push({id:uid(),type:type,title:title,summary:summary,report:report||'',status:status||'done',at:new Date().toISOString()});
return fetch('/api/personal',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
}).then(function(){toast('✓ נשמר בשיעור של '+ctx.folderName);}).catch(function(){});
}
function toast(msg){var d=document.createElement('div');d.textContent=msg;d.style.cssText='position:fixed;bottom:20px;right:20px;z-index:99999;background:#2e9e6b;color:#fff;padding:12px 20px;border-radius:999px;font-weight:800;direction:rtl';document.body.appendChild(d);setTimeout(function(){d.remove();},3500);}
function pageText(){return (document.body.innerText||'').replace(/\n{3,}/g,'\n\n').trim();}
function assessmentSummary(text){var lines=text.split('\n').map(function(s){return s.trim();}).filter(Boolean);var picks=lines.filter(function(s){return /%|ציון|תוצאה|סיכום|הצלח|טעו|נכון|שגו/.test(s);}).slice(0,8);return picks.join(' · ').slice(0,500)||'המבדק הושלם';}
document.addEventListener('click',function(e){
var el=e.target.closest('button,a');if(!el)return;var t=(el.innerText||el.textContent||'').trim();
if(/PDF|PowerPoint|הדפס|ייצוא|דוח|סיום|סיים|תוצאות/.test(t)){
setTimeout(function(){var text=pageText();
if(ctx.type==='assessment'||location.pathname.indexOf('assessment')!==-1)saveActivity('assessment','מבדק קריאה — תוצאה',assessmentSummary(text),text.slice(0,8000),'done');
else if(ctx.type==='worksheet')saveActivity('worksheet','דף תרגול מהמחולל','הופק / הודפס','','printed');
},600);}
},true);
window.addEventListener('beforeprint',function(){if(ctx.type==='worksheet')saveActivity('worksheet','דף תרגול מהמחולל','הודפס','','printed');});
var obsTimer=null;
new MutationObserver(function(){clearTimeout(obsTimer);obsTimer=setTimeout(function(){var text=pageText();if((ctx.type==='assessment')&&/דוח|תוצאות המבדק|סיכום מבדק/.test(text)&&/%/.test(text))saveActivity('assessment','מבדק קריאה — תוצאה',assessmentSummary(text),text.slice(0,8000),'done');},1500);}).observe(document.documentElement,{childList:true,subtree:true});
})();
