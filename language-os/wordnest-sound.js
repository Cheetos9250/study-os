/* Language OS English: say the word whenever a lesson step shows it (see it and type it). The Chinese questions do the same
   from wordnest-zh-games.js. Uses the browser's own speech (speak() in index.html); nothing is stored. Browsers only allow
   sound after a tap, and every step starts from a tap, so it plays. */
'use strict';
(function(){
 if(typeof render!=='function'||typeof speak!=='function'||typeof getWord!=='function')return;
 let last='';
 const baseRender=render;
 render=function(){
  const r=baseRender();
  const l=ui.learn;
  if(ui.page==='learn'&&l&&!l.done&&l.stage<2&&!(window.isZh&&isZh())){
   const w=getWord(l.ids[l.index]),key=(w&&w.id)+':'+l.stage+':'+l.index;
   if(w&&key!==last){last=key;setTimeout(()=>speak(w.en),250);}
  }else last='';
  return r;
 };
})();
