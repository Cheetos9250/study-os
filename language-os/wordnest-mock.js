/* Language OS Chinese practice exam (Learn → HSK 3 test): one set written for this app (hsk3-mock.json), with the
   HSK 3.0 section sizes and times from chinesetest.cn (listening 30 / 23 min, reading 30 / 30 min, writing
   10 / 20 min, 180 of 300 to pass). It is practice, not an official paper; speaking is not included.
   Answers live in memory only: closing the page starts again. */
'use strict';
(function(){
 const clean=s=>String(s||'').replace(/[\s。，！？、.,!?]/g,'');
 const items=section=>section.parts.flatMap(p=>p.items);
 const right=(item,answer)=>item.o?answer===item.a:[].concat(item.a).includes(clean(Array.isArray(answer)?answer.map(i=>item.order[i]).join(''):answer));
 /* each section is worth 100 points */
 function score(sections,answers){
  const parts=sections.map(s=>{const all=items(s),n=all.filter((it,i)=>right(it,answers[s.id+i])).length;return {name:s.name,n,of:all.length,points:Math.round(n/all.length*100)};});
  const total=parts.reduce((a,p)=>a+p.points,0);
  return {parts,total,pass:total>=180};
 }
 if(typeof module==='object'&&module.exports){module.exports={score,right,items};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||!window.WordNestZhGames)return;
 const ZG=window.WordNestZhGames;
 const M={test:null,at:-1,answers:{},end:0,timer:0,error:false};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function load(){
  M.error=false;
  fetch('./hsk3-mock.json?v=1').then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
   .then(j=>{M.test=j.sections;},()=>{M.error=true;})
   .then(()=>{if(ui.page==='zhmock')paint();});
 }
 function go(n){
  M.at=n;
  M.end=n<M.test.length?Date.now()+M.test[n].minutes*60000:0;
  paint();window.scrollTo({top:0,behavior:'instant'});
 }
 const left=()=>{const s=Math.max(0,Math.ceil((M.end-Date.now())/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 function tick(){
  if(!M.end)return;
  const el=document.getElementById('zmClock');
  if(el)el.textContent=left();
  if(Date.now()>=M.end&&ui.page==='zhmock'){toast('Time is up');go(M.at+1);}
 }
 function question(sec,item,i){
  const key=sec.id+i,a=M.answers[key];
  let body='';
  if(item.say)body+='<button type="button" class="btn btn-outline" data-action="zm-play" data-i="'+i+'">♫ Play</button>';
  if(item.text)body+='<p lang="zh" class="zm-text">'+esc(item.text)+'</p>';
  if(item.q)body+='<p lang="zh" class="zm-text"><b>'+esc(item.q)+'</b></p>';
  if(item.o)body+='<div class="zm-opts" role="group">'+item.o.map((o,k)=>'<button type="button" class="u-option" lang="zh" data-action="zm-pick" data-key="'+key+'" data-k="'+k+'" aria-pressed="'+(a===k)+'">'+esc(o)+'</button>').join('')+'</div>';
  else if(item.order){
   const chosen=a||[];
   body+='<p lang="zh" class="zm-built">'+(chosen.map(k=>esc(item.order[k])).join('')||'…')+'</p><div class="zm-opts">'
    +item.order.map((w,k)=>'<button type="button" class="u-option" lang="zh" data-action="zm-word" data-key="'+key+'" data-k="'+k+'" aria-pressed="'+chosen.includes(k)+'">'+esc(w)+'</button>').join('')+'</div>';
  }else body+='<input class="search-input zm-in" lang="zh" data-key="'+key+'" maxlength="4" autocomplete="off" aria-label="Your answer" value="'+esc(a||'')+'">';
  return '<div class="panel zm-q" id="zm-'+key+'"><span class="badge">'+(i+1)+'</span>'+body+'</div>';
 }
 function sectionHTML(){
  const sec=M.test[M.at];
  let i=0;
  const body=sec.parts.map(p=>'<h2>'+esc(p.title)+'</h2>'+p.items.map(it=>question(sec,it,i++)).join('')).join('');
  const last=M.at===M.test.length-1;
  return heading(sec.name,'Section '+(M.at+1)+' of '+M.test.length,'<span class="badge zm-clock" id="zmClock" role="timer">'+left()+'</span>')
   +'<div class="zm">'+body+'<button type="button" class="btn btn-primary" data-action="zm-next">'+(last?'See my score':'Next section →')+'</button></div>';
 }
 function reviewText(item,answer){
  const mine=item.o?item.o[answer]:Array.isArray(answer)?answer.map(i=>item.order[i]).join(''):answer;
  return '<div class="panel zm-q">'+(item.say||item.text?'<p lang="zh" class="zm-text">'+esc(item.say||item.text)+(item.say&&item.text?'<br>'+esc(item.text):'')+(item.q?'<br>'+esc(item.q):'')+'</p>':'')
   +'<p>Your answer: <span lang="zh">'+esc(mine||'—')+'</span><br><b>Correct: <span lang="zh">'+esc(item.o?item.o[item.a]:[].concat(item.a)[0])+'</span></b></p></div>';
 }
 function resultHTML(){
  const r=score(M.test,M.answers);
  const wrong=M.test.flatMap(s=>items(s).map((it,i)=>right(it,M.answers[s.id+i])?'':reviewText(it,M.answers[s.id+i]))).join('');
  return heading('Your score','','<button class="btn btn-outline" data-page="zhgames">← Learn</button>')
   +'<div class="zm"><div class="panel"><p class="zm-total">'+r.total+' / 300</p><p><b>'+(r.pass?'Pass':'Not yet')+'</b> · 180 to pass</p>'
   +r.parts.map(p=>'<p>'+p.name+': '+p.n+' / '+p.of+' ('+p.points+' points)</p>').join('')+'<button type="button" class="btn btn-primary" data-action="zm-again">Take it again</button></div>'
   +(wrong?'<h2>To review</h2>'+wrong:'')+'</div>';
 }
 function html(){
  const back='<button class="btn btn-outline" data-page="zhgames">← Learn</button>';
  if(M.error)return heading('HSK 3 test','',back)+'<div class="panel"><p>Could not load the test. Check your connection.</p><button class="btn btn-primary" data-action="zm-open">Try again</button></div>';
  if(!M.test)return heading('HSK 3 test','',back)+'<div class="panel"><p>Loading…</p></div>';
  if(M.at<0)return heading('HSK 3 test','A practice paper, not an official one.',back)
   +'<div class="panel zm">'+M.test.map(s=>'<p><b>'+s.name+'</b> · '+items(s).length+' questions · '+s.minutes+' minutes</p>').join('')
   +'<p>Turn your sound on. Speaking is not part of this practice. Closing the page starts the test again.</p><button type="button" class="btn btn-primary" data-action="zm-begin">Start</button></div>';
  return M.at<M.test.length?sectionHTML():resultHTML();
 }
 function paint(){
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='HSK 3 test';
  document.getElementById('mainContent').innerHTML=html();
 }
 document.addEventListener('input',e=>{if(e.target.classList.contains('zm-in'))M.answers[e.target.dataset.key]=e.target.value;});
 const css=document.createElement('style');
 css.textContent='.zm{max-width:760px}.zm h2{font-size:18px;margin:22px 0 10px}.zm-q{margin-bottom:12px}body.wn-zh .zm .zm-text{font-size:20px;line-height:1.7;margin:10px 0}'
  +'.zm-opts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.zm-opts .u-option{width:auto;min-width:96px;font-size:18px;margin:0}.zm .u-option[aria-pressed=true]{outline:3px solid var(--lo-blue,#1c64d9)}'
  +'.zm-built{font-size:24px;min-height:36px}.zm-in{width:120px;font-size:24px;min-height:48px;text-align:center}.zm-total{font-size:48px;font-weight:800;margin:0}'
  +'.zm-clock{font-size:18px;font-variant-numeric:tabular-nums}';
 document.head.appendChild(css);
 (window.WordNestZhTiles=window.WordNestZhTiles||[]).push('<button class="zg-mode" data-action="zm-open"><span class="zg-ic" aria-hidden="true">📝</span><b>HSK 3 test</b><small>Timed practice paper with your score</small></button>');
 const baseRender=render;
 render=function(){if(ui.page==='zhmock')return paint();return baseRender();};
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action,key=el.dataset.key,k=+el.dataset.k;
  if(a==='zm-open'){ui.page='zhmock';if(!M.test)load();paint();window.scrollTo({top:0,behavior:'instant'});return;}
  if(a==='zm-begin'){M.answers={};clearInterval(M.timer);M.timer=setInterval(tick,1000);go(0);return;}
  if(a==='zm-again'){M.at=-1;M.end=0;paint();return;}
  if(a==='zm-next'){
   const sec=M.test[M.at],open=items(sec).filter((it,i)=>{const v=M.answers[sec.id+i];return v===undefined||v===''||v.length===0;}).length;
   if(open&&!confirm(open+' questions are not answered. Go on anyway?'))return;
   go(M.at+1);return;
  }
  if(a==='zm-play'){const it=items(M.test[M.at])[+el.dataset.i];ZG.say(it.say);return;}
  if(a==='zm-pick'){M.answers[key]=k;el.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));return;}
  if(a==='zm-word'){
   const list=(M.answers[key]||[]).slice(),i=list.indexOf(k);
   if(i<0)list.push(k);else list.splice(i,1);                    // tap again to take a word back
   M.answers[key]=list;
   const box=el.closest('.zm-q'),sec=M.test[M.at],item=items(sec)[+key.slice(sec.id.length)];
   box.querySelector('.zm-built').textContent=list.map(n=>item.order[n]).join('')||'…';
   el.setAttribute('aria-pressed',String(i<0));return;
  }
  return baseHandle(el);
 };
})();
