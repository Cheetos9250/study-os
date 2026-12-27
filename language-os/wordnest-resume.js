/* Language OS: a path lesson left half way opens where it was (owner, 27 Dec 2026).
   One lesson per language is kept on this device, under studyos.lesson.zh.v1 / studyos.lesson.en.v1, from the first answer until it ends.
   It is a place marker, not study progress: not backed up and not synced (like studyos.pdfpos.v1). */
'use strict';
(function(){
 const keyOf=lang=>'studyos.lesson.'+lang+'.v1';
 /* id: the step on the path; words: the word ids of a lesson, so a lesson whose words changed starts again */
 const pack=(id,words,state)=>JSON.stringify({id,words,state});
 /* The lesson compares words by identity (the right choice IS the question's word). JSON makes copies, so equal words become one object again. */
 function unpack(text,id,words){
  try{
   const one=new Map(),x=JSON.parse(text,(k,v)=>{if(!v||typeof v!=='object'||!v.hz||!v.mid)return v;const s=JSON.stringify(v);if(!one.has(s))one.set(s,v);return one.get(s);});
   return x&&x.id===id&&x.words===words&&x.state||null;
  }catch{return null;}
 }
 if(typeof module==='object'&&module.exports){module.exports={pack,unpack,keyOf};return;}
 window.WordNestResume={
  save(lang,id,words,state){try{localStorage.setItem(keyOf(lang),pack(id,words,state));}catch{}},          // storage full: the lesson only starts again
  load(lang,id,words){try{return unpack(localStorage.getItem(keyOf(lang)),id,words);}catch{return null;}},
  clear(lang){try{localStorage.removeItem(keyOf(lang));}catch{}}
 };
})();
