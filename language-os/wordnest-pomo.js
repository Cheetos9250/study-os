/* Language OS: Pomodoro (owner, 28 Dec 2026). The same timer as on Study OS Today: start it on one, and it goes on in the
   other (same browser or same Home Screen app; the running timer is not synced, the history is).
   State: studyos.pomo.v1 (a screen setting, not backed up), read again on every tick, because Today and other tabs write it too.
   A finished 25 minutes is added to studyos.pomolog.v1 by the rules of logPomo in Today (index.html); lastEnd stops double counting.
   The button is one node that moves: side menu, on phones the chips on Home, and the top line of a lesson while the timer runs or is paused. */
'use strict';
(function(){
 const MODES={25:'Focus',5:'Short break',15:'Long break'};
 /* the saved timer in a usable form; anything unreadable is a fresh 25 minutes. sub is Today's subject: kept, not used here */
 function parse(raw){
  let s=null;try{s=JSON.parse(raw||'null');}catch{}
  if(!s||typeof s!=='object'||!MODES[s.mins])return {mins:25,left:1500};
  const o={mins:s.mins};if(typeof s.sub==='string')o.sub=s.sub;
  if(Number.isFinite(s.endAt)&&s.endAt>0)o.endAt=s.endAt;else o.left=Number.isFinite(s.left)&&s.left>=0&&s.left<=s.mins*60?s.left:s.mins*60;
  return o;
 }
 const secs=(s,now)=>s.endAt?Math.max(0,Math.ceil((s.endAt-now)/1000)):s.left;
 const used=(s,now)=>!!s.endAt||secs(s,now)>0&&s.left<s.mins*60;          // running or paused part way
 const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 /* the Pomodoro history with one more finished session, or null when there is nothing to add */
 function addSession(raw,end,mins,sub,dayKey){
  if(mins!==25||!end)return null;
  let o=JSON.parse(raw||'{}');if(!o||typeof o!=='object'||Array.isArray(o))o={};
  if(o.lastEnd===end)return null;
  const d=dayKey(end),obj=x=>x&&typeof x==='object'?x:{};
  o.days=obj(o.days);o.days[d]=(+o.days[d]||0)+mins;
  if(sub){o.bySub=obj(o.bySub);const b=obj(o.bySub[d]);b[sub]=(+b[sub]||0)+mins;o.bySub[d]=b;}
  o.lastEnd=end;return o;
 }
 if(typeof module==='object'&&module.exports){module.exports={parse,secs,used,fmt,addSession};return;}

 const KEY='studyos.pomo.v1',LOG='studyos.pomolog.v1',main=document.getElementById('mainContent'),setBtn=document.querySelector('.sidebar-settings');
 if(!main||!setBtn||!window.StudyToday)return;
 const read=()=>{try{return parse(localStorage.getItem(KEY));}catch{return parse(null);}};
 const save=s=>{try{localStorage.setItem(KEY,JSON.stringify(s));}catch{toast('Could not save the timer');}};
 const still=(s,left)=>{const o={mins:s.mins,left};if(s.sub)o.sub=s.sub;return o;};
 function finish(s){
  try{const o=addSession(localStorage.getItem(LOG),s.endAt,s.mins,s.sub,StudyToday.dayKey);
   if(o){localStorage.setItem(LOG,JSON.stringify(o));if(window.StudyCloud)StudyCloud.dirty();}}catch{}          // unreadable history is left as it is
  save(still(s,0));
 }
 function start(mins){const s=read(),n=mins?mins*60:secs(s,Date.now())||s.mins*60,o={mins:mins||s.mins,endAt:Date.now()+n*1000};if(s.sub)o.sub=s.sub;save(o);tick();}

 /* ---------- button ---------- */
 const btn=document.createElement('button');btn.type='button';btn.id='wnPomo';btn.setAttribute('aria-haspopup','dialog');
 btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 2.5h5"/></svg><span>Pomodoro</span><b></b>';
 const time=btn.querySelector('b'),narrow=matchMedia('(max-width:899.98px)');
 btn.onclick=e=>{e.stopPropagation();open('');};
 function place(){
  const top=main.querySelector('.zg-top'),host=top?(used(read(),Date.now())?top:null):narrow.matches||isZh()?main.querySelector('.dp-top .dp-stats'):setBtn.parentNode;
  if(!host)return btn.remove();
  btn.className=top?'wp-les':narrow.matches||isZh()?'dp-chip':'nav-item';
  if(btn.parentNode!==host)host===setBtn.parentNode?document.querySelector('.sidebar-spacer').after(btn):host.append(btn);
 }

 /* ---------- window: the timer, or "Time's up" ---------- */
 const dlg=document.createElement('dialog');dlg.id='wnPomoBox';dlg.setAttribute('aria-labelledby','wpTitle');
 dlg.innerHTML='<div class="wp-head"><h2 id="wpTitle" tabindex="-1"></h2><button type="button" class="wp-x" data-wp="close" aria-label="Close">✕</button></div><p class="wp-msg"></p>'
  +'<div class="wp-tabs" role="group" aria-label="Mode">'+[25,5,15].map(m=>'<button type="button" data-wp="mode" data-m="'+m+'">'+MODES[m]+'</button>').join('')+'</div>'
  +'<div class="wp-clock" role="timer" aria-live="off"></div>'
  +'<div class="wp-row"><button type="button" class="btn btn-primary" data-wp="go"></button><button type="button" class="btn btn-outline" data-wp="reset">Reset</button></div>';
 document.body.append(btn,dlg);
 const $q=s=>dlg.querySelector(s),go=$q('[data-wp=go]');
 let over=0;                                           // minutes of the session that has just ended, while its message is open
 function open(ended){over=ended||0;paint();if(!dlg.open)dlg.showModal();(over?$q('#wpTitle'):go).focus();}          // a key meant for the lesson must not press Start
 dlg.onclick=e=>{
  const b=e.target.closest('button'),s=read();
  if(!b){const r=dlg.getBoundingClientRect();if(e.target===dlg&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dlg.close();return;}
  const a=b.dataset.wp;
  if(a==='close')dlg.close();
  else if(a==='go'){if(over){start(over===25?5:25);dlg.close();}else if(s.endAt){save(still(s,secs(s,Date.now())));tick();}else{start();dlg.close();}}
  else{const m=a==='mode'?+b.dataset.m:s.mins;save(still({mins:m,sub:s.sub},m*60));tick();}
 };
 dlg.onclose=()=>{over=0;};
 /* the lesson behind listens for Enter and 1-4 on the whole page; taps here are not for it either */
 dlg.addEventListener('keydown',e=>e.stopPropagation());
 dlg.addEventListener('click',e=>e.stopPropagation());

 function paint(){
  const s=read(),n=secs(s,Date.now()),on=used(s,Date.now()),t=on?fmt(n):'';
  if(time.textContent!==t)time.textContent=t;
  btn.setAttribute('aria-label','Pomodoro'+(on?', '+Math.ceil(n/60)+' min left'+(s.endAt?'':', paused'):''));
  $q('#wpTitle').textContent=over?'Time’s up':'Pomodoro';
  $q('.wp-msg').textContent=over===25?'25 minutes done. Take a break.':over?'The break is over.':'';
  $q('.wp-msg').hidden=!over;for(const x of ['.wp-tabs','.wp-clock','[data-wp=reset]'])$q(x).hidden=!!over;
  $q('.wp-clock').textContent=fmt(n||s.mins*60);
  go.textContent=over?(over===25?'Start 5 min break':'Start 25 min focus'):s.endAt?'Pause':on?'Resume':'Start';
  dlg.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.m===s.mins)));
 }
 let seen=0;                                           // end time of the running timer: the message shows only when it ends while this page is open
 function tick(){
  const s=read(),now=Date.now();
  if(s.endAt&&s.endAt>now)seen=s.endAt;
  else if(s.endAt){const here=seen===s.endAt;seen=0;finish(s);if(here)ring(s.mins);}
  else{if(seen&&now>=seen&&s.left===0)ring(s.mins);seen=0;}          // another tab was first to end it
  place();paint();
 }
 function ring(mins){try{if(navigator.vibrate)navigator.vibrate(300);}catch{}open(mins);}

 const css=document.createElement('style');
 css.textContent='#wnPomo{cursor:pointer}#wnPomo svg{flex:none;width:20px;height:20px;color:var(--muted)}#wnPomo b{font-variant-numeric:tabular-nums;font-weight:600}#wnPomo b:empty{display:none}'
  +'#wnPomo.nav-item::before{display:none}#wnPomo.nav-item b{margin-left:auto}#wnPomo:not(.nav-item) span{display:none}'
  +'#wnPomo.wp-les{flex:none;display:flex;align-items:center;gap:6px;min-height:44px;padding:0 4px;border:0;background:transparent;color:var(--muted);font-size:15px!important}'
  /* phones: the top bar already shows the language, so its chip makes room and the row stays one line */
  +'@media(max-width:899.98px){.dp-top .dp-stats .dp-chip:first-child{display:none}}'
  +'#wnPomoBox{width:min(380px,calc(100vw - 32px));padding:16px 20px 20px;border:1px solid var(--line);border-radius:var(--r);background:var(--panel);color:var(--text);box-sizing:border-box}#wnPomoBox::backdrop{background:rgba(0,0,0,.55)}#wnPomoBox [hidden]{display:none!important}'
  +'.wp-head{display:flex;align-items:center;justify-content:space-between}.wp-head h2{margin:0;font-size:20px;font-weight:600;outline:0}#wnPomoBox .wp-x{width:44px;height:44px;margin-right:-12px;border:0;background:transparent;color:var(--text);font-size:20px;cursor:pointer}'
  +'#wnPomoBox .wp-msg{margin:6px 0 20px;font-size:17px}'
  +'.wp-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;margin-top:8px;padding:3px;border-radius:var(--r);background:var(--panel-2)}#wnPomoBox .wp-tabs button{min-height:44px;padding:0 4px;border:0;background:transparent;color:var(--text);font-size:15px!important;font-weight:500;white-space:nowrap;cursor:pointer}#wnPomoBox .wp-tabs button[aria-pressed=true]{background:var(--panel)!important;font-weight:600}'
  +'.wp-clock{margin:20px 0;text-align:center;font-size:64px;line-height:1.1;font-weight:600;font-variant-numeric:tabular-nums}'
  +'.wp-row{display:flex;gap:8px}#wnPomoBox .wp-row .btn{min-height:44px;padding:0 16px}#wnPomoBox .wp-row .btn-primary{flex:1}';
 document.head.appendChild(css);
 new MutationObserver(place).observe(main,{childList:true});
 narrow.addEventListener('change',place);
 addEventListener('storage',e=>{if(e.key===KEY)tick();});
 setInterval(tick,500);tick();
})();
