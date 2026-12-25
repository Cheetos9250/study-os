/* "Continue where I left off": the last place you studied (page + question), shown on Today.
   Stored in studyos.last.v1, a screen setting like studyos.pomo.v1: not study data, not backed up, not synced.
   Only plain page links inside this site are kept (e.g. "acc.html?tab=prac&q=123"; stored without the folder, StudyLast.path() adds it). */
(function(root){
 'use strict';
 var KEY='studyos.last.v1',SAFE=/^[a-z0-9-]+\.html(\?[A-Za-z0-9_.~%&=+-]*)?$/;
 function strip(t,n){var s=String(t==null?'':t).replace(/<[^>]*>/g,' ').replace(/[*_`#|]/g,'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1).trimEnd()+'…':s;}
 function mark(o){
  if(!o||!SAFE.test(String(o.href||'')))return false;
  var v={href:o.href,title:strip(o.title,80),sub:strip(o.sub,110),course:strip(o.course,12),t:Date.now()};
  try{localStorage.setItem(KEY,JSON.stringify(v));return true;}catch(e){return false;}
 }
 function get(){
  try{var v=JSON.parse(localStorage.getItem(KEY)||'null');return v&&SAFE.test(String(v.href))&&Number.isFinite(v.t)?v:null;}catch(e){return null;}
 }
 /* the stored link has no folder (old records too); add it for the page link */
 var FOLDER={acc:'subjects','accounting-textbook':'subjects',cycle:'subjects',eco:'subjects',eng:'subjects',excel:'subjects','je-drill':'subjects',math:'subjects',textbook:'subjects',iacc:'subjects',bmath:'subjects',zh:'subjects',
  flashcards:'study',formulas:'study',mistakes:'study',mock:'study','pdf-sets':'study',practice:'study'};
 function path(href){var m=/^([a-z0-9-]+)\.html/.exec(String(href||''));return m&&FOLDER[m[1]]?FOLDER[m[1]]+'/'+href:String(href||'');}
 var api={KEY:KEY,mark:mark,get:get,strip:strip,path:path};
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.StudyLast=api;
})(typeof window!=='undefined'?window:null);
