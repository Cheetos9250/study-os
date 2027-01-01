/* Language OS: the panda mascot (owner, 13 Dec 2026: "3D anime, same panda"). Three pre-rendered 3D pictures in panda/ (made by
   scripts/panda-3d-render.html), moved with CSS. WordNestPanda.svg(state, cls) → markup; the name is kept for the callers.
   States: "wave" (bobbing), "cheer" (jumps), "oops" (sad, tilts). Nothing stored. Motion stops when the device asks for reduced motion. */
'use strict';
(function(){
 const PIC={wave:'wave',cheer:'cheer',oops:'sad'};
 function svg(state,cls){
  state=PIC[state]?state:'wave';
  return '<img class="pd pd-'+state+(cls?' '+cls:'')+'" src="./panda/'+PIC[state]+'.webp" alt="" width="120" height="144" draggable="false">';
 }
 /* the panda dressed for its rank, 1 to 7 (wordnest-zh-days.js) */
 const rank=(n,cls)=>'<img class="pd pd-wave'+(cls?' '+cls:'')+'" src="./panda/rank'+n+'.webp" alt="" width="120" height="144" draggable="false">';
 if(typeof module==='object'&&module.exports){module.exports={svg,rank,PIC};return;}
 const css=document.createElement('style');
 css.textContent='.pd{object-fit:contain;user-select:none}'
  +'@media(prefers-reduced-motion:no-preference){'
  +'.pd-wave{transform-origin:50% 100%;animation:pdBob 2.4s ease-in-out infinite}'
  +'.pd-cheer{transform-origin:50% 100%;animation:pdJump .7s cubic-bezier(.3,0,.4,1) 3}'
  +'.pd-oops{transform-origin:50% 90%;animation:pdTilt 2.4s ease-in-out infinite}'
  +'@keyframes pdBob{50%{transform:translateY(-5px) rotate(2deg) scale(1.01,1.015)}}'
  +'@keyframes pdJump{0%,100%{transform:translateY(0) scale(1,1)}20%{transform:translateY(4px) scale(1.05,.93)}60%{transform:translateY(-22px) scale(.97,1.05)}}'
  +'@keyframes pdTilt{50%{transform:rotate(-6deg) translateY(3px)}}'
  +'}';
 document.head.appendChild(css);
 Object.values(PIC).forEach(n=>{new Image().src='./panda/'+n+'.webp';});          // fetched early, so cheer/sad show at once and work offline
 window.WordNestPanda={svg,rank};
})();
