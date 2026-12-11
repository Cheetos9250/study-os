/* Language OS Chinese: HSK 3 plan (Learn → HSK 3 plan), a path of four stages that ends on the test day.
   Stages are counted back from the chosen test date. Word counts are read from the Chinese schedule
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
 if(typeof module==='object'&&module.exports){module.exports={DATES,defaultExam,stages,current,count};return;}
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
  fetch('./hsk-cards.json?v=1').then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
   .then(j=>{rows=j;},()=>{error=true;}).then(()=>{if(ui.page==='zhplan')paint();});
 }
 function stop(s,i,at,today,words,seen){
  const state=at<0||i<at?'past':i===at?'now':'next';
  let info='',button='',missed=false;
  if(s.levels){
   const c=count(rows,words,seen,s.levels),left=c.of-c.done;
   missed=left>0;
   info=c.done+' / '+c.of+' words studied';
   if(state==='now'&&left)info+=' · about '+Math.ceil(left/(between(today>s.from?today:s.from,s.to)+1))+' new a day';
   if(state==='now'&&c.todo.length)button='<button type="button" class="btn btn-primary" data-action="zp-words" data-levels="'+s.levels.join(',')+'">Learn '+Math.min(10,c.todo.length)+' new words</button>';
  }
  if(s.test){
   info=s.id==='final'?'One practice test, then go over your mistakes':'Take the practice test and learn the words you missed';
   if(state==='now')button='<button type="button" class="btn btn-primary" data-action="zm-open">HSK 3 test</button>';
  }
  const when=s.id==='exam'?nice(s.from):nice(s.from)+' – '+nice(s.to);
  const tag=state==='now'?(today<s.from?'Starts '+nice(s.from):'Now'):'';
  return '<li class="zp-stop zp-'+state+'"'+(state==='now'?' aria-current="step"':'')+'><span class="zp-dot" aria-hidden="true">'+(s.id==='exam'?'🏁':state==='past'&&!missed?'✓':i+1)+'</span>'
   +'<div class="panel zp-card">'+(tag?'<span class="badge">'+tag+'</span>':'')+'<h3>'+s.title+'</h3><p class="subheading">'+when+(info?'<br>'+info:'')+'</p>'+button+'</div></li>';
 }
 function html(){
  const back='<button class="btn btn-outline" data-page="zhgames">← Learn</button>';
  if(error)return heading('HSK 3 plan','',back)+'<div class="panel"><p>Could not load the plan. Check your connection.</p><button class="btn btn-primary" data-action="zp-open">Try again</button></div>';
  const words=ZG.words();
  if(!rows||!words.length)return heading('HSK 3 plan','',back)+'<div class="panel"><p>Loading…</p></div>';
  const exam=chosen(),today=now(),list=stages(exam),at=current(list,today),seen=ZG.srs().s,days=between(today,exam);
  const sub=days>0?days+(days===1?' day':' days')+' to go · 30 minutes a day':days===0?'Today is the day. 加油!':'This test day has passed. Pick the next one.';
  const options=DATES.filter(d=>d>=today||d===exam).map(d=>'<option value="'+d+'"'+(d===exam?' selected':'')+'>'+nice(d)+' '+d.slice(0,4)+'</option>').join('');
  return heading('HSK 3 plan',sub,back)
   +'<div class="zp"><label class="zp-date">Test date <select id="zpDate">'+options+'</select></label>'
   +'<ol class="zp-path">'+list.map((s,i)=>stop(s,i,at,today,words,seen)).join('')+'</ol></div>';
 }
 function paint(){
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='HSK 3 plan';
  document.getElementById('mainContent').innerHTML=html();
 }
 document.addEventListener('change',e=>{if(e.target.id==='zpDate'&&DATES.includes(e.target.value)){save(e.target.value);paint();}});
 const css=document.createElement('style');
 css.textContent='.zp{max-width:620px}.zp-date{display:flex;align-items:center;gap:10px;font-weight:700}.zp-date select{min-height:44px;font:inherit;padding:0 10px;border-radius:12px;background:var(--panel);color:var(--text);border:1px solid var(--ink)}'
  +'.zp-path{list-style:none;margin:20px 0;padding:0}.zp-stop{position:relative;display:flex;gap:14px;padding-bottom:16px}'
  +'.zp-stop:not(:last-child)::before{content:"";position:absolute;left:20px;top:44px;bottom:0;border-left:3px dotted var(--muted)}'
  +'.zp-dot{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-weight:800;border:2px solid var(--muted);background:var(--panel);color:var(--text)}'
  +'.zp-now .zp-dot{background:var(--text);border-color:var(--text);color:var(--panel)}.zp .zp-card{flex:1;min-width:0;margin:0}'
  +'.zp .zp-now .zp-card{outline:3px solid var(--text)}.zp-card h3{margin:4px 0}.zp-card p{margin:0}.zp-card .btn{margin-top:12px}.zp-past .zp-card{opacity:.6}';
 document.head.appendChild(css);
 (window.WordNestZhTiles=window.WordNestZhTiles||[]).push('<button class="zg-mode" data-action="zp-open"><span class="zg-ic" aria-hidden="true">🗺️</span><b>HSK 3 plan</b><small>Your path to test day</small></button>');
 const baseRender=render;
 render=function(){if(ui.page==='zhplan')return paint();return baseRender();};
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action;
  if(a==='zp-open'){ui.page='zhplan';if(!rows)load();paint();window.scrollTo({top:0,behavior:'instant'});return;}
  if(a==='zp-words'){
   const todo=count(rows,ZG.words(),ZG.srs().s,el.dataset.levels.split(',').map(Number)).todo;
   ZG.state.miss=false;ZG.start('meaning',todo.slice(0,10));ui.page='zhgames';render();window.scrollTo({top:0,behavior:'instant'});return;
  }
  return baseHandle(el);
 };
})();
