/* Classroom assignments, automatic (owner, 1 Dec 2026: "tasks should add themselves").
   The owner's Classroom Apps Script pushes the assignment list to the progress Worker (/classroom); this file reads it
   with the cloud-sync key and shows open assignments under Tasks on Today. It never writes study data or Today's own
   tasks: the list is a read-only copy kept in the cache key studyos.classroomauto.v1 (not progress, not backed up). */
(function(){
'use strict';
var CACHE='studyos.classroomauto.v1',HIDE='studyos.classroomauto.hidden.v1';
/* owner, 1 Dec 2026: "Late submission" posts are for students who missed the deadline, not for him; and any item can be hidden */
var SKIP=/^\s*late submission\b/i;
function hidden(){try{var a=JSON.parse(localStorage.getItem(HIDE)||'[]');return Array.isArray(a)?a:[];}catch(e){return [];}}
function read(){try{var v=JSON.parse(localStorage.getItem(CACHE)||'null');return v&&Array.isArray(v.tasks)?v:null;}catch(e){return null;}}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function open(v){var h=hidden();return (v&&v.tasks||[]).filter(function(t){return !t.done&&!SKIP.test(t.title||'')&&h.indexOf(t.id)<0;}).sort(function(a,b){return (a.due||'9').localeCompare(b.due||'9');});}
function dueLabel(due){if(!due)return 'No due date';var d=due.slice(0,10),now=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
 var days=Math.round((Date.parse(d)-Date.parse(now))/86400000);var t=due.length>10?' '+due.slice(11,16):'';
 return days<0?'Overdue ('+d.slice(8)+'/'+d.slice(5,7)+')':days===0?'Due today'+t:days===1?'Due tomorrow'+t:'Due in '+days+' days';}
function render(){
 var box=document.getElementById('tasks');if(!box)return;
 var el=document.getElementById('classroomAuto');
 if(!el){el=document.createElement('div');el.id='classroomAuto';el.className='cr-auto';box.parentNode.insertBefore(el,box);}
 var list=open(read());el.hidden=!list.length;
 el.innerHTML=list.length?'<p class="cr-h">From Classroom · '+list.length+' to do</p>'+list.map(function(t){
  return '<div class="cr-row"><span class="cr-t"><b>'+esc(t.title)+'</b><small>'+esc(t.course||'Classroom')+' · '+esc(dueLabel(t.due))+'</small></span>'
   +(/^https?:\/\//i.test(t.url||'')?'<a class="cr-go" href="'+esc(t.url)+'" target="_blank" rel="noopener">Open</a>':'')+'<button type="button" class="cr-x" data-hide="'+esc(t.id)+'" aria-label="Hide '+esc(t.title)+'">×</button></div>';}).join(''):'';
 el.onclick=function(e){var b=e.target.closest&&e.target.closest('[data-hide]');if(!b)return;var h=hidden();h.push(b.getAttribute('data-hide'));try{localStorage.setItem(HIDE,JSON.stringify(h.slice(-300)));}catch(x){}render();document.dispatchEvent(new Event('classroomauto'));};
}
window.StudyClassroomAuto={read:read,open:open};
function refresh(){if(!window.StudyCloud||!StudyCloud.classroom)return;StudyCloud.classroom().then(function(v){
 if(v&&Array.isArray(v.tasks)){try{localStorage.setItem(CACHE,JSON.stringify({at:v.at||0,tasks:v.tasks}));}catch(e){}render();document.dispatchEvent(new Event('classroomauto'));}});}
function start(){render();refresh();document.addEventListener('visibilitychange',function(){if(!document.hidden)refresh();});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
