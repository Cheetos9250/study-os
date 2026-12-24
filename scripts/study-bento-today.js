/* Today · Bento grid (owner, 1 Dec 2026: "same layout as the artifact").
   Read-only: reads the same localStorage keys Today and Stats already read; writes nothing.
   Builds: [ big exam tile (moved #heroExam) + Practice ] [ goal ring ] [ review due ] [ streak ] [ answered today ]. */
(function(){
'use strict';
var T,S,M;
function libs(){T=window.StudyToday;S=window.StudyStats;M=window.StudyMotivation||(typeof StudyMotivation!=='undefined'?StudyMotivation:null);}
function read(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function json(k){try{return JSON.parse(read(k)||'{}')||{};}catch(e){return {};}}
function data(){libs();
 var now=Date.now(),arch=(T&&T.archived)?T.archived(now):new Set(),courses=(T?T.COURSES:[]).filter(function(c){return !arch.has(c.key);});
 var raws=(T?T.COURSES:[]).map(function(c){return read('study-'+c.key);});
 var per=S?S.answersPerDay(raws):{},today=S?S.dayKey(now):'',done=per[today]||0;
 var g=M?M.goal(json('studyos.home.v1').qgoal):10;
 var due=0;courses.forEach(function(c){var rv=json('study-'+c.key).rv;if(rv&&typeof rv==='object')for(var k in rv){var v=rv[k];if(Array.isArray(v)&&Number(v[1])<=now)due++;}});
 var streak=S?S.streak(now,[per,S.pomoPerDay(read('studyos.pomolog.v1')),S.tickDays(read('studyos.today.v1'))]):0;
 return {done:done,g:g,due:due,streak:streak};
}
function ring(done,g){var p=Math.min(100,Math.round(done/g*100));return '<span class="bt-ring" style="--p:'+p+'%" role="img" aria-label="'+done+' of '+g+' questions today"><span></span></span>';}
function build(){
 var hx=document.getElementById('heroExam'),grid=document.getElementById('bento'),hero=hx&&hx.closest('.hero');if(!hx||(!grid&&!hero))return;
 if(!grid){grid=document.createElement('section');grid.id='bento';grid.className='bento';grid.setAttribute('aria-label','Today at a glance');hero.parentNode.insertBefore(grid,hero);
  var big=document.createElement('div');big.className='bt bt-hero';grid.appendChild(big);big.appendChild(hx);
  var go=document.createElement('a');go.className='bt-go';go.href='study/practice.html';go.textContent='Practice →';big.appendChild(go);
  ['goal','due','streak','today'].forEach(function(n){var t=document.createElement(n==='goal'?'div':'a');t.className='bt bt-'+n;t.id='bt-'+n;grid.appendChild(t);});
  hero.hidden=true;}
 var d=data();
 var gl=document.getElementById('bt-goal');gl.innerHTML='<small>Goal</small><span class="bt-row"><button type="button" class="bt-set" aria-label="'+d.done+'/'+d.g+' questions today. Change daily goal">'+d.done+'/'+d.g+'</button>'+ring(d.done,d.g)+'</span>';
 gl.querySelector('.bt-set').onclick=function(){var b=document.getElementById('qGoalSet');if(b){b.click();build();}};
 var du=document.getElementById('bt-due');var rv=document.querySelector('.sb.sb-rev');du.href=rv?rv.getAttribute('href'):'study/practice.html';du.innerHTML='<small>Review due</small><b>'+d.due+' →</b>';
 var st=document.getElementById('bt-streak');st.href='pages/stats.html';st.innerHTML='<small>Streak</small><b>'+d.streak+'<i> '+(d.streak===1?'day':'days')+'</i></b>';
 var td=document.getElementById('bt-today');td.href='pages/stats.html';td.innerHTML='<small>Answered today</small><b>'+d.done+'</b>';
}
function start(){build();var hx=document.getElementById('heroExam');if(hx&&window.MutationObserver)new MutationObserver(function(){var d=document.getElementById('bt-goal');if(d)build();}).observe(document.getElementById('qGoal')||hx,{childList:true});
 window.addEventListener('storage',build);window.addEventListener('studycloud:applied',function(){setTimeout(build,0);});document.addEventListener('visibilitychange',function(){if(!document.hidden)build();});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
