/* Language OS English dictionary: tap a word (word library, or the first lesson step) to see its meanings,
   an example and the pronunciation, from the free dictionaryapi.dev (Wiktionary data, no key).
   Adding a word: the Add form (also offered when a library search finds no such word) shows the meaning and
   fills the example sentence. Only that one word is sent. Looked-up entries are kept in memory until the page
   closes; nothing is saved unless the owner presses Save word. */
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
 function firstExample(entry){
  const d=entry&&entry.meanings.flatMap(m=>m.defs).find(d=>d.example);
  return d?d.example.slice(0,220):'';                            // 220 = the form's maxlength
 }
 /* the searched text, when it looks like an English word that is not in the list yet */
 function newWord(query,words){
  const q=String(query||'').trim().toLowerCase();
  return /^[a-z][a-z' -]{0,63}[a-z]$/.test(q)&&!words.some(w=>w.en.toLowerCase()===q)?q:'';
 }
 if(typeof module==='object'&&module.exports){module.exports={parseEntry,firstExample,newWord};return;}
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
 /* entry, or null when the dictionary does not know the word; throws when it cannot be reached */
 async function fetchEntry(key){
  if(cache.has(key))return cache.get(key);
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
  try{
   const res=await fetch(API+encodeURIComponent(key),{signal:ctrl.signal});
   if(!res.ok&&res.status!==404)throw Error('HTTP '+res.status);
   const entry=res.ok?parseEntry(await res.json()):null;
   cache.set(key,entry);return entry;
  }finally{clearTimeout(timer);}
 }
 const NONE='<p>No dictionary entry for this word.</p>',OFFLINE='<p>Could not reach the dictionary. Check your connection and try again.</p>';
 async function lookUp(w){
  try{const entry=await fetchEntry(w.en.trim().toLowerCase());show(w,entry?body(entry):NONE);}
  catch{show(w,OFFLINE);}
 }
 async function fillForm(input){
  const key=input.value.trim().toLowerCase(),example=document.getElementById('newExample');
  let box=document.getElementById('wnAddDict');
  if(!box){box=document.createElement('div');box.id='wnAddDict';box.className='wide wn-dict-box';box.style.cssText='padding:4px 14px;border-radius:14px';box.setAttribute('aria-live','polite');input.form.insertBefore(box,input.form.querySelector('.modal-actions'));}
  if(example.dataset.auto===example.value)example.value='';          // our own fill for the previous word
  if(!key){box.innerHTML='';return;}
  box.innerHTML='<p>Looking up…</p>';
  let entry,html;
  try{entry=await fetchEntry(key);html=entry?body(entry):NONE;}catch{html=OFFLINE;}
  if(!box.isConnected||input.value.trim().toLowerCase()!==key)return; // closed, or the word changed meanwhile
  box.innerHTML=html;
  const text=firstExample(entry);
  if(text&&!example.value){example.value=text;example.dataset.auto=text;}
 }
 document.addEventListener('change',e=>{if(e.target.id==='newWord')fillForm(e.target);});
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
 const baseRows=libraryRowsHTML;
 libraryRowsHTML=function(){
  const q=newWord(ui.libraryFilter,allWords());
  return (q?'<button type="button" class="btn btn-primary" data-action="dict-add">+ Add “'+h(q)+'”</button>':'')+baseRows();
 };
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action;
  if(a==='dict-add'){const q=newWord(ui.libraryFilter,allWords());if(q){openModal();const i=document.getElementById('newWord');i.value=q;fillForm(i);document.getElementById('newThai').focus();}return;}
  if(a==='dict'||a==='dict-play'){const w=getWord(el.dataset.word);if(w)(a==='dict'?open(w,el):play(w));return;}
  return baseHandle(el);
 };
 if(ui.page==='library'||ui.learn)render();
})();
