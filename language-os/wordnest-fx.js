/* Language OS: small sound effects for lessons (owner, 13 Dec 2026, Duolingo style): a bright two-note ding for a right answer, a low note for a wrong one,
   a tick when a tile or answer is tapped, a small ding for a matched pair and a short fanfare when a lesson is finished. Made with the Web Audio API, so there are no sound files and nothing is stored.
   The phone volume (or silent mode) is the only switch. */
'use strict';
(function(){
 const AC=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext);
 let ctx=null;
 function audio(){
  if(!AC)return null;
  try{ctx=ctx||new AC();if(ctx.state==='suspended')ctx.resume();}catch{return null;}
  return ctx;
 }
 /* one mallet note: the tone plus two quieter overtones, a fast start and a fading tail */
 function note(f,at,len,type,vol){
  const a=audio();if(!a)return;
  const t=a.currentTime+at;
  for(const [m,v] of [[1,1],[2,.35],[3,.12]]){
   const o=a.createOscillator(),g=a.createGain(),end=t+len/m;          // overtones die first, like a struck bar
   o.type=type;o.frequency.setValueAtTime(f*m,t);
   g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol*v,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,end);
   o.connect(g);g.connect(a.destination);o.start(t);o.stop(end+0.05);
  }
 }
 const fx={
  tap(){note(880,0,0.07,'sine',0.1);},                                   // a tile or an answer is picked
  match(){note(988,0,0.18,'sine',0.2);note(1319,0.07,0.25,'sine',0.2);},  // one pair matched
  right(combo){note(659,0,0.22,'sine',0.3);note(988,0.11,0.45,'sine',0.3);if(combo>=3)note(1319,0.22,0.5,'sine',0.22);},          // E5, B5 (and E6 on a streak of right answers)
  wrong(){note(311,0,0.2,'triangle',0.3);note(233,0.15,0.4,'triangle',0.3);},
  done(){[523,659,784,1047].forEach((f,i)=>note(f,i*0.11,0.3,'triangle',0.2));[523,659,784,1047].forEach(f=>note(f,0.48,0.9,'sine',0.1));},
  answer(ok,combo){return ok?fx.right(combo):fx.wrong();}
 };
 if(typeof module==='object'&&module.exports){module.exports=fx;return;}
 window.WordNestFx=fx;
 /* the answer sheet covers the bottom of the screen (both languages): after Check the marked answer moves above it, and the next question starts at the top */
 let sheet=false;
 new MutationObserver(()=>{
  const fb=document.querySelector('.zg-fb'),lesson=document.querySelector('.zg-lesson');
  if(fb&&fb.matches('.zg-type~.zg-fb')){if(!sheet)fb.scrollIntoView({block:'nearest',behavior:'instant'});}          // typing: the answer is under the field, it covers nothing
  else if(fb&&lesson){
   if(fb.offsetHeight>276)lesson.style.paddingBottom=fb.offsetHeight+24+'px';          // the stylesheet leaves 300px
   if(!sheet)for(const el of [...lesson.querySelectorAll('.wrong,.zg-line,.zg-fill,.zg-answer,.zg-type'),...lesson.querySelectorAll('.right')]){el.style.scrollMarginBottom=fb.offsetHeight+12+'px';el.scrollIntoView({block:'nearest',behavior:'instant'});}
  }else if(sheet&&lesson)window.scrollTo({top:0,behavior:'instant'});
  sheet=!!fb;
 }).observe(document.getElementById('mainContent'),{childList:true});
})();
