/* Language OS Chinese: HSK 3 plan (Learn → HSK 3 plan), a winding path with one round button per week, in four
   stages that end on the test day. Stages are counted back from the chosen test date. Word counts are read from the Chinese schedule
   (zh-vocab-v1-srs, read only). The only thing saved is the date: studyos.hskplan.v1 = {"exam":"YYYY-MM-DD"}. */
'use strict';
(function(){
 /* HSK 1–6 test days in 2027 (published calendar) */
 const DATES=['2027-01-09','2027-03-14','2027-04-10','2027-05-16','2027-06-26','2027-07-18','2027-08-21','2027-09-12','2027-10-16','2027-11-07','2027-12-11'];
 const KEY='studyos.hskplan.v1';
 const add=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
 const between=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000);
 /* the first test day that still leaves about two months */
 const defaultExam=today=>DATES.find(d=>between(today,d)>=60)||DATES[DATES.length-1];
 function stages(exam){
  return [
   {id:'review',title:'Review HSK 1–2',from:add(exam,-90),to:add(exam,-70),levels:[1,2]},
   {id:'new',title:'Learn HSK 3 words',from:add(exam,-69),to:add(exam,-28),levels:[3]},
   {id:'practice',title:'Practice tests and weak words',from:add(exam,-27),to:add(exam,-7),test:true},
   {id:'final',title:'Final week',from:add(exam,-6),to:add(exam,-1),test:true},
   {id:'exam',title:'Test day',from:exam,to:exam}];
 }
 /* a stage cut into weeks, one button on the path each; the last one may be shorter */
 function weeks(s){
  const out=[];
  for(let from=s.from;from<=s.to;from=add(from,7)){const to=add(from,6);out.push({from,to:to<s.to?to:s.to});}
  return out;
 }
 /* index of the stage to work on now; -1 once the test day is over */
 const current=(list,today)=>list.findIndex(s=>today<=s.to);
 /* words of these HSK levels not studied yet, matched by characters because lesson chapters hold some of them */
 function count(rows,words,seen,levels){
  const cards=new Map();
  for(const w of words){if(!cards.has(w.hz))cards.set(w.hz,[]);cards.get(w.hz).push(w);}
  const all=rows.filter(r=>levels.includes(r[0]));
  const open=all.filter(r=>!(cards.get(r[1])||[]).some(w=>seen[w.mid]));
  return {done:all.length-open.length,of:all.length,todo:open.map(r=>(cards.get(r[1])||[])[0]).filter(Boolean)};
 }
 if(typeof module==='object'&&module.exports){module.exports={DATES,defaultExam,stages,weeks,current,count};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||!window.WordNestZhGames)return;
 const ZG=window.WordNestZhGames;
 let rows=null,error=false;
 const now=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);};
 const nice=day=>new Date(day+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
 function save(exam){
  try{localStorage.setItem(KEY,JSON.stringify({exam}));}catch{toast('Could not save the test date');}
 }
 function chosen(){
  try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&DATES.includes(v.exam))return v.exam;}catch{}
  const d=defaultExam(now());save(d);return d;      // saved at once, so the plan does not move by itself later
 }
 function load(){
  error=false;
  fetch('./hsk-cards.json?v=3').then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
   .then(j=>{rows=j;},()=>{error=true;}).then(()=>{if(ui.page==='zhplan')paint();});
 }
 const BEND=[0,-46,-72,-46,0,46,72,46];          // how far each button sits from the middle
 /* one stage: a coloured banner, then its weeks; n is the running button number */
 function unit(s,i,today,words,seen,n){
  const c=s.levels?count(rows,words,seen,s.levels):null,list=weeks(s),exam=s.id==='exam';
  const dates=exam?nice(s.from):nice(s.from)+' – '+nice(s.to);
  const info=c?c.done+' / '+c.of+' words':exam?'加油!':'Practice test and your mistakes';
  const act=c&&c.todo.length?{a:'zp-words',text:'Learn '+Math.min(10,c.todo.length)+' new words'}:c?{a:'zp-note',text:'All words done'}:{a:'zm-open',text:'HSK 3 test'};
  const nodes=list.map(w=>{
   const k=n.i++,state=today>w.to?'past':n.found?'next':(n.found=true,'now');
   const icon=exam?'🏆':state==='next'?'🔒':state==='past'&&c&&c.todo.length?'☆':'★';
   const data=state==='next'||exam?'data-action="zp-note" data-msg="'+(exam?'Test day: '+nice(s.from):'Opens '+nice(w.from))+'"'
    :'data-action="'+act.a+'" data-msg="'+act.text+'"'+(c?' data-levels="'+s.levels.join(',')+'"':'');
   const label=(exam?'Test day ':'Week of ')+nice(w.from)+(state==='now'?', this week: '+act.text:state==='next'?', locked':', past');
   return '<li style="--x:'+BEND[k%BEND.length]+'px" class="zp-'+state+'">'
    +(state==='now'?'<span class="zp-bubble" aria-hidden="true">'+(today<w.from?'Starts '+nice(w.from):'START')+'</span>':'')
    +'<button type="button" class="zp-node" '+data+' aria-label="'+label+'"'+(state==='now'?' aria-current="step"':'')+(c?' style="--p:'+Math.round(c.done/c.of*100)+'%"':'')+'><span aria-hidden="true">'+icon+'</span></button>'
    +(state==='now'&&!exam?'<span class="zp-do" aria-hidden="true">'+act.text+'</span>':'')+'</li>';
  }).join('');
  return '<section class="zp-unit zp-u'+i+'"><div class="zp-banner"><small>'+(exam?'Finish':'Part '+(i+1))+' · '+dates+'</small><h3>'+s.title+'</h3><span>'+info+'</span></div>'
   +'<div class="zp-trail">'+(i===0||i===2?'<img class="zp-panda zp-panda'+i+'" src="./panda.png" alt="" width="120" height="120">':'')+'<ol>'+nodes+'</ol></div></section>';
 }
 function html(){
  const back='<button class="btn btn-outline" data-page="zhgames">← Learn</button>';
  if(error)return heading('HSK 3 plan','',back)+'<div class="panel"><p>Could not load the plan. Check your connection.</p><button class="btn btn-primary" data-action="zp-open">Try again</button></div>';
  const words=ZG.words();
  if(!rows||!words.length)return heading('HSK 3 plan','',back)+'<div class="panel"><p>Loading…</p></div>';
  const exam=chosen(),today=now(),list=stages(exam),seen=ZG.srs().s,days=between(today,exam),n={i:0,found:false};
  const sub=days>0?days+(days===1?' day':' days')+' to go · 30 minutes a day':days===0?'Today is the day. 加油!':'This test day has passed. Pick the next one.';
  const options=DATES.filter(d=>d>=today||d===exam).map(d=>'<option value="'+d+'"'+(d===exam?' selected':'')+'>'+nice(d)+' '+d.slice(0,4)+'</option>').join('');
  return heading('HSK 3 plan',sub,back)
   +'<div class="zp"><label class="zp-date">Test date <select id="zpDate">'+options+'</select></label>'
   +list.map((s,i)=>unit(s,i,today,words,seen,n)).join('')+'</div>';
 }
 function paint(){
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='HSK 3 plan';
  document.getElementById('mainContent').innerHTML=html();
 }
 document.addEventListener('change',e=>{if(e.target.id==='zpDate'&&DATES.includes(e.target.value)){save(e.target.value);paint();}});
 const css=document.createElement('style');
 css.textContent='.zp{max-width:620px;margin:0 auto}.zp-date{display:flex;align-items:center;gap:10px;font-weight:700}.zp-date select{min-height:44px;font:inherit;padding:0 10px;border-radius:12px;background:var(--panel);color:var(--text);border:1px solid var(--ink)}'
  +'.zp-u0{--c:#2f7d07}.zp-u1{--c:#1169b0}.zp-u2{--c:#7c3fc8}.zp-u3{--c:#a85800}.zp-u4{--c:#836500}'
  +'.zp .zp-banner{margin:22px 0 6px;padding:14px 18px;border-radius:20px;background:var(--c);color:#fff;box-shadow:0 5px 0 color-mix(in srgb,var(--c),#000 30%)}'
  +'.zp .zp-banner h3{margin:2px 0;font-size:20px;color:#fff}.zp .zp-banner small,.zp .zp-banner span{color:#fff;font-weight:700}'
  +'.zp-trail{position:relative}.zp-trail ol{list-style:none;margin:0;padding:12px 0 4px}'
  +'.zp-trail li{display:flex;flex-direction:column;align-items:center;padding:9px 0;width:max-content;margin:0 auto;position:relative;left:var(--x)}'
  +'.zp .zp-node{width:76px;height:68px;border:0;border-radius:50%!important;background:var(--c);color:#fff;font-size:32px;cursor:pointer;box-shadow:0 8px 0 color-mix(in srgb,var(--c),#000 32%),inset 0 4px 0 rgba(255,255,255,.28);transition:transform .08s,box-shadow .08s}'
  +'.zp .zp-node:active{transform:translateY(6px);box-shadow:0 2px 0 color-mix(in srgb,var(--c),#000 32%)}'
  +'.zp .zp-next .zp-node{background:color-mix(in srgb,var(--muted) 28%,var(--panel));box-shadow:0 8px 0 color-mix(in srgb,var(--muted) 48%,var(--panel));font-size:24px;filter:grayscale(1)}'
  +'.zp .zp-now .zp-node{outline:6px solid color-mix(in srgb,var(--c) 40%,transparent);outline-offset:7px;margin:12px 0}'
  +'.zp-bubble{padding:6px 14px;border-radius:12px;background:var(--panel);color:var(--text);border:2px solid var(--muted);font-weight:800;font-size:14px;animation:zp-hop 1.4s ease-in-out infinite}'
  +'.zp-do{margin-top:6px;font-weight:700;font-size:14px;color:var(--text)}'
  +'@keyframes zp-hop{50%{transform:translateY(-6px)}}@media(prefers-reduced-motion:reduce){.zp-bubble{animation:none}}'
  +'.zp-panda{position:absolute;width:120px;height:120px;border-radius:50%;background:#fff;object-fit:cover;box-shadow:0 8px 0 rgba(128,128,128,.35);top:50%;margin-top:-60px;pointer-events:none}'
  +'.zp-panda0{right:6%}.zp-panda2{right:6%}@media(max-width:520px){.zp-panda{width:92px;height:92px;margin-top:-46px;right:0}}';
 document.head.appendChild(css);
 (window.WordNestZhTiles=window.WordNestZhTiles||[]).push('<button class="zg-mode" data-action="zp-open"><span class="zg-ic" aria-hidden="true">🗺️</span><b>HSK 3 plan</b><small>Your path to test day</small></button>');
 const baseRender=render;
 render=function(){if(ui.page==='zhplan')return paint();return baseRender();};
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action;
  if(a==='zp-open'){ui.page='zhplan';if(!rows)load();paint();window.scrollTo({top:0,behavior:'instant'});return;}
  if(a==='zp-note'){toast(el.dataset.msg);return;}
  if(a==='zp-words'){
   const todo=count(rows,ZG.words(),ZG.srs().s,el.dataset.levels.split(',').map(Number)).todo;
   ZG.state.miss=false;ZG.start('meaning',todo.slice(0,10));ui.page='zhgames';render();window.scrollTo({top:0,behavior:'instant'});return;
  }
  return baseHandle(el);
 };
})();
