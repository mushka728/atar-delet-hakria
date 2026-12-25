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
// הכובע הגדול (מנהלת בלבד): דוח יומי / דוח מבדק מלא נשמר אוטומטית בתיקיית התלמיד באזור האישי רק אם השם הפרטי שהוקלד זהה בדיוק לשם תיקייה קיימת. לא נוצרת תיקייה חדשה.
(function(){
var input=document.getElementById('childName'),box=document.getElementById('reportBox'),scr=document.getElementById('scr-report');
if(!input||!box)return;
var wasVisible=false,done={};
function pad(n){return String(n).padStart(2,'0');}
function parts(){try{var p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});if(p.hour==='24')p.hour='00';return p;}catch(e){var d=new Date();return{year:d.getFullYear(),month:pad(d.getMonth()+1),day:pad(d.getDate()),hour:pad(d.getHours()),minute:pad(d.getMinutes())};}}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8);}
function toast(msg,ok){var d=document.createElement('div');d.textContent=msg;d.setAttribute('role','status');d.style.cssText='position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:99999;background:'+(ok?'#1b7a43':'#555')+';color:#fff;padding:10px 18px;border-radius:999px;font:600 15px system-ui;box-shadow:0 6px 24px rgba(0,0,0,.25);max-width:92vw;text-align:center';document.body.appendChild(d);setTimeout(function(){d.remove();},5200);}
function visible(el){if(!el)return false;var s=getComputedStyle(el);if(s.display==='none'||s.visibility==='hidden')return false;var r=el.getBoundingClientRect();return r.width>0&&r.height>0;}
function save(){
var rd=null;try{rd=(typeof reportData!=='undefined')?reportData:null;}catch(e){}
var name=String((rd&&rd.child)||input.value||'').trim();if(!name)return;
var p=parts(),date=p.day+'/'+p.month+'/'+p.year,time=p.hour+':'+p.minute,today=p.year+'-'+p.month+'-'+p.day;
var isAssess=rd&&rd.kind==='assess';
var label=isAssess?'דוח מבדק מלא – הכובע הגדול':'דוח יומי – הכובע הגדול';
var title=label+' – '+name+' – '+date+' '+time;
if(rd&&rd.fileBase&&rd.fileBase.indexOf(p.hour+'-'+p.minute)===-1)rd.fileBase=rd.fileBase+'-'+p.day+'-'+p.month+'-'+p.year+'-'+p.hour+'-'+p.minute;
var report='';try{report=(typeof reportText==='function')?reportText():'';}catch(e){}
if(!report)report=(box.innerText||'').trim();
if(report.indexOf(title)===-1)report=title+'\n\n'+report;
var sig=name+'|'+label+'|'+report.length+'|'+report.slice(0,120);if(done[sig])return;done[sig]=true;
fetch('/api/personal',{credentials:'same-origin'}).then(function(r){if(!r.ok)throw new Error('no');return r.json();}).then(function(data){
var f=(data.folders||[]).find(function(x){return x.name===name;});
if(!f){toast('לא נמצאה תיקייה בשם '+name+' – הדוח לא נשמר בתיקייה',false);return;}
f.lessons=f.lessons||[];
var lesson=f.lessons.find(function(l){return l.date===today&&l.status==='active';})||f.lessons.find(function(l){return l.date===today&&l.focus==='תרגול אינטראקטיבי – הכובע הגדול';});
if(!lesson){lesson={id:uid(),date:today,status:'done',focus:'תרגול אינטראקטיבי – הכובע הגדול',goal:'',note:'',activities:[]};f.lessons.push(lesson);}
lesson.activities=lesson.activities||[];
lesson.activities.push({id:uid(),type:isAssess?'assessment':'game',title:title,summary:'נשמר אוטומטית מהתרגול · '+date+' '+time,report:report,status:'done',at:new Date().toISOString(),fileName:((rd&&rd.fileBase)||title)+'.doc'});
return fetch('/api/personal',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}).then(function(r){if(!r.ok)throw new Error('no');toast('✓ הדוח נשמר בתיקייה של '+name,true);});
}).catch(function(){delete done[sig];toast('הדוח לא נשמר בתיקייה – אפשר לנסות שוב',false);});
}
function check(){var v=visible(scr)||(visible(box)&&!!box.innerText.trim()&&visible(scr||box));if(v&&!wasVisible){wasVisible=true;setTimeout(save,500);}else if(!v){wasVisible=false;}}
new MutationObserver(function(){setTimeout(check,250);}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden']});
setInterval(check,1200);
})();
