/* Language OS English dictionary: tap a word (word library, or the first lesson step) to see its meanings,
   an example and the pronunciation, from the free dictionaryapi.dev (Wiktionary data, no key).
   Adding a word: the Add form (also offered when a library search finds no such word) shows the meaning and
   fills the example sentence. Only that one word is sent. Looked-up entries are kept in memory until the page
   closes; nothing is saved unless the owner presses Save word.
   Word bank (25 Dec 2026): the buttons A1-C2 on the Words page list every word of a CEFR level. bank-en.json has rows
   [level, word/other spellings, parts of speech, Thai] and loads on the first search or level tap. Bank words are not in
   allWords(): lessons, counts and reviews keep to the owner's words, and an answer counts toward the daily goal only. */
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
 const POS={n:'noun',v:'verb',adj:'adjective',adv:'adverb',prep:'preposition',conj:'conjunction',pron:'pronoun',det:'determiner',aux:'modal verb',int:'interjection',num:'number',to:'to + verb'};
 const bankWords=rows=>rows.map(([level,word,pos,th])=>{
  const [en,...also]=word.split('/');
  return {id:'bank-'+en,en,also,th,level,pos:pos.split(',').map(p=>POS[p]||p).join(', '),example:'',emoji:'',category:'bank'};
 });
 /* the word itself first, then words that start with the text, then the rest; Thai finds words too */
 function searchBank(query,list,max=20){
  const q=String(query||'').trim().toLowerCase();if(!q)return [];
  const rank=w=>{const all=[w.en].concat(w.also).map(x=>x.toLowerCase());return all.includes(q)?0:all.some(x=>x.startsWith(q))?1:w.th.includes(q)||(q.length>2&&all.some(x=>x.includes(q)))?2:3;};
  return list.map(w=>[rank(w),w]).filter(x=>x[0]<3).sort((a,b)=>a[0]-b[0]).slice(0,max).map(x=>x[1]);
 }
 /* six words for one matching round: no two with the same Thai */
 function pickSix(list){
  const seen=new Set(),out=[];
  for(const w of list.map(w=>[Math.random(),w]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])){if(seen.has(w.th))continue;seen.add(w.th);out.push(w);if(out.length===6)break;}
  return out;
 }
 if(typeof module==='object'&&module.exports){module.exports={parseEntry,firstExample,newWord,bankWords,searchBank,pickSix};return;}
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
   +(w.category==='bank'?' <button type="button" class="btn btn-outline" data-action="dict-add" data-word="'+h(w.id)+'">+ Add to my words</button>':'')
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
 /* ---------- word bank ---------- */
 const LEVELS=['A1','A2','B1','B2','C1','C2'];
 let bank=null,byId=null,loading=null,failed=false,level='';
 const loadBank=()=>bank?Promise.resolve():loading=loading||fetch('./bank-en.json?v=1').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(j=>{bank=bankWords(j);byId=new Map(bank.map(w=>[w.id,w]));}).finally(()=>{loading=null;});
 bankWord=id=>byId?byId.get(id):undefined;
 const repaint=()=>{const box=document.getElementById('wordList');if(box&&ui.page==='library')box.innerHTML=libraryRowsHTML();};
 /* a bank word that is also one of the owner's words is shown, played and practised as that word */
 const mine=list=>{const own=new Map(allWords().map(w=>[w.en.trim().toLowerCase(),w]));return list.map(w=>{const o=own.get(w.en.toLowerCase());return {w:o||w,row:w,own:!!o};});};
 const levelWords=()=>mine(bank.filter(w=>w.level===level));
 const bankRow=({w,row})=>'<div class="word-row"><div class="word-meta wb-meta"><h3>'+dictName(w)+(row.also.length?' <small>'+h(row.also.join(', '))+'</small>':'')+(level?'':' <small>'+row.level+'</small>')+'</h3><p><span lang="th">'+h(w.th)+'</span> · '+h(row.pos)+'</p></div><div class="word-trail"><button class="icon-small" data-action="speak" data-word="'+h(w.id)+'" aria-label="Listen to '+h(w.en)+'">♫</button></div></div>';
 /* both word lists ask to be named wherever their words are listed */
 const source=levels=>'<p class="wb-src">Words and levels: '+[levels.some(l=>l[0]!=='C')&&'The <a href="http://www.cefr-j.org/download.html" target="_blank" rel="noopener">CEFR-J Wordlist</a> Version 1.5, compiled by Yukio Tono, Tokyo University of Foreign Studies',levels.some(l=>l[0]==='C')&&'<a href="https://github.com/openlanguageprofiles/olp-en-cefrj" target="_blank" rel="noopener">Octanove Vocabulary Profile C1/C2</a> (CC BY-SA 4.0)'].filter(Boolean).join('; ')+'. Thai by AI.</p>';
 function levelHTML(){
  if(!bank){
   if(failed)return '<p>Could not load the words. Check your connection and tap the level again.</p>';
   loadBank().catch(()=>{failed=true;}).then(repaint);return '<p>Loading…</p>';
  }
  const list=levelWords(),more=list.length-ui.libraryLimit;
  return '<div class="wb-bar"><p>'+list.length.toLocaleString('en')+' words</p><button type="button" class="btn btn-primary" data-action="wb-match">Match 6 words</button></div>'
   +list.slice(0,ui.libraryLimit).map(bankRow).join('')+(more>0?'<button class="btn btn-outline" data-action="lib-more">Show more ('+more.toLocaleString('en')+')</button>':'')
   +source([level]);
 }
 const baseRows=libraryRowsHTML,baseLibrary=libraryHTML;
 libraryRowsHTML=function(){
  if(level)return levelHTML();
  const text=ui.libraryFilter.trim(),q=newWord(text,allWords()),add=q?'<button type="button" class="btn btn-primary" data-action="dict-add">+ Add “'+h(q)+'”</button>':'';
  if(!text||ui.libraryCategory!=='all'||ui.libraryFavorites)return add+baseRows();
  if(!bank&&!failed)loadBank().catch(()=>{failed=true;}).then(repaint);          // offline: the owner's words still answer
  const more=bank?mine(searchBank(text,bank,40)).filter(x=>!x.own).slice(0,20):[];
  return add+(more.length&&!filteredWords().length?'':baseRows())+(more.length?'<h2 class="wb-more">More words</h2>'+more.map(bankRow).join('')+source(more.map(x=>x.row.level)):'');
 };
 libraryHTML=function(){
  return baseLibrary().replace('<div class="word-list"','<div class="u-cats" role="group" aria-label="Level">'+LEVELS.map(l=>'<button type="button" class="'+(level===l?'on':'')+'" data-action="wb-level" data-v="'+l+'" aria-pressed="'+(level===l)+'">'+l+'</button>').join('')+'</div><div class="word-list"');
 };
 /* typing or choosing a category goes back to the owner's list; runs before the page's own listener paints it */
 const leaveLevel=()=>{if(!level)return;level='';document.querySelectorAll('[data-action="wb-level"]').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed','false');});};
 document.addEventListener('input',e=>{if(e.target.id==='librarySearch'){failed=false;leaveLevel();}},true);
 document.addEventListener('change',e=>{if(e.target.id==='libraryCategory')leaveLevel();},true);
 /* matching round: the page's own Match game, with words of one level */
 function startMatch(){
  const ids=pickSix(levelWords().map(x=>x.w)).map(w=>w.id);if(!ids.length)return;
  ui.game={mode:'match',bank:level,ids,index:0,score:0,wrong:0,answer:null,result:false,match:{left:null,right:null,matched:[],rightOrder:shuffled(ids),errors:0}};
  ui.page='practice';render();window.scrollTo({top:0,behavior:'instant'});
 }
 const baseRecord=recordAnswer;
 recordAnswer=function(id,correct){
  if(!String(id).startsWith('bank-'))return baseRecord(id,correct);
  if(window.WordNestSync)WordNestSync.count(correct,null);          // no schedule: only the daily goal
 };
 const basePractice=practiceHTML;
 practiceHTML=function(){
  const g=ui.game;if(!g||!g.bank)return basePractice();
  if(!g.result)return basePractice().replace('← All games','← Back to words');
  return heading('Session complete','')+'<div class="game-play-card result-card"><h2>'+(g.wrong?'Nice effort!':'Perfect round!')+'</h2><p>6 pairs matched, '+g.wrong+' wrong '+(g.wrong===1?'try':'tries')+'.</p><button class="btn btn-primary" data-action="wb-match">Next 6 words</button> <button class="btn btn-outline" data-action="exit-game">Back to words</button></div>';
 };
 const css=document.createElement('style');
 css.textContent='.wb-bar{display:flex;align-items:center;justify-content:space-between;gap:12px}.wb-bar p{margin:0}.wb-meta{min-width:0;overflow-wrap:anywhere}.wb-meta p{white-space:normal!important}.wb-meta h3 small{font-size:12px;font-weight:400;color:var(--muted)}.wb-more{font-size:18px;margin:14px 0 2px}.wb-src{font-size:12px;color:var(--muted)}.wb-src a{color:var(--link)}';
 document.head.appendChild(css);
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action;
  if(a==='dict-add'){
   const q=newWord(ui.libraryFilter,allWords()),b=bankWord(el.dataset.word||'bank-'+q),word=b?b.en:q;
   if(word){openModal();const i=document.getElementById('newWord'),t=document.getElementById('newThai');i.value=word;if(b){t.value=b.th;document.getElementById('newLevel').value=b.level;}fillForm(i);(b?document.getElementById('newExample'):t).focus();}
   return;
  }
  if(a==='wb-level'){
   level=level===el.dataset.v?'':el.dataset.v;failed=false;ui.libraryFilter='';ui.libraryCategory='all';ui.libraryFavorites=false;ui.libraryLimit=50;render();
   const b=document.querySelector('[data-action="wb-level"][data-v="'+el.dataset.v+'"]');if(b)b.focus({preventScroll:true});return;
  }
  if(a==='wb-match'){if(!level&&ui.game&&ui.game.bank)level=ui.game.bank;startMatch();return;}
  if(a==='exit-game'&&ui.game&&ui.game.bank){level=ui.game.bank;page('library');return;}
  if(a==='filter-fav')leaveLevel();
  if(a==='dict'||a==='dict-play'){const w=getWord(el.dataset.word);if(w)(a==='dict'?open(w,el):play(w));return;}
  return baseHandle(el);
 };
 if(ui.page==='library'||ui.learn)render();
})();
