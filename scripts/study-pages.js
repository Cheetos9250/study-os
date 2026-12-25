/* Where each page lives (owner, 1 Dec 2026: pages moved from the repo root into three folders).
   One list for the service worker (old links work offline), 404.html (old bookmarks), StudyLast and tests.
   index.html and today.html stay at the root (accounting-textbook.html moved into subjects/, 5 Dec 2026). */
(function(root){
 'use strict';
 var FOLDERS={
  pages:['archive','calendar','classroom','desk','feedback','gemini','grades','hub','progress-backup','progress-restore','signin','stats'],
  study:['flashcards','formulas','mistakes','mock','pdf-sets','practice'],
  subjects:['acc','accounting-textbook','bmath','cycle','eco','eng','excel','iacc','je-drill','math','textbook','zh']
 };
 var MAP={};
 Object.keys(FOLDERS).forEach(function(d){FOLDERS[d].forEach(function(n){MAP[n+'.html']=d+'/'+n+'.html';});});
 /* "acc.html?tab=prac" -> "subjects/acc.html?tab=prac"; anything else comes back unchanged */
 function path(href){
  var s=String(href==null?'':href),m=/^([a-z0-9-]+\.html)([?#].*)?$/.exec(s);
  return m&&MAP[m[1]]?MAP[m[1]]+(m[2]||''):s;
 }
 var api={FOLDERS:FOLDERS,MAP:MAP,path:path};
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.StudyPages=api;
})(typeof self!=='undefined'?self:null);
