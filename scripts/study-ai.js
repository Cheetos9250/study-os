/* Small AI helpers (OpenRouter through workers/os-ai). No chat, nothing saved: the answer is shown under the button that asked.
   Shown only when this device is signed in to cloud sync; the OpenRouter key is in the Worker, never here.
   Sent: the lesson text of one chapter (recap, quiz), one word (examples) or one word and the typed sentence (check). */
(function(root,factory){
 'use strict';const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.StudyAI=api;
})(typeof window!=='undefined'?window:null,function(root){
 'use strict';
 const API='https://study-os-ai.kasidit09022550.workers.dev/ai';
 const SYNC='https://vocabloom-progress-cas-prod.kasidit09022550.workers.dev',LSK='study-sync-progress-key-v1';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function key(){
  try{const e=JSON.parse(root.localStorage.getItem(LSK)||'null');
   return e&&(e.endpoint===SYNC||e.endpoint===root.location.origin+'/sync')&&typeof e.key==='string'&&!(e.exp&&e.exp<Date.now())?e.key.trim():'';}
  catch{return '';}
 }
 const ready=()=>!!key();
 async function ask(task,input){
  let r,j;
  try{r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','X-Sync-Key':key()},body:JSON.stringify({...input,task}),signal:AbortSignal.timeout(100000)});j=await r.json();}
  catch{throw Error('Could not reach the AI. Check your connection and try again.');}
  if(!r.ok)throw Error(j.message||'AI is not available right now.');
  return j;
 }
 /* plain text of a lesson section row (cards, examples, tables), without the page's ** and == marks */
 function lessonText(rows){
  const out=[],walk=v=>{if(typeof v==='string')out.push(v);else if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')Object.values(v).forEach(walk);};
  rows.forEach(s=>walk([s.h,s.intro,(s.cards||[]).map(c=>[c.t,(c.items||[]).map(i=>i[1])]),s.p,s.f,s.ex,(s.tables||[]).map(t=>[t.t,t.head&&t.head.join(' | '),(t.rows||[]).map(r=>r.join(' | '))]),(s.rows||[]).map(r=>r.join(': ')),s.tip]));
  return out.join('\n').replace(/\*\*|==/g,'').slice(0,40000);
 }
 const NOTE='<p class="ai-note">Made by AI. It can be wrong: check it against the lesson.</p>';
 /* run one request: the button waits, the answer or the error goes into `out` */
 async function run(btn,out,task,input,draw){
  if(btn.getAttribute('aria-busy')==='true')return;
  btn.setAttribute('aria-busy','true');btn.disabled=true;
  out.innerHTML='<p>Working… this can take up to a minute.</p>';
  try{const j=await ask(task,input);if(out.isConnected)draw(j);}
  catch(e){if(out.isConnected)out.innerHTML='<p role="alert">'+esc(e.message)+'</p>';}
  finally{btn.disabled=false;btn.removeAttribute('aria-busy');}
 }
 function drawQuiz(out,questions){
  out.innerHTML=NOTE+'<ol class="ai-quiz">'+questions.map((q,i)=>{
   const order=q.options.map((_,k)=>k).map(k=>[Math.random(),k]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);          // models like to put the right answer first
   return '<li data-i="'+i+'"><p>'+esc(q.q).replace(/\n/g,'<br>')+'</p><div class="ai-opts">'+order.map(k=>'<button type="button" class="btn" data-k="'+k+'">'+esc(q.options[k])+'</button>').join('')+'</div><div class="ai-why" aria-live="polite"></div></li>';}).join('')+'</ol>';
  out.querySelector('.ai-quiz').onclick=e=>{
   const b=e.target.closest('[data-k]');if(!b)return;
   const li=b.closest('li'),q=questions[+li.dataset.i],ok=+b.dataset.k===q.answer;
   li.querySelectorAll('[data-k]').forEach(x=>{x.disabled=true;if(+x.dataset.k===q.answer)x.classList.add('ai-right');});
   if(!ok)b.classList.add('ai-wrong');
   li.querySelector('.ai-why').innerHTML='<p><b>'+(ok?'Correct':'Not quite')+'</b> '+esc(q.why).replace(/\n/g,'<br>')+'</p>';
  };
 }
 function css(){
  if(document.getElementById('studyAiCss'))return;
  const s=document.createElement('style');s.id='studyAiCss';
  s.textContent='.ai-row{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.ai-row .btn{min-height:44px}.ai-out{overflow-wrap:anywhere}.ai-out:empty{display:none}.ai-out{margin:0 0 18px}.ai-note{font-size:13px;color:var(--muted)}'
   +'.ai-quiz{padding-left:22px;margin:0}.ai-quiz li{margin:0 0 20px}.ai-quiz p{margin:0 0 8px}.ai-opts{display:grid;gap:8px}.ai-opts .btn{min-height:44px;text-align:left;justify-content:flex-start;white-space:normal;height:auto;opacity:1}'
   +'.ai-opts .btn.ai-right{outline:2px solid #1c7c4a}.ai-opts .btn.ai-wrong{outline:2px solid #b3261e}.ai-why{margin-top:8px}'
   +'.zd-ex:has(.ai-word){flex-wrap:wrap}.zd-ex>p:first-child{flex:1 1 0}.ai-word{flex:0 0 100%;min-width:0;overflow-wrap:anywhere}.ai-word form{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px}.ai-word input{flex:1 1 200px;min-width:0;min-height:44px;font-size:16px}.ai-word .btn{min-height:44px}';
  document.head.appendChild(s);
 }
 /* Lessons tab, one chapter open: two buttons above the lesson */
 function lesson(box,input){
  if(!box)return;
  if(!input||!ready()){box.innerHTML='';return;}
  css();
  box.innerHTML='<div class="ai-row"><button type="button" class="btn" data-ai="recap">AI recap</button><button type="button" class="btn" data-ai="quiz">5 AI questions</button></div><div class="ai-out" aria-live="polite"></div>';
  const out=box.querySelector('.ai-out');
  box.querySelector('.ai-row').onclick=e=>{
   const b=e.target.closest('[data-ai]');if(!b)return;
   const both=[...box.querySelectorAll('[data-ai]')];if(both.some(x=>x.disabled))return;
   run(b,out,b.dataset.ai,input,j=>{if(b.dataset.ai==='quiz')drawQuiz(out,j.questions);else out.innerHTML='<ul>'+j.points.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ul>'+NOTE;});
  };
 }
 /* Language OS, a Chinese word opened in Words: more sentences, and a check of the learner's own sentence */
 function word(box,w){
  if(!ready())return;
  css();
  const d=document.createElement('div');d.className='ai-word';
  d.innerHTML='<form><input class="search-input" lang="zh" maxlength="200" placeholder="Your sentence with '+esc(w)+'" aria-label="Your sentence with '+esc(w)+'" autocomplete="off"><button type="submit" class="btn btn-outline">Check</button><button type="button" class="btn btn-outline" data-more>AI examples</button></form><div class="ai-out" aria-live="polite"></div>';
  box.appendChild(d);
  const out=d.querySelector('.ai-out'),form=d.querySelector('form'),check=form.querySelector('[type=submit]'),more=form.querySelector('[data-more]'),busy=()=>check.disabled||more.disabled;
  form.onsubmit=e=>{e.preventDefault();const sentence=form.querySelector('input').value.trim();
   if(busy())return;
   if(!/\p{Script=Han}/u.test(sentence)){out.innerHTML='<p>Type a Chinese sentence first.</p>';return;}
   run(check,out,'check',{word:w,sentence},j=>{out.innerHTML='<p><b>'+(j.ok?'Correct':'Needs a fix')+'</b>'+(j.ok?'':'<br><span lang="zh">'+esc(j.fixed)+'</span>')+'<br>'+esc(j.note)+'</p><p class="ai-note">Checked by AI. It can be wrong.</p>';});};
  more.onclick=()=>{if(!busy())run(more,out,'examples',{word:w},j=>{out.innerHTML=j.sentences.map(s=>'<p><b lang="zh">'+esc(s.zh)+'</b><br>'+esc(s.pinyin)+'<br>'+esc(s.en)+'</p>').join('')+'<p class="ai-note">Made by AI. It can be wrong.</p>';});};
 }
 return {ready,ask,lessonText,lesson,word};
});
