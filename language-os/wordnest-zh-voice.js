(function(){
 'use strict';
 const T=typeof module==='object'&&module.exports?require('./wordnest-tone.js'):window.WordNestTone;
 const spoken=w=>T.sandhi(T.tones(w.py),w.hz);
 const pair=w=>spoken(w).join('-');
 function valid(w,n){
  if(!w.hz||!w.py||Array.from(w.hz).length!==n)return false;
  const parts=w.py.trim().split(/\s+/);
  return parts.length===n&&parts.every(s=>/^[a-z\u0300-\u036f]+$/i.test(s.normalize('NFD'))&&/[a-z]/i.test(s));
 }
 function shuffle(list,rand){
  const out=list.slice();
  for(let i=out.length-1;i>0;i--){
   const j=Math.floor(rand()*(i+1));
   [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
 }
 const pairs=[];
 for(let a=1;a<=4;a++)for(let b=1;b<=5;b++)if(a!==3||b!==3)pairs.push(a+'-'+b);
 function pairRound(words,rand,n,learned=()=>false){
  const pool=shuffle(words.filter(w=>valid(w,2)&&pairs.includes(pair(w))),rand);
  const first=[],more=[],used=new Set();
  const priority=(a,b)=>Number(!!learned(b))-Number(!!learned(a));
  // Give each pair one place before filling gaps, preferring learned words on ties.
  for(const w of pool.sort(priority)){
   const key=pair(w);
   if(used.has(key))more.push(w);
   else{used.add(key);first.push(w);}
  }
  return first.concat(more).slice(0,n).sort(priority).map(w=>{
   const right=pair(w);
   const near=pairs.filter(p=>p!==right&&(p[0]===right[0]||p[2]===right[2]));
   const wrong=shuffle(near,rand).slice(0,2);
   const rest=pairs.filter(p=>p!==right&&!wrong.includes(p));
   return {w,right,options:shuffle([right,...wrong,rest[Math.floor(rand()*rest.length)]],rand)};
  });
 }
 function sandhiLine(w){
  const written=T.tones(w.py).join(' + '),said=spoken(w).join(' + ');
  return written===said?'':'เขียน '+written+' แต่พูดเป็น '+said;
 }
 // A break in voicing should leave a gap, not a line across the silence.
 function lines(curve){
  const parts=[];
  let points=[];
  curve.forEach((v,i)=>{
   if(!Number.isFinite(v)){points=[];return;}
   if(!points.length)parts.push(points);
   points.push([4+112*i/Math.max(1,curve.length-1),4+14*(5-v)]);
  });
  return parts;
 }
 if(typeof module==='object'&&module.exports){module.exports={pairRound,sandhiLine,lines};return;}
 const ZG=window.WordNestZhGames;
 if(!ZG||!T||window.WORDNEST?.lang!=='zh')return;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const tips=['','ลากเสียงสูงเรียบ','ไต่ขึ้นเหมือนถามว่า "หือ?"','กดเสียงต่ำไว้','ทิ้งลงเร็ว','สั้นและเบา'];
 const main=document.getElementById('mainContent');
 let game,run=0,timer,ctx,stream,source,processor;
 const mids=[];          // middle pitch of the last attempts, in memory only: after three, scores also use how high the voice is
 const active=()=>game&&ui.page===game.page;
 function stop(){
  run++;
  clearTimeout(timer);
  ZG.hush();
  if(processor){processor.onaudioprocess=null;processor.disconnect();}
  if(source)source.disconnect();
  if(stream)stream.getTracks().forEach(t=>t.stop());
  if(ctx)ctx.close().catch(()=>{});
  ctx=stream=source=processor=null;
  if(game)game.recording=false;
 }
 function start(page,word){
  stop();
  const back=active()?game.back:ui.page||'home';
  const deck=uDeck('zh'),level=deck?.level||{},seen=deck?ZG.seen():{},now=Date.now(),s=deck?ZG.srs().s:{};
  const pool=ZG.words().filter(w=>level[w.hz]>=1&&level[w.hz]<=3);
  const rank=w=>{
   if(w.hz===word)return -1;
   const due=s[w.mid]&&Number(s[w.mid].due||0)<=now;
   return (seen[w.mid]?0:2)+(due?0:1);
  };
  const items=page==='zhpairs'?pairRound(pool,Math.random,10,w=>seen[w.mid]):
   shuffle(pool.filter(w=>(valid(w,1)||valid(w,2))&&spoken(w)[0]!==5),Math.random).sort((a,b)=>rank(a)-rank(b)).slice(0,10).map(w=>({w}));
  game={page,back,items,i:0,miss:[],correct:0};
  ui.page=page;
  open();
 }
 function open(){
  stop();
  Object.assign(game,{answer:null,result:null,samples:null,error:''});
  render();
  window.scrollTo({top:0,behavior:'instant'});
  const it=game.items[game.i];
  if(it&&game.page==='zhpairs')timer=setTimeout(()=>{if(active())ZG.say(it.w.hz);},250);
 }
 function quit(){
  stop();
  ui.page=game.back;
  game=null;
  render();
  window.scrollTo({top:0,behavior:'instant'});
 }
 const btn=(a,label,cls='',extra='')=>'<button type="button" class="tv-btn '+cls+'" data-action="tv-'+a+'" '+extra+'>'+label+'</button>';
 const wordHTML=w=>'<div class="tv-word"><span>'+esc(w.py)+'</span><b lang="zh">'+esc(w.hz)+'</b>'+esc(w.en)+'</div>';
 function graph(model,me){
  const draw=(curve,cls)=>lines(curve).map(points=>'<polyline class="'+cls+'" points="'+points.join(' ')+'"/>').join('');
  const grid=me!==undefined?[4,18,32,46,60].map(y=>'<path d="M4 '+y+'H116"/>').join(''):'';
  return '<svg viewBox="0 0 120 64" aria-hidden="true">'+grid+draw(model,me===undefined?'':'tv-model')+(me?draw(me,'tv-me'):'')+'</svg>';
 }
 function quiz(it){
  const {w,right,options}=it,answer=game.answer;
  const choices=options.map(p=>{
   const tones=p.split('-').map(Number);
   const label=tones.map(t=>t===5?'เสียงเบา':'เสียง '+t).join(' + ');
   const cls=answer===null?'':p===right?'right':p===answer?'wrong':'';
   return btn('pick','<span class="tv-row">'+T.model(tones).map(c=>graph(c)).join('')+'</span>'+label,
    'tv-option '+cls,'data-p="'+p+'"'+(answer!==null?' disabled':''));
  }).join('');
  const note=sandhiLine(w);
  const fb=answer===null?'':'<div class="zg-fb '+(answer===right?'ok':'no')+'" role="status"><div class="zg-fbin"><b>'+(answer===right?'✓ ถูกต้อง':'✗ ยังไม่ใช่')+'</b>'+wordHTML(w)
   +(note?'<p>'+note+'</p>':'')+btn('next','ต่อไป','tv-main')+'</div></div>';
  return '<div class="tv-row">'+btn('hear','▶','tv-play','aria-label="ฟัง"')+btn('slow','ช้า')+'</div><div class="tv-grid">'+choices+'</div>'+fb;
 }
 function result(tones,parts){
  const r=game.result;
  if(game.error)return esc(game.error);
  if(!r)return '';
  if(!r.ok)return 'ไม่ได้ยินเสียงชัด ลองพูดใกล้ไมค์อีกครั้ง';
  const weak=r.syl.indexOf(Math.min(...r.syl));
  const label=r.pct>=80?'ดีมาก':r.pct>=60?'เกือบแล้ว':'ลองอีกครั้ง';
  return '<b class="tv-score '+(r.pct>=80?'tv-good':r.pct>=60?'tv-mid':'tv-low')+'">'+r.pct+'% '+label+'</b>'
   +(r.syl[weak]>=80?'':esc(parts[weak])+' · '+tips[tones[weak]]);
 }
 function check(w){
  const tones=spoken(w),parts=w.py.trim().split(/\s+/),r=game.result,rec=game.recording;
  const charts=T.guide(tones).map((curve,i)=>'<div>'+graph(curve,r?.ok?r.line[i]:null)+esc(parts[i])+(r?.ok?' '+r.syl[i]+'%':'')+'</div>').join('');
  return '<div class="tv-card">'+wordHTML(w)+btn('hear','ฟังต้นแบบ','',rec?'disabled':'')
   +'<div class="tv-row tv-chart">'+charts+'</div><div class="tv-row tv-legend"><span>เส้นประ = ต้นแบบ</span><span>เส้นทึบ = เสียงคุณ</span></div>'
   +'<div role="status">'+result(tones,parts)+'</div>'
   +(rec?'<div class="tv-meter" aria-hidden="true"><i></i></div>':'')
   +'<div class="tv-row">'+btn('mic',rec?'หยุด':r||game.error?'พูดอีกครั้ง':'กดแล้วพูด','tv-main')
   +(game.samples&&!rec?btn('play','ฟังเสียงตัวเอง'):'')+'</div></div>'
   +'<p class="tv-note">คะแนนเป็นค่าประมาณจากเส้นเสียง ไม่ได้ตรวจตัวสะกด ฟังเทียบกับต้นแบบด้วย และแอพไม่บันทึกเสียงไว้</p>'
   +'<div class="tv-row">'+btn('next','คำต่อไป')+'</div>';
 }
 function end(){
  const total=game.items.length;
  const title=!total?'ไม่มีคำให้ฝึก':game.page==='zhpairs'?'ถูก '+game.correct+' / '+total:'ฝึกครบแล้ว';
  return '<h2>'+title+'</h2>'+game.miss.map((w,i)=>'<div class="tv-row">'+wordHTML(w)+btn('miss','ฟัง','','data-i="'+i+'"')+'</div>').join('')
   +'<div class="tv-row">'+btn('again','เล่นอีกครั้ง','tv-main')+btn('back','กลับ')+'</div>';
 }
 function paint(){
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  const bc=document.getElementById('breadcrumbCurrent');
  const listening=game.page==='zhpairs';
  if(bc)bc.textContent=listening?'ฟังคู่เสียง':'ตรวจเสียงพูด';
  const {i,items}=game,it=items[i],done=i+(game.answer!==null?1:0);
  const bar=it?'<div class="zg-bar" role="progressbar" aria-label="ข้อ '+(i+1)+' จาก '+items.length+'" aria-valuemin="0" aria-valuemax="'+items.length+'" aria-valuenow="'+done+'"><i style="width:'+Math.max(4,done/items.length*100)+'%"></i></div>':'';
  main.innerHTML='<div class="zg-lesson tv-page"><div class="zg-top"><button type="button" class="zg-quit" data-action="zt-pq" aria-label="ออก">✕</button>'+bar+'</div>'
   +(it?listening?quiz(it):check(it.w):end())+'</div>';
 }
 function answer(it,p){
  if(game.answer!==null||!it.options.includes(p))return;
  clearTimeout(timer);
  game.answer=p;
  const ok=p===it.right;
  if(ok)game.correct++;
  else game.miss.push(it.w);
  if(window.WordNestSync)WordNestSync.count(ok,'zs:tp-'+it.w.mid);
  render();
  ZG.say(it.w.hz);
 }
 function fail(msg){
  stop();
  game.error=msg;
  render();
 }
 const unavailable='เบราว์เซอร์นี้ใช้ไมค์ไม่ได้';
 const denied='เปิดไมค์ไม่ได้ ไปที่ ตั้งค่า > Safari > ไมโครโฟน แล้วอนุญาต';
 function finish(){
  const samples=game.samples,rate=game.rate;
  stop();
  const ref=mids.length>2?mids.slice().sort((a,b)=>a-b)[mids.length>>1]:undefined;
  const r=game.result=samples?T.score(T.track(samples,rate),spoken(game.items[game.i].w),ref):{ok:false};
  if(r.ok){mids.push(r.mid);if(mids.length>15)mids.shift();}
  render();
 }
 function capture(){
  stop();
  game.samples=game.result=null;
  game.error='';
  const media=navigator.mediaDevices,Audio=window.AudioContext||window.webkitAudioContext;
  if(!media?.getUserMedia||!Audio)return fail(unavailable);
  const id=run;
  game.recording=true;
  render();
  // Safari needs the context and resume call in the tap, before the permission prompt.
  try{
   ctx=new Audio();
   ctx.resume().catch(()=>{if(id===run&&active())fail(unavailable);});
  }catch{return fail(unavailable);}
  media.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}).then(got=>{
   if(id!==run||!active()||document.hidden){got.getTracks().forEach(t=>t.stop());return;}
   stream=got;
   const rate=game.rate=ctx.sampleRate,buf=new Float32Array(rate*4);
   let size=0,last=0,loud=0;
   source=ctx.createMediaStreamSource(stream);
   // The page's script-src blocks blob: worklet modules. Leave the output silent.
   processor=ctx.createScriptProcessor(1024,1,1);
   processor.onaudioprocess=e=>{
    if(id!==run||!active())return;
    const data=e.inputBuffer.getChannelData(0).subarray(0,buf.length-size);
    buf.set(data,size);
    size+=data.length;
    game.samples=buf.subarray(0,size);
    let power=0;
    for(const x of data)power+=x*x;
    const level=Math.sqrt(power/data.length);
    if(level>.012){last=size;loud+=data.length;}
    const meter=main.querySelector('.tv-meter i');
    if(meter)meter.style.width=Math.min(100,level*500)+'%';
    if(size===buf.length||loud>=rate*.12&&size-last>=rate*.6)finish();          // a tap on the screen is shorter than a word: keep listening
   };
   source.connect(processor);
   processor.connect(ctx.destination);
   timer=setTimeout(()=>{if(id===run&&active())finish();},4000);
  }).catch(e=>{if(id===run&&active())fail(e.name==='NotAllowedError'||e.name==='SecurityError'?denied:unavailable);});
 }
 function play(){
  stop();
  const id=run,Audio=window.AudioContext||window.webkitAudioContext;
  ctx=new Audio();
  const buf=ctx.createBuffer(1,game.samples.length,game.rate);
  buf.getChannelData(0).set(game.samples);
  source=ctx.createBufferSource();
  source.buffer=buf;
  source.connect(ctx.destination);
  source.onended=()=>{if(id===run)stop();};
  ctx.resume().catch(()=>{if(id===run)stop();});
  source.start();
 }
 const baseRender=render;
 render=function(){
  if(active())return paint();
  if(game){stop();game=null;}
  return baseRender();
 };
 const baseHandle=handleAction;
 handleAction=function(el){
  const {action:a,w,p,i}=el.dataset;
  if(a==='zt-pairs'||a==='zt-tone')return start(a==='zt-pairs'?'zhpairs':'zhtone',w);
  if(!active())return baseHandle(el);
  if(a==='zt-pq'||a==='tv-back')return quit();
  if(a==='tv-again')return start(game.page);
  if(a==='tv-miss'){ZG.say(game.miss[i].hz);return;}
  const it=game.items[game.i];
  if(!it)return baseHandle(el);
  if(a==='tv-next'){game.i++;return open();}
  if(a==='tv-pick')return answer(it,p);
  if(a==='tv-mic')return game.recording?finish():capture();
  if(game.recording)return;
  if(a==='tv-play'&&game.samples)return play();
  if(a==='tv-hear'||a==='tv-slow'){
   clearTimeout(timer);
   if(ctx)stop();
   ZG.say(it.w.hz,a==='tv-slow' ? .5 : game.page==='zhtone' ? .8 : 1);
   return;
  }
  return baseHandle(el);
 };
 document.addEventListener('keydown',e=>{if(active()&&e.key==='Escape'){e.preventDefault();quit();}});
 function hide(){
  if(!game)return;
  const rec=game.recording;
  stop();
  if(rec){game.samples=null;render();}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
 window.addEventListener('pagehide',hide);
 const css=document.createElement('style');
 css.textContent=`
 .zg-lesson.tv-page{padding-bottom:env(safe-area-inset-bottom);text-align:center;color:var(--text)}
 .tv-page .tv-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px;margin:12px auto}
 .tv-page .tv-btn{min-width:44px;min-height:44px;padding:10px 18px;border:0;border-radius:var(--r);background:var(--panel-2);color:var(--text);font:inherit;font-weight:700;cursor:pointer}
 .tv-page .tv-btn:disabled{cursor:default}
 .tv-page .tv-main,.tv-page .tv-play{background:var(--a10);color:var(--a10-ink);min-height:52px}
 .tv-page .tv-play{width:88px;height:88px;border-radius:50%!important;font-size:32px}
 .tv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:24px auto}
 .tv-page .tv-option{padding:12px 4px;background:var(--panel);font-size:clamp(14px,4vw,18px);min-height:108px}
 .tv-option .tv-row{flex-wrap:nowrap;gap:4px;margin:0 auto 8px}
 .tv-page .tv-option.right,.tv-page .tv-option.wrong{outline:3px solid var(--mark);background:color-mix(in srgb,var(--mark) 16%,var(--panel));opacity:1}
 .tv-option.right{--mark:var(--ok)}.tv-option.wrong{--mark:var(--no)}
 .tv-page svg{width:44%;max-width:110px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
 .tv-page svg path{stroke-width:1;opacity:.18}
 .tv-model{stroke-dasharray:4 6;stroke:var(--muted)}.tv-me{stroke:var(--a10)}
 .tv-page .zg-fb .tv-main{width:100%;background:var(--ok);margin-top:10px}
 .tv-word{overflow-wrap:anywhere;line-height:1.35;margin:6px 0 12px}
 .tv-word span,.tv-word b,.tv-score{display:block;font-size:21px}
 .tv-word b{font-size:clamp(36px,10vw,56px)}
 .tv-card{padding:16px;background:var(--panel);border-radius:var(--r)}
 .tv-card .tv-chart{flex-wrap:nowrap;max-width:420px}
 .tv-chart>div{flex:1;min-width:0}.tv-chart svg{display:block;margin:auto;width:100%;max-width:210px}
 .tv-note{margin:16px 0}.tv-card .tv-main{min-width:200px;min-height:60px;font-size:20px}
 .tv-legend,.tv-note{font-size:14px;color:var(--muted)}
 .tv-good{color:var(--ok-t)}.tv-mid{color:var(--gold-t)}.tv-low{color:var(--no-t)}
 .tv-meter{height:8px;background:var(--panel-2);border-radius:8px;overflow:hidden;margin:16px auto}
 .tv-meter i{display:block;width:0;height:100%;background:var(--ok)}
 @media(max-height:670px){
  body.wn-zh .zg-lesson.tv-page:has(.zg-fb){padding-bottom:0}
  .tv-page .zg-fb{position:static;max-height:none}
 }
 @media(prefers-reduced-motion:reduce){.tv-page *{animation:none!important;transition:none!important}}
 `;
 document.head.appendChild(css);
})();
