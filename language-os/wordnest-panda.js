/* Language OS: the panda mascot, drawn in code (owner, 13 Dec 2026: "the whole panda, and it should move").
   A full-body 3D-style panda in SVG: soft gradients and highlights for the volume, CSS animation for the movement.
   WordNestPanda.svg(state, cls) → markup. States: "wave" (idle breathing, blinking, waving), "cheer" (jumps, arms up), "oops" (head tilts, droops).
   No image files, nothing stored. Motion stops when the device asks for reduced motion. */
'use strict';
(function(){
 const D=`<defs>
  <radialGradient id="pdW" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f1f1f4"/><stop offset="1" stop-color="#c9ccd6"/></radialGradient>
  <radialGradient id="pdK" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#5a5d6b"/><stop offset=".5" stop-color="#262833"/><stop offset="1" stop-color="#0d0e14"/></radialGradient>
  <radialGradient id="pdS" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
 </defs>`;
 const BODY=`<g class="pd-body">
   <ellipse cx="100" cy="148" rx="54" ry="60" fill="url(#pdW)"/>
   <ellipse cx="100" cy="158" rx="34" ry="40" fill="#fff" opacity=".55"/>
   <ellipse cx="78" cy="118" rx="20" ry="30" fill="#fff" opacity=".45" transform="rotate(18 78 118)"/>
  </g>`;
 function svg(state,cls){
  state=/^(cheer|oops)$/.test(state)?state:'wave';
  return '<svg class="pd pd-'+state+(cls?' '+cls:'')+'" viewBox="0 0 200 240" width="120" height="144" role="img" aria-label="Panda" focusable="false">'+D
   +'<ellipse class="pd-shadow" cx="100" cy="226" rx="62" ry="9" fill="url(#pdS)"/>'
   +'<g class="pd-all">'
   +'<g class="pd-legs"><ellipse cx="68" cy="206" rx="27" ry="20" fill="url(#pdK)"/><ellipse cx="132" cy="206" rx="27" ry="20" fill="url(#pdK)"/>'
   +'<ellipse cx="68" cy="212" rx="14" ry="8" fill="#3a3c49"/><ellipse cx="132" cy="212" rx="14" ry="8" fill="#3a3c49"/></g>'
   +BODY
   +'<g class="pd-arm pd-armL"><ellipse cx="50" cy="150" rx="15" ry="34" fill="url(#pdK)" transform="rotate(14 50 150)"/></g>'
   +'<g class="pd-arm pd-armR"><ellipse cx="150" cy="150" rx="15" ry="34" fill="url(#pdK)" transform="rotate(-14 150 150)"/></g>'
   +'<g class="pd-head">'
   +'<circle cx="52" cy="30" r="21" fill="url(#pdK)"/><circle cx="148" cy="30" r="21" fill="url(#pdK)"/>'
   +'<circle cx="52" cy="32" r="9" fill="#4a4d5c" opacity=".7"/><circle cx="148" cy="32" r="9" fill="#4a4d5c" opacity=".7"/>'
   +'<ellipse cx="100" cy="74" rx="64" ry="55" fill="url(#pdW)"/>'
   +'<ellipse cx="76" cy="46" rx="26" ry="13" fill="#fff" opacity=".6" transform="rotate(-18 76 46)"/>'
   +'<ellipse cx="72" cy="72" rx="17" ry="23" fill="url(#pdK)" transform="rotate(20 72 72)"/><ellipse cx="128" cy="72" rx="17" ry="23" fill="url(#pdK)" transform="rotate(-20 128 72)"/>'
   +'<g class="pd-eyes"><circle cx="73" cy="70" r="8.5" fill="#fff"/><circle cx="127" cy="70" r="8.5" fill="#fff"/>'
   +'<circle cx="75" cy="72" r="5" fill="#111"/><circle cx="125" cy="72" r="5" fill="#111"/><circle cx="77" cy="69" r="2" fill="#fff"/><circle cx="127" cy="69" r="2" fill="#fff"/></g>'
   +'<ellipse cx="55" cy="94" rx="9" ry="6" fill="#ff8fa3" opacity=".45"/><ellipse cx="145" cy="94" rx="9" ry="6" fill="#ff8fa3" opacity=".45"/>'
   +'<path d="M91 86 q9 -7 18 0 q-2 9 -9 10 q-7 -1 -9 -10z" fill="#15161d"/><ellipse cx="97" cy="87" rx="3" ry="1.6" fill="#fff" opacity=".6"/>'
   +'<path class="pd-mouth" d="M84 100 q8 11 16 0 q8 11 16 0" fill="none" stroke="#15161d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
   +'</g></g></svg>';
 }
 if(typeof module==='object'&&module.exports){module.exports={svg};return;}
 const css=document.createElement('style');
 css.textContent='.pd{overflow:visible}.pd-all,.pd-body,.pd-eyes,.pd-arm,.pd-head,.pd-shadow{transform-box:fill-box}'
  +'@media(prefers-reduced-motion:no-preference){'
  +'.pd-all{transform-origin:50% 100%;animation:pdBob 2.4s ease-in-out infinite}'
  +'.pd-body{transform-origin:50% 100%;animation:pdBreath 2.4s ease-in-out infinite}'
  +'.pd-eyes{transform-origin:50% 50%;animation:pdBlink 4.2s infinite}'
  +'.pd-armR{transform-origin:50% 12%}.pd-wave .pd-armR{animation:pdWave 1.1s ease-in-out infinite}.pd-armL{transform-origin:50% 12%}'
  +'.pd-cheer .pd-all{animation:pdJump .7s cubic-bezier(.3,0,.4,1) 3}.pd-cheer .pd-armL{transform:rotate(150deg);transform-origin:50% 12%}.pd-cheer .pd-armR{transform:rotate(-150deg);transform-origin:50% 12%}'
  +'.pd-cheer .pd-mouth{d:path("M84 98 q16 22 32 0")}'
  +'.pd-oops .pd-head{transform-origin:50% 90%;animation:pdTilt 2.4s ease-in-out infinite}.pd-oops .pd-armL,.pd-oops .pd-armR{transform:rotate(0)}.pd-oops .pd-mouth{d:path("M86 106 q14 -10 28 0")}'
  +'.pd-shadow{transform-origin:50% 50%;animation:pdShadow 2.4s ease-in-out infinite}.pd-cheer .pd-shadow{animation:pdShadowJ .7s ease-in-out 3}'
  +'@keyframes pdBob{50%{transform:translateY(-4px)}}@keyframes pdBreath{50%{transform:scale(1.025,1.015)}}'
  +'@keyframes pdBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}'
  +'@keyframes pdWave{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(-62deg)}}'
  +'@keyframes pdJump{0%,100%{transform:translateY(0) scale(1,1)}20%{transform:translateY(4px) scale(1.04,.94)}60%{transform:translateY(-22px) scale(.97,1.04)}}'
  +'@keyframes pdTilt{50%{transform:rotate(-7deg) translateY(3px)}}@keyframes pdShadow{50%{transform:scaleX(.94);opacity:.8}}@keyframes pdShadowJ{60%{transform:scaleX(.7);opacity:.5}}'
  +'}';
 document.head.appendChild(css);
 window.WordNestPanda={svg};
})();
