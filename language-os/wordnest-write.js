/* Language OS Chinese writing practice (Learn → Write): see pinyin and meaning, write the word stroke by stroke
   with a finger or Apple Pencil. Stroke checking is Hanzi Writer (vendor/, MIT); stroke data in data/hanzi/
   (Make Me a Hanzi, Arphic Public License, built by scripts/build-hanzi.cjs). A finished word is recorded in the
   Chinese schedule like a game answer. Nothing new is stored. */
'use strict';
(function(){
 const ROUND=10;
 const file=c=>c.codePointAt(0).toString(16)+'.json';
 const hanOnly=s=>String(s).match(/\p{Script=Han}/gu)||[];
 /* due words first, then new ones, then the rest, keeping deck order inside each group */
 function pick(words,srs,now,n){
  const rank=w=>!srs[w.mid]?1:Number(srs[w.mid].due||0)<=now?0:2;
  return words.filter(w=>hanOnly(w.hz).length).sort((a,b)=>rank(a)-rank(b)).slice(0,n);
 }
 if(typeof module==='object'&&module.exports){module.exports={file,hanOnly,pick};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||!window.WordNestZhGames)return;
 const ZG=window.WordNestZhGames;
 const W={items:[],i:0,c:0,mistakes:0,done:false};
 let writer=null,library=null,guide=true;                           // faint character to trace; the button hides it
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function loadLibrary(){
  if(!library)library=new Promise((ok,fail)=>{
   const s=document.createElement('script');s.src='./vendor/hanzi-writer.min.js';s.onload=ok;
   s.onerror=()=>{library=null;s.remove();fail(Error('load'));};
   document.head.append(s);
  });
  return library;
 }
 function start(){
  const cat=ZG.state.cat,list=ZG.words().filter(w=>ZG.inCat(w,cat));
  Object.assign(W,{items:pick(list,ZG.srs().s,Date.now(),ROUND),i:0,c:0,mistakes:0,done:false});
 }
 function quiz(){
  W.s=0;                                                            // the stroke to write next
  writer.quiz({showHintAfterMisses:2,
   onCorrectStroke:d=>{W.s=d.strokeNum+1;},
   onMistake:()=>{W.mistakes++;},
   onComplete:()=>{
    const w=W.items[W.i],chars=hanOnly(w.hz),mine=writer;
    setTimeout(()=>{
     if(writer!==mine||ui.page!=='zhwrite')return;                 // left the page meanwhile
     if(W.c+1<chars.length){W.c++;paint();return;}
     W.done=true;ZG.record(w,W.mistakes<=chars.length);ZG.say(w.hz);paint();
    },700);
   }});
 }
 async function draw(){
  const box=document.getElementById('zwBox'),w=W.items[W.i];
  if(!box||!w)return;
  const char=hanOnly(w.hz)[W.c];
  try{await loadLibrary();}catch{box.textContent='Could not load writing practice. Check your connection.';return;}
  if(!box.isConnected)return;
  const color=(name,fallback)=>getComputedStyle(document.body).getPropertyValue(name).trim()||fallback;
  const size=box.clientWidth;
  box.innerHTML='';
  writer=window.HanziWriter.create(box,char,{width:size,height:size,padding:12,showCharacter:false,
   showOutline:guide,
   strokeColor:color('--text','#1d1d28'),outlineColor:'rgba(128,128,145,.35)',drawingColor:color('--lo-blue','#1c64d9'),drawingWidth:22,
   charDataLoader:(c,ok,fail)=>{fetch('../data/hanzi/'+file(c)).then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(ok,fail);},
   onLoadCharDataError:()=>{box.textContent='No stroke data for this character. Tap Skip.';}});
  quiz();
 }
 /* Strokes drawn on the iPad (wordnest-board.js) are replayed as mouse input on the writer */
 /* the writer only keeps correct strokes, so show the raw ink too: every stroke from the iPad is seen */
 function showInk(box,points){
  const ns='http://www.w3.org/2000/svg',ink=document.createElementNS(ns,'svg'),line=document.createElementNS(ns,'polyline');
  ink.setAttribute('class','zw-ink');ink.setAttribute('viewBox','0 0 100 100');
  line.setAttribute('points',points.map(p=>p[0]*100+','+p[1]*100).join(' '));
  ink.append(line);box.append(ink);
  setTimeout(()=>ink.remove(),2500);
 }
 function remoteStroke(points){
  const svg=!W.done&&document.querySelector('#zwBox svg');
  if(!svg)return;
  showInk(svg.closest('#zwBox'),points);
  const r=svg.getBoundingClientRect();
  const fire=(target,type,p)=>target.dispatchEvent(new MouseEvent(type,{bubbles:true,cancelable:true,clientX:r.left+p[0]*r.width,clientY:r.top+p[1]*r.height}));
  fire(svg,'mousedown',points[0]);
  points.slice(1).forEach(p=>fire(svg,'mousemove',p));
  fire(document,'mouseup',points[points.length-1]);
 }
 function html(){
  const board=window.WordNestBoard?WordNestBoard.html():'';
  const back='<button class="btn btn-outline" data-page="zhgames">← Learn</button>';
  const w=W.items[W.i];
  if(!w)return heading('Write','',back)+'<div class="panel"><h3>'+(W.items.length?'Round finished':'No words here yet')+'</h3><button class="btn btn-primary mt20" data-action="zw-start">New round</button></div>';
  const chars=hanOnly(w.hz);
  return heading('Write','',back)+'<div class="panel zw"><p class="zw-n">'+(W.i+1)+' / '+W.items.length+'</p><p class="zw-py">'+esc(w.py)+'</p><p>'+esc(ZG.meaning(w))+'</p>'
   +'<p class="zw-chars" lang="zh">'+chars.map((c,i)=>'<span>'+(W.done||i<W.c?esc(c):'＿')+'</span>').join('')+'</p>'
   +(W.done?'<div class="zw-big" lang="zh">'+esc(w.hz)+'</div><div class="pill-row zw-row"><button class="btn btn-outline" data-action="zw-say">♫ Listen</button><button class="btn btn-primary" data-action="zw-next">Next →</button></div>'
    :'<div id="zwBox" class="zw-box" role="img" aria-label="Writing area"></div><div class="pill-row zw-row"><button class="btn btn-outline" data-action="zw-say">♫ Listen</button><button class="btn btn-outline" data-action="zw-show">Show me</button><button class="btn btn-outline" data-action="zw-guide">'+(guide?'Hide guide':'Show guide')+'</button><button class="btn btn-outline" data-action="zw-next">Skip</button></div>')
   +board+'</div>';
 }
 function paint(){
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='Write';
  writer=null;
  document.getElementById('mainContent').innerHTML=html();
  if(!W.done)draw();
 }
 const css=document.createElement('style');
 css.textContent='.zw{max-width:480px;text-align:center}.zw p{margin:2px 0}.zw-n{color:var(--muted);font-size:13px}.zw-py{font-size:24px;font-weight:800}'
  +'.zw-chars{font-size:26px;letter-spacing:.2em;min-height:36px}.zw-ink{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;fill:none;stroke:var(--lo-blue,#1c64d9);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;animation:zwink 2.5s forwards}@keyframes zwink{70%{opacity:1}to{opacity:0}}.zw-box{position:relative;width:min(320px,100%);aspect-ratio:1;margin:10px auto;border:1px solid var(--line);border-radius:var(--r,22px);background:var(--bg);'
  +'touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;display:flex;align-items:center;justify-content:center}'
  +'.zw-big{font:700 clamp(60px,16vw,110px)/1.4 "Noto Sans SC","PingFang SC",system-ui,sans-serif}.zw-row{justify-content:center;flex-wrap:wrap}';
 document.head.appendChild(css);
 (window.WordNestZhTiles=window.WordNestZhTiles||[]).push('<button class="zg-mode" data-action="zw-start"><span class="zg-ic" aria-hidden="true">✍️</span><b>Write</b><small>Draw each character stroke by stroke</small></button>');
 if(window.WordNestBoard)WordNestBoard.connect({
  stroke:remoteStroke,
  next:()=>{if(W.done)handleAction({dataset:{action:'zw-next'}});},
  open:()=>ui.page==='zhwrite',
  guide:()=>guide&&!W.done&&W.items[W.i]?{guide:hanOnly(W.items[W.i].hz)[W.c],at:W.s||0}:{guide:'',at:0},
  repaint:()=>{if(ui.page==='zhwrite')paint();}});
 const baseRender=render;
 render=function(){if(ui.page==='zhwrite')return paint();return baseRender();};
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action;
  if(a==='zw-start'){start();ui.page='zhwrite';paint();window.scrollTo({top:0,behavior:'instant'});return;}
  if(a==='zw-next'){W.i++;W.c=0;W.mistakes=0;W.done=false;paint();return;}
  if(a==='zw-say'){const w=W.items[W.i];if(w)ZG.say(w.hz);return;}
  if(a==='zw-guide'){
   guide=!guide;el.textContent=guide?'Hide guide':'Show guide';
   if(writer)guide?writer.showOutline():writer.hideOutline();
   return;
  }
  if(a==='zw-show'){
   if(!writer)return;
   const mine=writer;W.mistakes+=99;                               // shown the answer: counts as a miss
   mine.cancelQuiz();mine.animateCharacter({onComplete:()=>{setTimeout(()=>{if(writer===mine){mine.hideCharacter();quiz();}},600);}});
   return;
  }
  return baseHandle(el);
 };
})();
