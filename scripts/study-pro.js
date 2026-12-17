/* Two-pane layout for the main pages on wide screens (owner approved the prototype, 18 Dec 2026).
   Moves existing elements into a right-hand panel at >=1100px and puts them back below that.
   Loaded by study-nav.js. Reads and writes no study data. */
(function(){
'use strict';
if(window.StudyPro||!window.matchMedia)return;
var file=(location.pathname.split('/').pop()||'index.html').toLowerCase();
function $(s){return document.querySelector(s);}
function withHead(sel){var e=$(sel),h=e&&e.previousElementSibling;return e?(h&&h.tagName==='H2'?[h,e]:[e]):[];}
function link(href,label){var a=document.createElement('a');a.className='pro-link';a.href=href;a.textContent=label;return a;}
var PAGES={
 'index.html':function(){return ['.pomo','#bt-goal','#bt-due','#bt-streak','#bt-today'].map($);},
 'practice.html':function(){return withHead('main > section.grid:not(#courses)');},
 'flashcards.html':function(){return withHead('#langs');},
 'calendar.html':function(){var h=[].filter.call(document.querySelectorAll('h2'),function(x){return /^\s*Exam/.test(x.textContent);})[0],b=h&&h.nextElementSibling;return b?[h,b]:[];},
 'grades.html':function(){return ['#gpa','main .btns'].map($);},
 'formulas.html':function(){return ['.fbar input'].map($);},
 'archive.html':function(){return [];}
};
var pick=PAGES[file];
var mq=matchMedia('(min-width:1100px)'),side=null,moved=[],detail=null;
function root(){return $('body > .page, body > .container');}
function on(){
 var r=root();if(!r)return;
 if(!side){side=document.createElement('aside');side.className='pro-side';side.setAttribute('aria-label','Side panel');}
 if(!side.parentNode){r.appendChild(side);document.documentElement.classList.add('pro');
  if(file==='archive.html'&&!side.firstChild){var h=document.createElement('h2');h.textContent='Data and backup';side.appendChild(h);
   side.appendChild(link('pages/progress-backup.html','Back up Study OS data'));side.appendChild(link('pages/stats.html','All-time stats'));}
  if(file==='formulas.html'&&!detail){detail=document.createElement('div');detail.className='pro-detail';detail.setAttribute('aria-live','polite');detail.textContent='Tap a formula to see it here.';}
 }
 pick().forEach(function(e){if(!e||side.contains(e))return;
  var mark=document.createComment('pro');e.parentNode.insertBefore(mark,e);moved.push([e,mark]);side.appendChild(e);});
 if(detail&&!side.contains(detail))side.appendChild(detail);
}
function off(){
 moved.forEach(function(m){if(m[1].parentNode){m[1].parentNode.insertBefore(m[0],m[1]);m[1].remove();}});moved=[];
 if(side)side.remove();document.documentElement.classList.remove('pro');
}
function apply(){if(mq.matches&&!document.documentElement.classList.contains('sn-insheet'))on();else off();}
function start(){
 if(!pick)return;
 apply();
 if(mq.addEventListener)mq.addEventListener('change',apply);else mq.addListener(apply);
 /* some parts are built by later scripts (Today's tiles): pick them up when they appear */
 var t=0,mo=new MutationObserver(function(){if(t)return;t=requestAnimationFrame(function(){t=0;if(mq.matches)apply();});});
 var r=root();if(r)mo.observe(r,{childList:true,subtree:true});
 if(file==='formulas.html')document.addEventListener('click',function(e){
  var s=e.target.closest&&e.target.closest('#out summary');if(!s||!detail||!mq.matches)return;
  e.preventDefault();
  var cur=$('#out details.pro-on');if(cur)cur.classList.remove('pro-on');
  s.parentNode.classList.add('pro-on');
  detail.textContent='';
  var h=document.createElement('h3');h.textContent=s.textContent;detail.appendChild(h);
  var pre=s.parentNode.querySelector('pre');if(pre)detail.appendChild(pre.cloneNode(true));
 });
}
window.StudyPro={apply:apply};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
