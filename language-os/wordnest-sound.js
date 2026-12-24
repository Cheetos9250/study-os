/* Language OS English: the sounds and the voice of lessons and games, as in the Chinese ones (wordnest-zh-games.js). After each redraw it looks
   at the question on the screen: a new one says its word (or the sentence to type), an answer plays the right or wrong note and then says the
   word or its sentence, and the end of a lesson plays the fanfare. Uses the browser's own speech (speak() in index.html); nothing is stored.
   Browsers only allow sound after a tap, and every step starts from a tap, so it plays. */
'use strict';
(function(){
 if(typeof render!=='function'||typeof speak!=='function'||typeof getWord!=='function')return;
 const fx=(name,...a)=>{if(window.WordNestFx)WordNestFx[name](...a);};
 let last='',timer=0;
 /* the question on the screen: which one (key), whether it is answered, and what to read aloud */
 function now(){
  const l=ui.page==='learn'&&ui.learn,g=ui.page==='practice'&&ui.game,o=l||g;
  if(!o||g&&(g.result||g.mode==='match'))return null;
  if(l&&l.done)return {key:'done'};
  const w=getWord(o.ids[o.index]);if(!w)return null;
  const answered=l?!!l.feedback:g.answer!==null,ok=l?answered&&l.feedback.ok:g.answer===w.id,listening=g&&/^s?dict/.test(g.mode);
  const text=(l?l.stage===2:/^(sentence|sdict)$/.test(g.mode))?w.example:w.en;
  return {key:o.index+':'+(l?l.stage:g.mode)+(answered?'!':''),answered,ok,combo:o.combo,say:(answered?!(listening&&ok):l?l.stage<2:listening)?text:''};
 }
 const baseRender=render;
 render=function(){
  const r=baseRender.apply(this,arguments),q=now(),key=q?q.key:'';
  if(key===last)return r;
  if(last){clearTimeout(timer);if('speechSynthesis' in window)speechSynthesis.cancel();}
  last=key;
  if(key==='done')fx('done');
  if(q&&q.answered)fx('answer',q.ok,q.combo);
  if(q&&q.say)timer=setTimeout(()=>speak(q.say),!q.answered?250:q.ok?700:600);          // after an answer the note ends first
  return r;
 };
})();
