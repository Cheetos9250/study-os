/* Language OS: small sound effects for lessons (owner, 13 Dec 2026, Duolingo style): a chime for a right answer, a low note for a wrong one,
   and a short fanfare when a lesson is finished. Made with the Web Audio API, so there are no sound files and nothing is stored.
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
 /* one soft note: frequency, start offset, length, wave, loudness */
 function note(f,at,len,type,vol){
  const a=audio();if(!a)return;
  const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+at;
  o.type=type;o.frequency.setValueAtTime(f,t);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+len);
  o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+len+0.05);
 }
 const fx={
  right(combo){note(1568,0,0.16,'sine',0.09);note(2093,0.09,0.28,'sine',0.09);if(combo>=3)note(2637,0.2,0.3,'sine',0.07);},    // G6, C7 (and E7 on a streak of right answers)
  wrong(){note(247,0,0.22,'triangle',0.1);note(185,0.14,0.3,'triangle',0.1);},
  done(){[523,659,784,1047].forEach((f,i)=>note(f,i*0.12,0.25,'triangle',0.09));[523,659,784,1047].forEach(f=>note(f,0.5,0.7,'sine',0.05));},
  answer(ok,combo){return ok?fx.right(combo):fx.wrong();}
 };
 if(typeof module==='object'&&module.exports){module.exports=fx;return;}
 window.WordNestFx=fx;
})();
