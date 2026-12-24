/* Pull down to reload (owner, 24 Dec 2026), for the iPhone/iPad home-screen app only: Safari and Android already have their own.
   Loaded by study-theme.js. Gets the newest page from the network first, then reloads; saves nothing itself. */
(function(){
 'use strict';
 var NEED=150,root=document.documentElement,x0=0,y0=0,on=false,dy=0,busy=false,el=null;
 /* leave alone: typing, drawing, dragging, scrolled boxes, and anything on top of the page (menu, sheets, tools) */
 function blocked(t){
  for(var n=t;n&&n.nodeType===1&&n!==document.body&&n!==root;n=n.parentElement){
   if(/^(INPUT|TEXTAREA|SELECT|CANVAS|DIALOG)$/.test(n.tagName)||n.isContentEditable||n.scrollTop>0)return true;
   var s=getComputedStyle(n);if(s.position==='fixed'||s.touchAction==='none')return true;
  }
  return false;
 }
 function show(){
  if(!el){
   var st=document.createElement('style');
   st.textContent='#studyPull{position:fixed;left:50%;top:env(safe-area-inset-top);z-index:2147482000;width:40px;height:40px;margin-left:-20px;border-radius:50%;display:grid;place-items:center;background:var(--panel,#fff);border:1px solid var(--line,#ddd);pointer-events:none;opacity:0}#studyPull i{width:18px;height:18px;box-sizing:border-box;border-radius:50%;border:2px solid var(--line,#ccc);border-top-color:var(--muted,#666)}#studyPull.ok i{border-top-color:var(--acc,#e5484d);border-right-color:var(--acc,#e5484d)}#studyPull.go i{animation:spGo .8s linear infinite}#studyPull.msg{width:auto;margin:0;padding:0 16px;font:500 14px var(--ui,system-ui);color:var(--text,#111)}@keyframes spGo{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){#studyPull.go i{animation-duration:2.4s}}';
   document.head.appendChild(st);
   el=document.createElement('div');el.id='studyPull';el.setAttribute('role','status');root.appendChild(el);
  }
  if(!el.firstElementChild||el.className==='msg'){el.className='';el.innerHTML='<i></i>';}
  var p=Math.min(1,dy/NEED);
  el.style.opacity=p;el.style.transform='translateY('+Math.round(p*56-40)+'px)';el.firstElementChild.style.rotate=Math.round(p*270)+'deg';
  el.classList.toggle('ok',p===1);
 }
 function hide(){on=false;dy=0;if(el)el.style.opacity=0;}
 function reload(){
  busy=true;on=false;
  if(navigator.onLine===false){
   el.className='msg';el.textContent='You are offline';el.style.transform='translateX(-50%) translateY(16px)';
   setTimeout(function(){busy=false;hide();},1800);return;
  }
  el.classList.add('go');el.setAttribute('aria-label','Reloading');
  /* cache:'reload' makes sw.js wait for the network, so the reload does not show the saved old page */
  Promise.race([fetch(location.href.split('#')[0],{cache:'reload'}).then(function(r){return r.text();}).catch(function(){}),new Promise(function(r){setTimeout(r,8000);})])
   .then(function(){location.reload();setTimeout(function(){busy=false;hide();},3000);});
 }
 addEventListener('touchstart',function(e){
  if(busy)return;hide();
  var t=e.touches[0],a=document.activeElement;
  if(a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable))return; /* still typing: a reload could lose the text */
  if(e.touches.length!==1||t.touchType==='stylus'||(document.scrollingElement||root).scrollTop>0||(window.visualViewport&&visualViewport.scale>1.01)||blocked(e.target))return;
  x0=t.clientX;y0=t.clientY;on=true;
 },{passive:true});
 addEventListener('touchmove',function(e){
  if(!on)return;
  var t=e.touches[0],dx=Math.abs(t.clientX-x0);dy=t.clientY-y0;
  if(e.touches.length!==1||(dx>12&&dx>Math.abs(dy))||dy<-8||(document.scrollingElement||root).scrollTop>0||String(getSelection())){hide();return;}
  if(dy>12)show();
 },{passive:true});
 addEventListener('touchend',function(){if(!on)return;if(dy>=NEED)reload();else hide();},{passive:true});
 addEventListener('touchcancel',function(){if(!busy)hide();},{passive:true});
})();
