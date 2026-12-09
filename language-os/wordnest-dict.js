/* Language OS English dictionary: tap a word (word library, or the first lesson step) to see its meanings,
   an example and the pronunciation, from the free dictionaryapi.dev (Wiktionary data, no key).
   Only the tapped word is sent. Nothing is saved; looked-up words are kept in memory until the page closes. */
'use strict';
(function(){
 const API='https://api.dictionaryapi.dev/api/v2/entries/en/';
 /* API answer → {phonetic, audio, meanings:[{pos, defs:[{text, example}]}]}, or null when there is nothing to show */
 function parseEntry(json){
  if(!Array.isArray(json))return null;
  const phonetics=json.flatMap(e=>(e&&e.phonetics)||[]);
  const audio=phonetics.map(p=>String((p&&p.audio)||'')).find(a=>a.startsWith('https://'))||'';
  const phonetic=String(json.map(e=>e&&e.phonetic).find(Boolean)||phonetics.map(p=>p&&p.text).find(Boolean)||'');
  const meanings=json.flatMap(e=>(e&&e.meanings)||[]).map(m=>{
   const all=((m&&m.definitions)||[]).filter(d=>d&&d.definition);
   /* two definitions per part of speech; ones with an example come first */
   const defs=all.filter(d=>d.example).concat(all.filter(d=>!d.example)).slice(0,2).map(d=>({text:String(d.definition),example:String(d.example||'')}));
   return {pos:String((m&&m.partOfSpeech)||''),defs};
  }).filter(m=>m.defs.length).slice(0,3);
  return meanings.length?{phonetic,audio,meanings}:null;
 }
 if(typeof module==='object'&&module.exports){module.exports={parseEntry};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='en')return;
 const cache=new Map();
 let current=null,opener=null;
 dictName=w=>'<button type="button" class="wn-dict" data-action="dict" data-word="'+h(w.id)+'" title="Look up in dictionary">'+h(w.en)+'</button>';
 function body(entry){
  return (entry.phonetic?'<p class="wn-dict-ph">'+h(entry.phonetic)+'</p>':'')
   +entry.meanings.map(m=>'<h3>'+h(m.pos)+'</h3><ol>'+m.defs.map(d=>'<li>'+h(d.text)+(d.example?'<br><em>“'+h(d.example)+'”</em>':'')+'</li>').join('')+'</ol>').join('')
   +'<p class="wn-dict-src">Source: Wiktionary (CC BY-SA)</p>';
 }
 function show(w,html){
  const box=document.getElementById('wnDictBody');
  if(box&&current===w.id)box.innerHTML=html;                     // closed, or another word opened meanwhile: ignore
 }
 async function lookUp(w){
  const key=w.en.trim().toLowerCase();
  if(cache.has(key)){show(w,cache.get(key).html);return;}
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
  try{
   const res=await fetch(API+encodeURIComponent(key),{signal:ctrl.signal});
   if(!res.ok&&res.status!==404)throw Error('HTTP '+res.status);
   const entry=res.ok?parseEntry(await res.json()):null;
   const hit={audio:entry?entry.audio:'',html:entry?body(entry):'<p>No dictionary entry for this word.</p>'};
   cache.set(key,hit);show(w,hit.html);
  }catch{show(w,'<p>Could not reach the dictionary. Check your connection and try again.</p>');}
  finally{clearTimeout(timer);}
 }
 function open(w,from){
  current=w.id;opener=from;
  const m=document.getElementById('modalLayer');m.hidden=false;
  m.innerHTML='<div class="modal-box wn-dict-box" role="dialog" aria-modal="true" aria-labelledby="wnDictTitle"><div class="modal-head"><h2 id="wnDictTitle">'+h(w.en)+'</h2><button class="icon-small" data-action="close-modal" aria-label="Close">✕</button></div>'
   +(data.settings.thai&&w.th?'<p lang="th">'+h(w.th)+'</p>':'')
   +'<button type="button" class="btn btn-outline" data-action="dict-play" data-word="'+h(w.id)+'">♫ Listen</button>'
   +'<div id="wnDictBody" aria-live="polite"><p>Looking up…</p></div></div>';
  m.querySelector('[data-action="close-modal"]').focus();
  lookUp(w);
 }
 /* the recorded voice when the dictionary has one, otherwise the browser's own voice */
 function play(w){
  const hit=cache.get(w.en.trim().toLowerCase());
  if(hit&&hit.audio){new Audio(hit.audio).play().catch(()=>speak(w.en));return;}
  speak(w.en);
 }
 const baseClose=closeModal;
 closeModal=function(){baseClose();current=null;if(opener&&opener.isConnected)opener.focus();opener=null;};
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action;
  if(a==='dict'||a==='dict-play'){const w=getWord(el.dataset.word);if(w)(a==='dict'?open(w,el):play(w));return;}
  return baseHandle(el);
 };
 if(ui.page==='library'||ui.learn)render();
})();
