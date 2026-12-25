/* Language OS Chinese practice exam (Learn → HSK 3 test): two papers written for this app (FILES) with the question
   types, sizes and times of the HSK 3.0 level 3 sample paper on chinesetest.cn (checked 25 Dec 2026): listening 30 / 23 min,
   reading 30 / 30 min, writing 10 / 20 min, 180 of 300 to pass. It is practice, not an official paper. Speaking is a separate
   test: its questions are in the same files, its screen is wordnest-oral.js. A part can share its pictures (pics) or its sentences / words (bank); the answer is then an index in it.
   Each recording is read twice, as in the test. The owner marks the five sentences on the score page.
   Answers live in memory only: closing the page starts again. */
'use strict';
(function(){
 const clean=s=>String(s||'').replace(/[\s。，！？、.,!?]/g,'');
 /* the questions of a section in order, each with what its part shares */
 const items=section=>section.parts.flatMap(p=>p.items.map(it=>({...it,pics:p.pics,bank:p.bank})));
 const choices=item=>item.o||item.bank||item.pics;
 const uses=(item,answer)=>clean(answer).includes(item.word);
 /* a sentence counts only when it has the word and the owner marked it as good */
 const right=(item,answer,mark)=>choices(item)?answer===item.a:item.word?mark===true&&uses(item,answer):clean(answer)===item.a;
 /* each section is worth 100 points */
 function score(sections,answers,marks={}){
  const parts=sections.map(s=>{const all=items(s),n=all.filter((it,i)=>right(it,answers[s.id+i],marks[s.id+i])).length;return {name:s.name,n,of:all.length,points:Math.round(n/all.length*100)};});
  const total=parts.reduce((a,p)=>a+p.points,0);
  return {parts,total,pass:total>=180};
 }
 /* "女：…男：…问：…" as [who, line] pairs: the voice must not read the labels */
 const turns=say=>String(say).split(/(?=[男女问]：)/).map(t=>/^[男女问]：/.test(t)?[t[0],t.slice(2)]:['',t]);
 if(typeof module==='object'&&module.exports){module.exports={score,right,items,turns};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||!window.WordNestZhGames)return;
 const ZG=window.WordNestZhGames;
 const FILES=['./hsk3-mock.json?v=3','./hsk3-mock-2.json?v=1'];
 /* papers: the loaded files; paper: the chosen one; all: its sections; test: the sections of this run; heard: recordings already played; run: a new number ends the reading that is on */
 const M={papers:[],paper:0,all:null,test:null,at:-1,answers:{},marks:{},heard:{},end:0,timer:0,error:false,run:0,on:null};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const LETTER='ABCDEF',PITCH={男:.7,女:1.2};
 function load(n){
  M.error=false;M.paper=n;M.all=M.papers[n]?M.papers[n].sections:null;
  if(M.all)return;
  fetch(FILES[n]).then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
   .then(j=>{M.papers[n]=j;if(M.paper===n)M.all=j.sections;},()=>{if(M.paper===n)M.error=true;})
   .then(()=>{if(ui.page==='zhmock')paint();});
 }
 const paperName=()=>'Paper '+(M.paper+1);
 /* ---------- sound ---------- */
 function stop(){if(M.on===null)return;M.run++;M.on=null;ZG.hush();label();}
 const playText=key=>M.on===key?'■ Stop':M.heard[key]&&M.at<M.test.length?'Played twice':'♫ Play';
 function label(){document.querySelectorAll('[data-action="zm-play"]').forEach(b=>{const k=b.dataset.key;b.textContent=playText(k);b.disabled=!!M.heard[k]&&M.at<M.test.length;});}
 /* one sentence at a time: some browsers stop in the middle of a long text and never say so. Stop leaves the recording unplayed */
 const sentences=say=>turns(say).flatMap(([who,t])=>t.match(/[^。！？]+[。！？”]*/g).map(x=>[who,x]));
 function play(key,say,times){
  if(M.on===key){stop();return;}
  stop();
  const run=++M.run,list=[];for(let i=0;i<times;i++)list.push(...sentences(say));
  M.on=key;label();
  (function next(n){
   if(n===list.length){M.on=null;M.heard[key]=true;label();return;}
   ZG.say(list[n][1],.9,ok=>{
    if(run!==M.run)return;
    if(!ok){M.on=null;label();toast('Could not play the sound. Try again.');return;}
    setTimeout(()=>{if(run===M.run)next(n+1);},n+1===list.length/times?1500:list[n+1]&&list[n+1][0]===list[n][0]?120:350);
   },PITCH[list[n][0]]);
  })(0);
 }
 /* ---------- the test ---------- */
 function go(n){
  stop();M.at=n;
  M.end=n<M.test.length?Date.now()+M.test[n].minutes*60000:0;
  if(!M.end)clearInterval(M.timer);
  paint();window.scrollTo({top:0,behavior:'instant'});
 }
 const left=()=>{const s=Math.max(0,Math.ceil((M.end-Date.now())/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 function tick(){
  if(ui.page!=='zhmock'){stop();return;}
  if(!M.end)return;
  const el=document.getElementById('zmClock');
  if(el)el.textContent=left();
  if(Date.now()>=M.end){toast('Time is up');go(M.at+1);}
 }
 const photo=(name,alt)=>'<img src="./pics/scene/'+name+'.jpg" alt="'+alt+'" loading="lazy">';
 const choice=(key,k,on,html,cls,name)=>'<button type="button" class="u-option'+cls+'" lang="zh" data-action="zm-pick" data-key="'+key+'" data-k="'+k+'" aria-pressed="'+on+'"'+(name?' aria-label="'+name+'"':'')+'>'+html+'</button>';
 const playBtn=key=>'<button type="button" class="btn btn-outline" data-action="zm-play" data-key="'+key+'">'+playText(key)+'</button>';
 const lines=t=>esc(t).replace(/\n/g,'<br>');
 function question(sec,item,i,before,first){
  const key=sec.id+i,a=M.answers[key],n=first+i+1;
  let body='';
  if(item.say)body+=playBtn(key);
  if(item.text&&!(before&&before.text===item.text))body+='<p lang="zh" class="zm-text">'+lines(item.text)+'</p>';
  if(item.q)body+='<p lang="zh" class="zm-text"><b>★ '+esc(item.q)+'</b></p>';
  if(item.o)body+='<div class="zm-opts" role="group" aria-label="Question '+n+'">'+item.o.map((o,k)=>choice(key,k,a===k,LETTER[k]+' '+esc(o),'')).join('')+'</div>';
  else if(choices(item))body+='<div class="zm-opts zm-letters" role="group" aria-label="Question '+n+'">'+choices(item).map((o,k)=>choice(key,k,a===k,LETTER[k],' zm-letter',item.pics?'Picture '+LETTER[k]:'')).join('')+'</div>';
  else if(item.word)body+='<div class="zm-draw">'+photo(item.pic,'Picture for question '+n)+'<div><p lang="zh" class="zm-text"><b>'+esc(item.word)+'</b></p><textarea class="search-input zm-in" lang="zh" rows="2" data-key="'+key+'" autocomplete="off" aria-label="Your sentence with '+esc(item.word)+'">'+esc(a||'')+'</textarea></div></div>';
  else body+='<input class="search-input zm-in" lang="zh" data-key="'+key+'" autocomplete="off" aria-label="Your answer" value="'+esc(a||'')+'">';
  return '<div class="zm-q" id="zm-'+key+'"><span class="badge">'+n+'</span><div'+(item.pics?' class="zm-line"':'')+'>'+body+'</div></div>';
 }
 const numberOf=sec=>{let n=0;for(const s of M.all){if(s===sec)return n;n+=items(s).length;}return n;};          // questions are numbered through the whole paper
 function sectionHTML(){
  const sec=M.test[M.at],all=items(sec),first=numberOf(sec);
  let i=0;
  const body=sec.parts.map(p=>'<div class="panel"><h2>'+esc(p.title)+'</h2>'
   +(p.pics?'<div class="zm-pics">'+p.pics.map((x,k)=>'<figure>'+photo(x,'Picture '+LETTER[k])+'<figcaption>'+LETTER[k]+'</figcaption></figure>').join('')+'</div>':'')
   +(p.bank?'<ul class="zm-bank'+(p.bank.every(x=>x.length<5)?' zm-words':'')+'" lang="zh">'+p.bank.map((x,k)=>'<li><b>'+LETTER[k]+'</b> '+esc(x)+'</li>').join('')+'</ul>':'')
   +p.items.map(()=>{const h=question(sec,all[i],i,all[i-1],first);i++;return h;}).join('')+'</div>').join('');
  const last=M.at===M.test.length-1;
  return heading(sec.name,paperName()+(M.test.length>1?' · Section '+(M.at+1)+' of '+M.test.length:''),'<span class="badge zm-clock" id="zmClock" role="timer">'+left()+'</span>')
   +'<div class="zm">'+body+'<button type="button" class="btn btn-primary" data-action="zm-next">'+(last?'See my score':'Next section →')+'</button></div>';
 }
 /* ---------- the score page ---------- */
 const shown=(item,k)=>k===undefined?'—':item.pics?photo(item.pics[k],'Picture '+LETTER[k]):'<span lang="zh">'+esc(choices(item)[k])+'</span>';
 function reviewHTML(item,key,n){
  const a=M.answers[key],pick=choices(item);
  return '<div class="zm-q"><span class="badge">'+n+'</span><div>'+(item.say?playBtn(key):'')
   +(item.say||item.text?'<p lang="zh" class="zm-text">'+(item.say?turns(item.say).map(t=>(t[0]?t[0]+'：':'')+esc(t[1])).join('<br>'):lines(item.text))+(item.q?'<br><b>★ '+esc(item.q)+'</b>':'')+'</p>':'')
   +'<div class="zm-pair"><p>Your answer<br>'+(pick?shown(item,a):'<span lang="zh">'+esc(a||'—')+'</span>')+'</p><p><b>Correct</b><br>'+(pick?shown(item,item.a):'<b lang="zh">'+esc(item.a)+'</b>')+'</p></div></div></div>';
 }
 function sentenceHTML(item,key,n){
  const a=M.answers[key]||'',ok=uses(item,a),m=M.marks[key];
  return '<div class="zm-q"><span class="badge">'+n+'</span><div class="zm-draw">'+photo(item.pic,'Picture for question '+n)+'<div><p>Your sentence<br><span lang="zh">'+esc(a||'—')+'</span></p><p>Good answers<br><span lang="zh">'+item.model.map(esc).join('<br>')+'</span></p>'
   +(ok?'<div class="zm-opts" role="group" aria-label="Mark sentence '+n+'"><button type="button" class="u-option" data-action="zm-mark" data-key="'+key+'" data-k="1" aria-pressed="'+(m===true)+'">Mine is good</button><button type="button" class="u-option" data-action="zm-mark" data-key="'+key+'" data-k="0" aria-pressed="'+(m===false)+'">Not yet</button></div>'
    :'<p>No points: the sentence needs the word <span lang="zh">'+esc(item.word)+'</span>.</p>')+'</div></div></div>';
 }
 const missed=()=>M.test.flatMap(s=>items(s).filter((it,i)=>!it.word&&!right(it,M.answers[s.id+i])));
 /* HSK 1-3 words of two or more characters in the questions that went wrong: not studied yet first, HSK 3 before 2 and 1 */
 function wordsToPractise(){
  const text=missed().map(it=>[it.say,it.text,it.q,choices(it)&&!it.pics?choices(it)[it.a]:''].join(' ')).join(' '),seen=ZG.seen(),got=new Set(),level=(uDeck('zh')||{}).level||{};
  const list=ZG.words().filter(w=>w.hz.length>1&&level[w.hz]<4&&text.includes(w.hz)&&!got.has(w.hz)&&got.add(w.hz)).sort((a,b)=>level[b.hz]-level[a.hz]);
  return list.filter(w=>!seen[w.mid]).concat(list.filter(w=>seen[w.mid])).slice(0,10);
 }
 const totalHTML=()=>{
  const r=score(M.test,M.answers,M.marks),whole=M.test.length===M.all.length;
  return (whole?'<div class="zm-total">'+r.total+' / 300</div><p><b>'+(r.pass?'Pass':'Not yet')+'</b> · 180 to pass · an estimate, the real test weighs questions its own way</p>':'')
   +r.parts.map(p=>'<p>'+p.name+': '+p.n+' / '+p.of+' ('+p.points+' points)</p>').join('');};
 function resultHTML(){
  const each=f=>M.test.flatMap(s=>items(s).map((it,i)=>f(it,s.id+i,numberOf(s)+i+1))).join('');
  const own=each((it,key,n)=>it.word?sentenceHTML(it,key,n):''),wrong=each((it,key,n)=>it.word||right(it,M.answers[key])?'':reviewHTML(it,key,n)),words=wordsToPractise();
  return heading('Your score',paperName(),'<button class="btn btn-outline" data-page="zhgames">← Learn</button>')
   +'<div class="zm"><div class="panel"><div id="zmTotal" aria-live="polite">'+totalHTML()+'</div><div class="zm-opts">'
   +(words.length?'<button type="button" class="btn btn-primary" data-action="zm-words">Practise '+words.length+' words from my mistakes</button>':'')
   +'<button type="button" class="btn btn-outline" data-action="zm-again">Back to the test</button></div></div>'
   +(own?'<div class="panel"><h2>Mark your sentences</h2><p>Compare each one with the good answers. Is the grammar right, and does it fit the picture?</p>'+own+'</div>':'')
   +(wrong?'<div class="panel"><h2>To review</h2>'+wrong+'</div>':'')+'</div>';
 }
 function html(){
  const back='<button class="btn btn-outline" data-page="zhgames">← Learn</button>';
  if(M.error)return heading('HSK 3 test','',back)+'<div class="panel"><p>Could not load the test. Check your connection.</p><button class="btn btn-primary" data-action="zm-open">Try again</button></div>';
  if(!M.all)return heading('HSK 3 test','',back)+'<div class="panel"><p>Loading…</p></div>';
  if(M.at<0)return heading('HSK 3 test','Same question types as the 2026 test. Practice papers, not official ones.',back)
   +'<div class="panel zm"><div class="zm-opts" role="group" aria-label="Paper">'+FILES.map((f,k)=>'<button type="button" class="u-option" data-action="zm-paper" data-k="'+k+'" aria-pressed="'+(k===M.paper)+'">Paper '+(k+1)+'</button>').join('')+'</div>'+M.all.map((s,k)=>'<div class="zm-row"><p><b>'+s.name+'</b><br>'+items(s).length+' questions · '+s.minutes+' minutes</p><button type="button" class="btn btn-outline" data-action="zm-begin" data-k="'+k+'" aria-label="Start '+s.name+' only">Start</button></div>').join('')
   +'<button type="button" class="btn btn-primary" data-action="zm-begin">Start the whole test</button>'
   +'<div class="zm-row zm-oral"><p><b>Speaking</b><br>A separate test · 15 questions · 15 minutes</p><button type="button" class="btn btn-outline" data-action="zm-oral" aria-label="Start Speaking">Start</button></div>'
   +'<p>Turn your sound on. Each recording in Listening plays twice, like the real test. Closing the page loses your answers.</p></div>';
  return M.at<M.test.length?sectionHTML():resultHTML();
 }
 function paint(){
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='HSK 3 test';
  document.getElementById('mainContent').innerHTML=html();
  if(M.test)label();
 }
 document.addEventListener('input',e=>{if(e.target.classList.contains('zm-in'))M.answers[e.target.dataset.key]=e.target.value;});
 const css=document.createElement('style');
 css.textContent='.zm{max-width:760px}.zm .panel{margin-bottom:16px}.zm h2{font-size:18px;margin:0 0 14px}.zm-q{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:start;padding:16px 0;border-top:1px solid var(--line)}'
  +'.zm-q p{margin:0 0 10px}body.wn-zh #mainContent .zm .zm-q p.zm-text{font-size:20px!important;line-height:1.7}body.wn-zh .zm .zm-q [lang=zh]{font-size:20px;color:var(--text)}'
  +'.zm-opts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}body.wn-zh .zm .zm-opts .u-option{width:auto;min-width:96px;min-height:44px;font-size:18px;margin:0}body.wn-zh .zm .zm-opts .zm-letter{flex:1 1 0;min-width:0;max-width:48px;padding:8px 0;text-align:center;justify-content:center}.zm .zm-letters{flex-wrap:nowrap;gap:6px}'
  +'.zm-line{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px}.zm-line .btn{min-width:132px}.zm-line .zm-letters{flex:1 1 250px;margin:0}'
  +'body.wn-zh .zm .u-option[aria-pressed=true]{outline:2px solid var(--focus)!important;outline-offset:-2px;background:color-mix(in srgb,var(--focus) 14%,var(--panel))!important}'
  +'.zm-pics{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}.zm-pics figure{margin:0;text-align:center}.zm-pics figcaption{font-weight:600;padding-top:4px}.zm img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:var(--r-s);display:block}'
  +'.zm-bank{list-style:none;margin:0 0 16px;padding:0;font-size:20px;line-height:1.8}.zm-bank b{display:inline-block;min-width:22px}.zm-words{display:flex;flex-wrap:wrap;gap:4px 24px}'
  +'.zm-in{width:120px;font-size:24px;min-height:48px;text-align:center}.zm-draw{display:grid;grid-template-columns:200px minmax(0,1fr);gap:16px}textarea.zm-in{width:100%;height:auto;font-size:20px;text-align:left;padding:10px;resize:vertical}'
  +'.zm-pair{display:flex;flex-wrap:wrap;gap:8px 32px}.zm-pair img{width:150px}.zm-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}.zm-row p{margin:0}.zm-oral{border-top:1px solid var(--line);margin-bottom:16px}.zm-row~.btn-primary{margin:16px 0}'
  +'body.wn-zh .zm .zm-total{font-size:40px;color:var(--text);font-weight:800;margin:0}.zm-clock{font-size:18px;font-variant-numeric:tabular-nums}'
  +'@media(max-width:560px){.zm-pics{grid-template-columns:repeat(2,1fr);gap:8px}.zm-draw{grid-template-columns:1fr}.zm-draw>img{max-width:240px}}';
 document.head.appendChild(css);
 (window.WordNestZhTiles=window.WordNestZhTiles||[]).push('<button class="zg-mode" data-action="zm-open"><span class="zg-ic" aria-hidden="true">📝</span><b>HSK 3 test</b><small>Timed practice paper with your score</small></button>');
 const baseRender=render;
 render=function(){if(ui.page==='zhmock')return paint();stop();return baseRender();};
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action,key=el.dataset.key,k=+el.dataset.k;
  if(a==='zm-open'){ui.page='zhmock';if(!M.all)load(M.paper);paint();window.scrollTo({top:0,behavior:'instant'});return;}
  if(a==='zm-paper'){load(k);paint();return;}
  if(a==='zm-oral'){WordNestOral.begin(M.papers[M.paper].speaking,paperName());return;}
  if(a==='zm-begin'){M.test=el.dataset.k===undefined?M.all:[M.all[k]];M.answers={};M.marks={};M.heard={};clearInterval(M.timer);M.timer=setInterval(tick,1000);go(0);return;}
  if(a==='zm-again'){stop();M.at=-1;M.end=0;paint();return;}
  if(a==='zm-next'){
   const sec=M.test[M.at],open=items(sec).filter((it,i)=>{const v=M.answers[sec.id+i];return v===undefined||v==='';}).length;
   if(open&&!confirm(open+' questions are not answered. Go on anyway?'))return;
   go(M.at+1);return;
  }
  if(a==='zm-play'){const s=M.test.find(s=>key.startsWith(s.id));play(key,items(s)[+key.slice(s.id.length)].say,M.at<M.test.length?2:1);return;}
  if(a==='zm-pick'){M.answers[key]=k;el.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));return;}
  if(a==='zm-mark'){M.marks[key]=k===1;el.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));document.getElementById('zmTotal').innerHTML=totalHTML();return;}
  if(a==='zm-words'){stop();const list=wordsToPractise();ZG.state.miss=false;ZG.start('meaning',list);ui.page='zhgames';render();window.scrollTo({top:0,behavior:'instant'});return;}
  return baseHandle(el);
 };
})();
