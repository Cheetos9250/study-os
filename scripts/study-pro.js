/* Two-pane layout for the main pages on wide screens (owner approved the prototype, 18 Dec 2026).
   Moves existing elements into a right-hand panel at >=1100px and puts them back below that.
   Loaded by study-nav.js. Reads and writes no study data. */
(function(){
'use strict';
if(window.StudyPro||!window.matchMedia)return;
var file=(location.pathname.split('/').pop()||'index.html').toLowerCase();
function $(s){return document.querySelector(s);}
function withHead(sel){var e=$(sel),h=e&&e.previousElementSibling;return e?(h&&h.tagName==='H2'?[h,e]:[e]):[];}
function link(href,label,sub){var a=document.createElement('a');a.className='pro-link';a.href=href;if(!sub){a.textContent=label;return a;}var t=document.createElement('span');t.textContent=label;var s=document.createElement('small');s.textContent=sub;t.appendChild(s);a.appendChild(t);var c=document.createElement('i');c.setAttribute('aria-hidden','true');c.textContent='›';a.appendChild(c);return a;}
var PAGES={
 'index.html':function(){return ['#bt-goal','#bt-due','#bt-streak','#bt-today','#examsH','#exams','.pomo'].map($);},
 'practice.html':function(){return withHead('main > section.grid:not(#courses)');},
 'flashcards.html':function(){return withHead('#langs');},
 'calendar.html':function(){return ['#exH','#exBox','#dueH','#dueBox'].map($);},
 'grades.html':function(){return ['#gpa'].map($);},
 'formulas.html':function(){return ['.fbar input'].map($);},
 'hub.html':function(){return [$('#hubSide')];},
 'archive.html':function(){return [];}
};
/* pages with nothing to move: the panel holds the search field, so every page has the same frame.
   Not je-drill or cycle: their journal tables need the full width. */
['mock.html','mistakes.html','pdf-sets.html','stats.html','classroom.html','gemini.html','feedback.html','progress-backup.html','progress-restore.html'].forEach(function(f){PAGES[f]=function(){return [];};});
var CRUMB={'je-drill.html':'ACC','cycle.html':'ACC','mock.html':'','mistakes.html':'','pdf-sets.html':''};
var pick=PAGES[file];
/* Lessons (summary) mode of a course page: the chapter filter goes in the side panel. */
var sum=/^(acc|eco|math|iacc|bmath|eng|zh|textbook)\.html$/.test(file)&&/[?&]tab=sum\b/.test(location.search);
if(sum)pick=function(){return [$('#sumCats')];};
var mq=matchMedia('(min-width:1100px)'),side=null,moved=[],detail=null;
/* Flashcards mode of a course page: today's counts, chapters and the card settings go in the side panel. */
var cards=/^(acc|eco|math|iacc|bmath|eng|zh)\.html$/.test(file)&&!/[?&](tab=(sum|prac)|cram=1)\b/.test(location.search);
if(cards)pick=function(){return ['#srsCounts','#tab-cards > .controls','#cats'].map($);};
function root(){return $('body > .page, body > .container, body > main:not(.wrap), html.runner body > main.wrap, html.cardpage body > main.wrap');}
/* Practice question page (acc, eco, math with ?tab=prac): score, tools and the question numbers go in the side panel.
   The engine re-renders #qBody on every answer, so the new pieces replace the old ones each time. */
var runner=/^(acc|eco|math|iacc|bmath)\.html$/.test(file)&&/[?&]tab=prac\b/.test(location.search)&&!/[?&]cram=1\b/.test(location.search),tools=null,FAB=['calcBtn','qnBtn','swBox'];
function runnerOn(){
 var box=document.getElementById('qBody');
 if(!tools){tools=document.createElement('div');tools.className='pro-tools';}
 function take(sel,into){var fresh=box.querySelector(sel);if(!fresh)return;
  [].forEach.call(side.querySelectorAll(sel),function(o){o.remove();});(into||side).appendChild(fresh);}
 if(box.querySelector('.score'))[].forEach.call(side.querySelectorAll('.score,.cells,#qscr'),function(o){o.remove();});
 take('.score');
 if(tools.parentNode!==side)side.appendChild(tools);
 take('#qscr',tools);
 FAB.forEach(function(id){var b=document.getElementById(id);if(b&&b.parentNode!==tools)tools.appendChild(b);});
 take('.cells');
 var cc=side.querySelector('.cells');if(cc&&!cc.__f){cc.__f=1;var upd=function(){cc.classList.toggle('more',cc.scrollHeight-cc.scrollTop-cc.clientHeight>4);};cc.addEventListener('scroll',upd,{passive:true});requestAnimationFrame(upd);setTimeout(upd,300);}
 var sc=side.querySelector('.score');if(sc&&side.firstChild!==sc)side.insertBefore(sc,side.firstChild);
}
function runnerOff(){
 var box=document.getElementById('qBody');if(!side||!box)return;
 var sc=side.querySelector('.score'),ce=side.querySelector('.cells'),sb=side.querySelector('#qscr'),nx=box.querySelector('#qnext');
 if(sc)box.insertBefore(sc,box.firstChild);if(ce)box.appendChild(ce);if(sb&&nx)nx.parentNode.insertBefore(sb,nx);
 FAB.forEach(function(id){var b=document.getElementById(id);if(b)document.body.appendChild(b);});
}
function on(){
 var r=root();if(!r||(runner&&!document.getElementById('qBody')))return;
 if(!side){side=document.createElement('aside');side.className='pro-side';side.setAttribute('aria-label','Side panel');}
 if(!side.parentNode){r.appendChild(side);document.documentElement.classList.add('pro');
  if(file==='archive.html'&&!side.firstChild){var h=document.createElement('h2');h.textContent='Data and backup';side.appendChild(h);
   side.appendChild(link('pages/progress-backup.html','Back up Study OS data','Download a JSON snapshot'));side.appendChild(link('pages/stats.html','All-time stats','Lifetime questions, hours and streaks'));}
  if(file==='grades.html'){document.documentElement.classList.add('pro-grades');if(!side.firstChild){var g=document.createElement('h2');g.textContent='Term summary';side.appendChild(g);}}
  if(file==='formulas.html'&&!detail){detail=document.createElement('div');detail.className='pro-detail';detail.setAttribute('aria-live','polite');detail.textContent='Tap a formula to see it here.';}
 }
 /* search is a field at the top of the panel (opens the same search as Ctrl K) */
 if(!side.querySelector('.pro-find')){var q=document.createElement('button');q.type='button';q.className='pro-find';
  q.innerHTML='<span><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" style="vertical-align:-2px;margin-right:8px"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>Search…</span><i>Ctrl K</i>';
  q.onclick=function(){var b=document.querySelector('#studyNav .sn-find');if(b)b.click();};
  side.insertBefore(q,side.firstChild);}
 document.documentElement.classList.add('pro-hasfind');
 if(runner){runnerOn();if(side.firstChild!==side.querySelector('.pro-find'))side.insertBefore(side.querySelector('.pro-find'),side.firstChild);return;}
 pick().forEach(function(e){if(!e||side.contains(e))return;
  var mark=document.createComment('pro');e.parentNode.insertBefore(mark,e);moved.push([e,mark]);side.appendChild(e);});
 if(detail&&!side.contains(detail))side.appendChild(detail);
}
function off(){
 if(runner)runnerOff();
 moved.forEach(function(m){if(m[1].parentNode){m[1].parentNode.insertBefore(m[0],m[1]);m[1].remove();}});moved=[];
 if(side)side.remove();document.documentElement.classList.remove('pro','pro-hasfind','pro-grades');
}
function apply(){if(mq.matches&&!document.documentElement.classList.contains('sn-insheet'))on();else off();}
function start(){
 if(cards||sum)document.documentElement.classList.add('cardpage');
 var h1=CRUMB[file]!==undefined&&$('h1');
 if(h1&&!$('.course-crumb')){var n=document.createElement('div');n.className='course-crumb';
  var a=link('study/practice.html','← Practice');a.className='';n.appendChild(a);
  if(CRUMB[file]){n.appendChild(document.createTextNode('/'));var t=document.createElement('span');t.className='course-tag';t.textContent=CRUMB[file];t.style.setProperty('--sc','#3f9b7c');n.appendChild(t);}
  h1.parentNode.insertBefore(n,h1);}
 if(runner){runnerStart();}else if(!pick)return;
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
  var t=s.querySelector('.ft'),h=document.createElement('h3');h.textContent=t?t.textContent:s.textContent;detail.appendChild(h);
  var ref=s.parentNode.dataset.ref;if(ref){var rf=document.createElement('div');rf.className='pro-ref';rf.textContent=ref;detail.appendChild(rf);}
  var pre=s.parentNode.querySelector('pre'),ln=pre?pre.textContent.split('\n'):[];
  if(ln.length){var bx=document.createElement('pre');bx.textContent=ln[0];detail.appendChild(bx);
   ln.slice(1).forEach(function(x){var pp=document.createElement('p');pp.textContent=x;detail.appendChild(pp);});}
  var xx=window.fxExtras&&window.fxExtras(s.parentNode);if(xx)detail.appendChild(xx);
 });
}
function runnerStart(){
 document.documentElement.classList.add('runner');
 var h=$('main.wrap > header');
 if(h&&!h.querySelector('.pro-back')){var a=link('study/practice.html','← Practice');a.className='pro-back';h.insertBefore(a,h.firstChild);}
 /* the calculator and notes buttons are created on <body> by their own scripts */
 new MutationObserver(function(){if(mq.matches&&side&&side.parentNode)FAB.forEach(function(id){var b=document.getElementById(id);if(b&&b.parentNode===document.body)tools.appendChild(b);});}).observe(document.body,{childList:true});
 /* keys: A-D answer, left/right arrows move between questions */
 document.addEventListener('keydown',function(e){
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  var t=e.target;if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;
  var calc=document.getElementById('calc');
  /* only when nothing else has focus or is open: a stray A must never record an answer */
  if(t&&t!==document.body&&t!==document.documentElement&&!(t.closest&&t.closest('#qBody .qcard')))return;
  if((calc&&!calc.hidden)||document.documentElement.classList.contains('qn-open')||$('dialog[open],#snSheet,#snAlert'))return;
  var b=null,k=String(e.key).toLowerCase(),i='abcd'.indexOf(k);if(i<0)i='1234'.indexOf(k);
  if(k==='f'&&!e.metaKey&&!e.ctrlKey&&!e.altKey)b=document.getElementById('qflag');
  else if(e.key==='ArrowRight')b=document.getElementById('qnext');
  else if(e.key==='ArrowLeft')b=document.getElementById('qprev');
  else if(e.key==='Enter'&&document.querySelector('#qBody .opt.right,#qBody .opt.wrong'))b=document.getElementById('qnext');
  else if(i>=0&&e.key.length===1)b=document.querySelectorAll('#qBody .qcard .opts .opt')[i];
  if(b&&!b.disabled){e.preventDefault();b.click();}
 });
}
window.StudyPro={apply:apply};
/* the loading screen (study-bento.css) stays until the layout is built, so the old layout never shows */
function ready(){document.documentElement.classList.add('sn-ready');}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){start();ready();});else{start();ready();}
})();
