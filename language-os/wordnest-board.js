/* iPad as a drawing board for the Write practice on the computer.
   iPad: Write → "Use as drawing board" opens a full-screen square and posts each stroke to /board on the sync
   server. Computer: Write → "Write on iPad" reads them and feeds them to the writer. Both need to be signed in
   to sync. Nothing is stored. */
'use strict';
(function(){
 const POLL=600,IDLE=10*60*1000;
 /* pointer position → 0..1 inside the square */
 function unit(x,y,r){
  const cut=n=>Math.round(Math.min(1,Math.max(0,n))*1000)/1000;
  return [cut((x-r.left)/r.width),cut((y-r.top)/r.height)];
 }
 /* the server takes at most 300 points; keep both ends */
 function thin(p,max=150){
  if(p.length<=max)return p;
  return Array.from({length:max},(_,i)=>p[Math.round(i*(p.length-1)/(max-1))]);
 }
 /* arrow head at the end of a stroke, pointing the way the pen moves */
 function head(way,size=80){
  const [x,y]=way[way.length-1];
  let i=way.length-2;
  while(i>0&&Math.hypot(x-way[i][0],y-way[i][1])<40)i--;
  const a=Math.atan2(y-way[i][1],x-way[i][0]);
  const point=(turn,r)=>[Math.round(x+r*Math.cos(a+turn)),Math.round(y+r*Math.sin(a+turn))];
  return [point(0,size*.7),point(2.4,size),point(-2.4,size)];
 }
 if(typeof module==='object'&&module.exports){module.exports={unit,thin,head};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh')return;
 const isPad=!matchMedia('(hover:hover) and (pointer:fine)').matches;   // a touch laptop has a mouse: it listens
 let page=null,listening=false,note='';
 async function call(path,body){
  const c=window.StudyCloud&&await StudyCloud.creds();
  if(!c)throw Error('Sign in to sync first (Settings), on both the iPad and the computer.');
  const r=await fetch(c.api+path,{method:body?'POST':'GET',cache:'no-store',
   headers:body?{'X-Sync-Key':c.key,'Content-Type':'application/json'}:{'X-Sync-Key':c.key},body:body&&JSON.stringify(body)})
   .catch(()=>{throw Error('No connection.');});
  if(r.status===404)throw Error('The server does not have the drawing board yet.');
  if(r.status===401)throw Error('Sign in to sync again (Settings).');
  if(!r.ok)throw Error('The server did not answer ('+r.status+').');
  return r.json();
 }
 function say(text){
  note=text;
  const el=document.getElementById('zbNote');if(el)el.textContent=text;
 }
 /* computer side */
 async function listen(){
  let epoch='',seq=-1,last=Date.now();
  const run=listening={};
  say('Connecting…');
  while(listening===run&&page.open()){
   if(!document.hidden){
    try{
     const d=await call('/board?after='+(seq<0?Number.MAX_SAFE_INTEGER:seq));
     if(listening!==run||!page.open())break;
     const fresh=seq<0||d.epoch!==epoch;                        // first read, or the server restarted: skip old ink
     const events=fresh?(seq<0?[]:(await call('/board?after=0')).events):d.events;
     epoch=d.epoch;seq=d.seq;
     say('พร้อมแล้ว เปิดหน้า เขียนตัวอักษร ใน iPad แล้วกด ใช้จอนี้เป็นกระดานเขียน');
     for(const e of events){last=Date.now();if(e.next)page.next();else if(e.p)page.stroke(e.p);}
     const want=page.guide();                                   // tell the iPad which character to show
     if(typeof d.guide==='string'&&(d.guide!==want.guide||(typeof d.at==='number'&&d.at!==want.at)))await call('/board',want);
    }catch(e){say(e.message);if(!/connection|answer/.test(e.message))break;}
    if(Date.now()-last>IDLE){say('Stopped after 10 quiet minutes.');break;}
   }
   await new Promise(ok=>setTimeout(ok,POLL));
  }
  if(listening===run){listening=false;if(!page.open())note='';page.repaint();}
 }
 /* iPad side */
 /* same placement as the writer on the computer: 12px padding in its 320px box */
 function showGuide(svg,data,at){
  const pad=1024*12/(320-24);
  svg.setAttribute('viewBox',[-pad,-pad,1024+2*pad,1024+2*pad].join(' '));
  const shape=(tag,attrs)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in attrs)e.setAttribute(k,attrs[k]);e.setAttribute('transform','translate(0 900) scale(1 -1)');return e;};
  const parts=(data?data.strokes:[]).map(d=>shape('path',{d}));
  const way=data&&data.medians[at];                              // arrow along the next stroke: dot = start
  if(way)parts.push(shape('polyline',{class:'zb-way',points:way.join(' ')}),shape('circle',{class:'zb-dot',cx:way[0][0],cy:way[0][1],r:34}),shape('polygon',{class:'zb-dot',points:head(way).join(' ')}));
  (data?data.medians:[]).forEach((m,i)=>{                        // stroke order: a number where each stroke starts
   if(i<at)return;                                              // already written
   const t=document.createElementNS('http://www.w3.org/2000/svg','text');
   t.setAttribute('class',i===at?'zb-num zb-now':'zb-num');t.setAttribute('x',m[0][0]);t.setAttribute('y',900-m[0][1]);t.textContent=i+1;
   parts.push(t);
  });
  svg.replaceChildren(...parts);
 }
 function openPad(){
  const el=document.createElement('div');
  el.className='zb-pad';
  el.innerHTML='<p role="status">Draw one stroke at a time. It appears on the computer.</p><div class="zb-sq"><svg aria-hidden="true"></svg><canvas aria-label="Drawing board"></canvas></div>'
   +'<div class="pill-row"><button class="btn btn-outline" data-zb="clear">Clear</button><button class="btn btn-primary" data-zb="next">Next word →</button><button class="btn btn-outline" data-zb="close">Close</button></div>';
  document.body.append(el);
  const cv=el.querySelector('canvas'),status=el.querySelector('p'),ctx=cv.getContext('2d');
  const size=cv.clientWidth,dpr=window.devicePixelRatio||1;
  cv.width=cv.height=size*dpr;ctx.scale(dpr,dpr);
  ctx.lineWidth=Math.max(8,size/40);ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=getComputedStyle(cv).color;
  let points=null,pen=false,queue=Promise.resolve();
  let active=Date.now();
  const send=body=>{active=Date.now();queue=queue.then(()=>call('/board',body)).then(()=>{status.textContent='Sent ✓';},e=>{status.textContent=e.message;});};
  const clear=()=>ctx.clearRect(0,0,size,size);
  const at=e=>unit(e.clientX,e.clientY,cv.getBoundingClientRect());
  cv.onpointerdown=e=>{
   if(e.pointerType==='pen'){pen=true;if(points&&points.type==='touch'){points=null;clear();}}   // palm landed first
   if(points||(pen&&e.pointerType==='touch'))return;e.preventDefault();cv.setPointerCapture(e.pointerId);points=[at(e)];points.id=e.pointerId;points.type=e.pointerType;
  };
  cv.onpointermove=e=>{
   if(!points||e.pointerId!==points.id)return;
   const a=points[points.length-1],b=at(e);points.push(b);
   ctx.beginPath();ctx.moveTo(a[0]*size,a[1]*size);ctx.lineTo(b[0]*size,b[1]*size);ctx.stroke();
  };
  cv.onpointerup=cv.onpointercancel=e=>{
   if(!points||e.pointerId!==points.id)return;
   if(points.length>1&&e.type==='pointerup')send({p:thin(points)});
   points=null;
  };
  /* the computer's current character, drawn faintly under the pen; a new one clears the ink */
  (async()=>{
   let shown='',data=null,at=-1;
   while(el.isConnected){
    if(!document.hidden&&Date.now()-active<IDLE){
     try{
      const d=await call('/board?after='+Number.MAX_SAFE_INTEGER),want=d.guide||'',next=typeof d.at==='number'?d.at:-1;   // no "at": older server, no arrow
      if(want!==shown||next!==at){
       if(want!==shown){
        data=want?await (await fetch('../data/hanzi/'+want.codePointAt(0).toString(16)+'.json')).json():null;
        shown=want;clear();
       }
       at=next;active=Date.now();showGuide(el.querySelector('.zb-sq svg'),data,at);
      }
     }catch{}                                                  // the next round tries again
    }
    await new Promise(ok=>setTimeout(ok,700));
   }
  })();
  el.onclick=e=>{
   const a=e.target.dataset.zb;
   if(a==='clear')clear();
   if(a==='next'){clear();send({next:true});}
   if(a==='close')el.remove();
  };
 }
 const css=document.createElement('style');
 css.textContent='.zb{margin-top:14px}.zb p{color:var(--muted);font-size:13px;margin-top:6px}'
  +'.zb-pad{position:fixed;inset:0;z-index:1200;background:var(--bg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;text-align:center;'
  +'touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overscroll-behavior:contain}'
  +'.zb-pad p{color:var(--muted);margin:0}.zb-sq{position:relative;width:min(92vw,calc(100dvh - 190px));aspect-ratio:1;border:1px solid var(--line);border-radius:var(--r,22px);'
  +'background:linear-gradient(var(--line),var(--line)) center/1px 100% no-repeat,linear-gradient(var(--line),var(--line)) center/100% 1px no-repeat}'
  +'.zb-sq svg,.zb-sq canvas{position:absolute;inset:0;width:100%;height:100%}.zb-sq svg{fill:rgba(128,128,145,.3);pointer-events:none}.zb-sq canvas{color:var(--text);touch-action:none}'
  +'.zb-sq .zb-way{fill:none;stroke:var(--blue);stroke-width:22;stroke-linecap:round;stroke-linejoin:round}.zb-sq .zb-dot{fill:var(--blue)}'
  +'.zb-sq .zb-num{font:700 52px system-ui,sans-serif;text-anchor:middle;dominant-baseline:central;fill:var(--text);stroke:var(--bg);stroke-width:12;paint-order:stroke}.zb-sq .zb-num.zb-now{fill:#fff;stroke:var(--blue)}'
  +'.zb-pad .pill-row{justify-content:center;flex-wrap:wrap}';
 document.head.appendChild(css);
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-board]');
  if(!b)return;
  if(b.dataset.board==='pad')return openPad();
  if(listening){listening=false;note='';page.repaint();}
  else{listen();page.repaint();}
 });
 window.WordNestBoard={
  connect(p){page=p;},
  html(){
   return '<div class="zb">'+(isPad?'<button class="btn btn-outline" data-board="pad">ใช้จอนี้เป็นกระดานเขียน</button>'
    :'<button class="btn btn-outline" data-board="listen" aria-pressed="'+!!listening+'">'+(listening?'Stop iPad writing':'Write on iPad')+'</button>')
    +'<p id="zbNote" role="status">'+note+'</p></div>';
  }
 };
})();
