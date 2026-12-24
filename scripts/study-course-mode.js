/* Course pages show one mode at a time: Flashcards (?tab=cards, default), Lessons (?tab=sum) or Practice (?tab=prac).
   Clicks the page's own tab button, hides the tab bar and renames the header. Reads and writes no storage. */
(function(){
 'use strict';
 var LABEL={cards:'Flashcards',sum:'Lessons',prac:'Practice'};
 var NAME={acc:'Foundations of Accounting',eco:'Principles of Economics',math:'Mathematics for Life',iacc:'Intermediate Accounting 1',bmath:'Foundation Mathematics for Business',eng:'English for Communication 1',zh:'Chinese'};
 var TAG={acc:['ACC','#3f9b7c'],eco:['ECO','#b9801c'],math:['MATH','#3f7fc0'],iacc:['IACC','#0f9488'],bmath:['BMATH','#6366f1'],eng:['ENG','#8b6fc0'],zh:['ZH','#c2566b']};
 /* Flashcards and Lessons show a way back to Lessons and the three modes; each tab opens its own address, so the menu highlight follows. */
 function head(key,h1){
  var header=h1&&h1.parentNode;if(!header||!TAG[key]||header.querySelector('.course-crumb'))return;
  var n=document.createElement('div'),a=document.createElement('a'),t=document.createElement('span');
  n.className='course-crumb';a.href='pages/hub.html';a.textContent='← Courses';
  t.className='course-tag';t.textContent=TAG[key][0];t.style.setProperty('--sc',TAG[key][1]);
  n.appendChild(a);n.appendChild(document.createTextNode('/'));n.appendChild(t);header.insertBefore(n,header.firstChild);
  [].forEach.call(document.querySelectorAll('.tabs button'),function(b){b.addEventListener('click',function(e){
   if(e.isTrusted&&b.dataset.tab!==window.StudyMode.tab)location.href=location.pathname+'?tab='+b.dataset.tab;});});
 }
 function pick(search){var t=new URLSearchParams(search).get('tab');return Object.prototype.hasOwnProperty.call(LABEL,t)?t:'cards';}
 function apply(){
  var tab=pick(location.search),btn=document.querySelector('.tabs button[data-tab="'+tab+'"]');
  if(!btn||btn.hidden){tab='cards';btn=document.querySelector('.tabs button[data-tab="cards"]');}
  if(btn&&btn.getAttribute('aria-selected')!=='true')btn.click();
  document.documentElement.classList.add('mode-locked');
  document.documentElement.setAttribute('data-mode',tab);
  var key=typeof D==='object'&&D&&D.key,h1=document.querySelector('header h1'),sub=document.querySelector('header span');
  if(h1&&NAME[key])h1.textContent=NAME[key];
  if(sub)sub.textContent=LABEL[tab];
  document.title=(NAME[key]||document.title)+' · '+LABEL[tab]+' — Study OS';
  window.StudyMode={tab:tab};
  if(tab!=='prac')head(key,h1);
 }
 if(typeof module==='object'&&module.exports)module.exports={pick:pick,LABEL:LABEL,NAME:NAME};
 else if(typeof document!=='undefined')apply();
})();
