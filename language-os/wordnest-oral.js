/* Language OS Chinese: HSK 3 speaking practice, opened from the HSK 3 test page (wordnest-mock.js), with the parts and times of the
   HSK 3.0 level 3 speaking sample paper on chinesetest.cn (checked 25 Dec 2026): 8 sentences to repeat (10 s each), 5 pictures
   (15 s each), 2 questions (3 min to prepare, 90 s to answer). The questions are the "speaking" part of a hsk3-mock file.
   The microphone records only while the answer clock runs; the recording stays in memory until the next question, so the owner can
   hear it next to the model answer and mark it. Nothing is saved or sent. Without a microphone the clocks still work. */
'use strict';
(function(){
 /* the 15 questions in one list */
 const questions=sp=>[...sp.repeat.map(say=>({kind:'repeat',say,secs:10})),...sp.pics.map(p=>({kind:'pic',...p,secs:15})),...sp.ask.map(a=>({kind:'ask',q:a.q,model:[a.model],prep:180,secs:90}))];
 if(typeof module==='object'&&module.exports){module.exports={questions};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||!window.WordNestZhGames)return;
 const ZG=window.WordNestZhGames;
 /* step: ready → (prep) → speak → done; run: a new number makes late sounds and microphones of an old step harmless */
 const O={list:null,name:'',i:0,step:'ready',end:0,timer:0,run:0,rec:null,url:'',audio:null,marks:[],mic:null,play:false,tell:0,btn:null};          // mic: null until the browser has answered, false = no microphone
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const HOW={repeat:'Listen once, then say the sentence. You have 10 seconds.',pic:'Say one or two sentences about the picture. You have 15 seconds.',ask:'Prepare for up to 3 minutes, then answer for up to 90 seconds.'};
 const media=()=>navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder?navigator.mediaDevices.getUserMedia({audio:true}):Promise.reject(Error('no microphone'));
 const free=stream=>stream.getTracks().forEach(t=>t.stop());
 /* the model answer, one sentence at a time: some browsers stop in the middle of a long text. The same button stops it */
 function untell(){O.tell++;ZG.hush();if(O.btn)O.btn.textContent='♫ Play';O.btn=null;}
 function tell(el,text){
  const again=el===O.btn;untell();if(again)return;
  const run=O.tell,list=text.match(/[^。！？]+[。！？]*/g);O.btn=el;el.textContent='■ Stop';
  (function read(n){
   if(n===list.length){untell();return;}
   ZG.say(list[n],.9,ok=>{if(run!==O.tell)return;if(ok)read(n+1);else{untell();toast('Could not play the sound. Try again.');}});
  })(0);
 }
 function drop(){if(O.audio){O.audio.pause();O.audio=null;}if(O.url)URL.revokeObjectURL(O.url);O.url='';}
 /* leave the current step: no clock, no voice, no open microphone */
 function quiet(){O.run++;O.end=0;O.play=false;clearInterval(O.timer);untell();if(O.audio)O.audio.pause();if(O.rec){const r=O.rec;O.rec=null;if(r.state!=='inactive')r.stop();}}
 function clock(secs,over){
  O.end=Date.now()+secs*1000;clearInterval(O.timer);
  O.timer=setInterval(()=>{
   if(ui.page!=='zhoral'){leave();return;}
   const el=document.getElementById('zoClock');if(el)el.textContent=left();
   if(Date.now()>=O.end)over();
  },250);
 }
 const left=()=>{const s=Math.max(0,Math.ceil((O.end-Date.now())/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 function leave(){quiet();drop();O.list=null;}
 function begin(sp,name){
  leave();Object.assign(O,{list:questions(sp),name,i:0,step:'ready',marks:[],mic:null});ui.page='zhoral';paint();window.scrollTo({top:0,behavior:'instant'});
  /* ask for the microphone now, so the question of the browser does not eat the first 10 seconds */
  media().then(s=>{free(s);O.mic=true;},()=>{O.mic=false;}).then(()=>{if(ui.page==='zhoral'&&O.step==='ready'&&!O.play)paint();});
 }
 function listen(){
  quiet();const run=O.run;O.play=true;paint();
  ZG.say(O.list[O.i].say,.9,ok=>{
   if(run!==O.run)return;
   if(ok){speak();return;}
   O.play=false;paint();toast('Could not play the sound. Try again.');
  });
 }
 function prepare(){quiet();O.step='prep';clock(O.list[O.i].prep,speak);paint();}
 function speak(){
  quiet();drop();const run=O.run;O.step='speak';
  const go=()=>{clock(O.list[O.i].secs,finish);paint();};
  if(O.mic===false){go();return;}
  let stream=null;
  media().then(got=>{
   stream=got;
   if(run!==O.run){free(stream);return;}
   O.mic=true;
   const rec=O.rec=new MediaRecorder(stream),parts=[],i=O.i;
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
   rec.onstop=()=>{free(stream);if(!parts.length||!O.list||O.i!==i||O.step!=='done')return;O.url=URL.createObjectURL(new Blob(parts,{type:rec.mimeType}));paint();};
   rec.start();go();
  }).catch(()=>{if(stream)free(stream);if(run===O.run){O.mic=false;O.rec=null;go();}});
 }
 function finish(){quiet();O.step='done';paint();}
 function next(){quiet();drop();O.i++;O.step='ready';paint();window.scrollTo({top:0,behavior:'instant'});}
 const btn=(a,t,main,more)=>'<button type="button" class="btn '+(main?'btn-primary':'btn-outline')+'" data-action="'+a+'"'+(more||'')+'>'+t+'</button>';
 const line=(t,n)=>'<div class="zo-line"><p lang="zh" class="zm-text">'+esc(t)+'</p>'+btn('zo-model','♫ Play',false,' data-n="'+n+'"')+'</div>';
 const models=it=>it.model||[it.say];
 const good=()=>O.marks.filter(Boolean).length;
 function stepHTML(it){
  const now='<p class="zo-clock" id="zoClock" role="timer">'+left()+'</p>';
  if(O.step==='prep')return now+'<p>Think of what to say.</p><div class="zm-opts">'+btn('zo-speak','Start speaking',true)+'</div>';
  if(O.step==='speak')return now+'<p role="status"><b>Speak now</b>'+(O.mic?' · recording':' · no microphone, so you cannot hear yourself after this')+'</p><div class="zm-opts">'+btn('zo-done','Done',true)+'</div>';
  if(O.step==='done'){const m=O.marks[O.i];
   return '<p><b>'+(it.kind==='repeat'?'The sentence':it.kind==='ask'?'A good answer':'Good answers')+'</b></p>'+models(it).map(line).join('')
    +(O.url?'<div class="zm-opts">'+btn('zo-me','▶ Hear myself')+'</div>':'')
    +'<div class="zm-opts" role="group" aria-label="Mark your answer">'+[[1,'Mine is good',true],[0,'Not yet',false]].map(([k,t,v])=>'<button type="button" class="u-option" data-action="zo-mark" data-k="'+k+'" aria-pressed="'+(m===v)+'">'+t+'</button>').join('')+'</div>'
    +'<div class="zm-opts">'+btn('zo-next',O.i===O.list.length-1?'See my result':'Next →',true)+'</div>';}
  return '<div class="zm-opts">'+(it.kind==='repeat'?btn('zo-listen',O.play?'Playing…':'♫ Play',true,O.play?' disabled':''):it.kind==='ask'?btn('zo-prep','Start preparing',true)+btn('zo-speak','Start speaking'):btn('zo-speak','Start speaking',true))+'</div>';
 }
 function html(){
  const back=btn('zo-close','← HSK 3 test');
  if(O.i>=O.list.length)return heading('Speaking result',O.name,back)+'<div class="zm"><div class="panel"><div class="zm-total">'+good()+' / '+O.list.length+'</div><p>answers you marked as good</p></div>'
   +(good()<O.list.length?'<div class="panel"><h2>Practise again</h2>'+O.list.map((it,i)=>O.marks[i]?'':'<div class="zm-q"><span class="badge">'+(i+1)+'</span><div>'+(it.pic?'<img class="zo-pic" src="./pics/scene/'+it.pic+'.jpg" alt="Picture for question '+(i+1)+'">':'')+(it.q?'<p lang="zh" class="zm-text"><b>'+esc(it.q)+'</b></p>':'')+line(models(it)[0],i+':0')+'</div></div>').join('')+'</div>':'')+'</div>';
  const it=O.list[O.i];
  return heading('Speaking',O.name+' · Question '+(O.i+1)+' of '+O.list.length,back)
   +'<div class="zm"><div class="panel"><p>'+HOW[it.kind]+'</p>'+(it.pic?'<img class="zo-pic" src="./pics/scene/'+it.pic+'.jpg" alt="Picture to talk about">':'')+(it.q?'<p lang="zh" class="zm-text"><b>'+esc(it.q)+'</b></p>':'')+stepHTML(it)+'</div></div>';
 }
 function paint(){
  if(!O.list)return;
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='HSK 3 speaking';
  document.getElementById('mainContent').innerHTML=html();
 }
 const css=document.createElement('style');
 css.textContent='.zm .zo-pic{width:100%;max-width:420px;margin:0 0 14px}.zo-line{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--line)}.zo-line .btn{flex:none}.zm-q .zo-line{border:0;padding:0}'
  +'body.wn-zh #mainContent .zm p.zm-text{font-size:20px!important;line-height:1.7;margin:0;color:var(--text)}body.wn-zh #mainContent .zm p.zo-clock{font-size:40px!important;font-weight:700;margin:0;color:var(--text);font-variant-numeric:tabular-nums}';
 document.head.appendChild(css);
 window.WordNestOral={begin};
 const baseRender=render;
 render=function(){if(ui.page==='zhoral'&&O.list)return paint();if(O.list)leave();return baseRender();};
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action;
  if(a==='zo-close'){leave();el.dataset.action='zm-open';return handleAction(el);}
  if(a==='zo-listen')return listen();
  if(a==='zo-prep')return prepare();
  if(a==='zo-speak')return speak();
  if(a==='zo-done')return finish();
  if(a==='zo-next')return next();
  if(a==='zo-me'){untell();if(O.audio)O.audio.pause();O.audio=new Audio(O.url);O.audio.play().catch(()=>toast('Could not play your recording'));return;}
  if(a==='zo-model'){if(O.audio)O.audio.pause();const [x,y]=el.dataset.n.includes(':')?el.dataset.n.split(':'):[O.i,el.dataset.n];tell(el,models(O.list[+x])[+y]);return;}
  if(a==='zo-mark'){O.marks[O.i]=el.dataset.k==='1';el.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));return;}
  return baseHandle(el);
 };
})();
