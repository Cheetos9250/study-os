/* Language OS Chinese dictionary (?lang=zh → Dictionary): type Chinese characters to get pinyin, meanings and
   audio from CC-CEDICT, kept in data/cedict/ (built by scripts/build-cedict.cjs). Pinyin or English finds words
   in the flashcard deck only. The answer side of a Chinese flashcard links here. Nothing is saved or sent out. */
'use strict';
(function(){
 const SHARDS=64,MAX=20;
 const shard=word=>word.codePointAt(0)%SHARDS;
 const HAN=/\p{Script=Han}/u;
 const MARKS={a:'āáǎà',e:'ēéěè',i:'īíǐì',o:'ōóǒò',u:'ūúǔù','ü':'ǖǘǚǜ'};
 /* "xue2 xi2" → "xué xí" (CC-CEDICT writes ü as u:, and 5 is the neutral tone) */
 function toneMarks(pinyin){
  return String(pinyin).replace(/u:/g,'ü').replace(/U:/g,'Ü').replace(/([A-Za-zÜü]+)([1-5])/g,(m,s,n)=>{
   if(n==='5')return s;
   const low=s.toLowerCase();
   let i=low.indexOf('a');
   if(i<0)i=low.indexOf('e');
   if(i<0&&low.includes('ou'))i=low.indexOf('o');
   if(i<0)for(let k=low.length-1;k>=0;k--)if('iouü'.includes(low[k])){i=k;break;}
   if(i<0)return s;
   const mark=MARKS[low[i]][n-1];
   return s.slice(0,i)+(s[i]===low[i]?mark:mark.toUpperCase())+s.slice(i+1);
  });
 }
 const plain=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f\s]/g,'').toLowerCase();
 /* deck words matching characters, pinyin (tones optional) or an English meaning */
 function deckMatches(query,words){
  const q=query.trim().toLowerCase();
  if(!q)return [];
  if(HAN.test(q))return words.filter(w=>w.hz.includes(q)||(q.includes(w.hz)&&w.hz.length>1)).slice(0,MAX);
  const p=plain(q);
  return words.filter(w=>plain(w.py).startsWith(p)||(q.length>1&&(w.en+' '+(w.alt||'')).toLowerCase().includes(q))).slice(0,MAX);
 }
 if(typeof module==='object'&&module.exports){module.exports={SHARDS,shard,toneMarks,deckMatches};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||!window.WordNestZhGames)return;
 const ZG=window.WordNestZhGames,cache=new Map();
 let query='',run=0;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function load(n){
  if(!cache.has(n)){
   const p=fetch('../data/cedict/'+n+'.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();});
   p.catch(()=>cache.delete(n));                                  // try again next time
   cache.set(n,p);
  }
  return cache.get(n);
 }
 async function entries(word){
  const s=await load(shard(word));
  return Object.hasOwn(s,word)?s[word]:null;
 }
 const hear=word=>'<button type="button" class="btn btn-outline" data-action="zd-say" data-w="'+esc(word)+'" aria-label="Listen to '+esc(word)+'">♫</button>';
 function card(word,list){
  return '<div class="panel zd-entry"><div class="zd-head"><b lang="zh">'+esc(word)+'</b>'+hear(word)+'</div>'
   +list.map(([py,def])=>'<p><strong>'+esc(toneMarks(py))+'</strong> '+esc(def)+'</p>').join('')+'</div>';
 }
 const mine=list=>list.length?'<h2>In your cards</h2>'+list.map(w=>'<div class="panel zd-entry"><div class="zd-head"><b lang="zh">'+esc(w.hz)+'</b>'+hear(w.hz)+'</div><p><strong>'+esc(w.py)+'</strong> '+esc(ZG.meaning(w))+'</p></div>').join(''):'';
 async function search(){
  const box=document.getElementById('zdOut'),turn=++run;
  if(!box)return;
  const q=query.trim(),cards=mine(q?deckMatches(q,ZG.words()):ZG.words().slice(0,50));
  const chars=[...q].filter(c=>HAN.test(c));
  if(!chars.length){box.innerHTML=cards||(q?'<p>Not in your cards. Type Chinese characters to search the whole dictionary.</p>':'');return;}
  box.innerHTML='<p>Looking up…</p>';
  let html;
  try{
   const word=chars.join(''),whole=await entries(word);
   html=whole?card(word,whole):'';
   if(chars.length>1){
    const parts=[];
    for(const c of new Set(chars.slice(0,8))){const e=await entries(c);if(e)parts.push(card(c,e));}
    if(parts.length)html+='<h2>Characters</h2>'+parts.join('');
   }
   if(!html)html='<p>No dictionary entry.</p>';
   html+='<p class="zd-src">Source: <a href="https://cc-cedict.org/" target="_blank" rel="noopener">CC-CEDICT</a> (CC BY-SA 4.0)</p>';
  }catch{html='<p>Could not load the dictionary. Check your connection and try again.</p>';}
  if(turn===run&&box.isConnected)box.innerHTML=html+cards;          // a newer search wins
 }
 function paint(){
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhdict'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='Words';
  document.getElementById('mainContent').innerHTML=heading('Words','')
   +'<input type="search" class="search-input zd-input" id="zdInput" lang="zh" placeholder="学习, xuexi or study" aria-label="Search the Chinese dictionary" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(query)+'">'
   +'<div id="zdOut" aria-live="polite"></div>';
  search();
 }
 let timer;
 document.addEventListener('input',e=>{if(e.target.id==='zdInput'){query=e.target.value;clearTimeout(timer);timer=setTimeout(search,300);}});
 const css=document.createElement('style');
 css.textContent='.zd-input{width:100%;max-width:560px;min-height:48px;font-size:18px;margin-bottom:16px}#zdOut h2{font-size:18px;margin:20px 0 8px}'
  +'.zd-entry{margin-bottom:10px;padding:16px 18px}.zd-entry p{margin:6px 0 0;font-size:15px;line-height:1.5}.zd-head{display:flex;align-items:center;justify-content:space-between;gap:12px}'
  +'.zd-head b{font-size:32px}.zd-src{font-size:12px;color:var(--muted)}.zd-src a{color:var(--link)}.zd-open{margin:10px 0}';
 document.head.appendChild(css);
 const navGames=document.querySelector('#sideNav [data-page=zhgames]');
 if(navGames){const b=document.createElement('button');b.className='nav-item';b.dataset.page='zhdict';b.innerHTML='<span class="nav-icon">📖</span> Words';navGames.after(b);}
 const mobGames=document.querySelector('.mobile-nav [data-page=zhgames]');
 if(mobGames){const b=document.createElement('button');b.dataset.page='zhdict';b.textContent='Words';mobGames.after(b);}
 const baseRender=render;
 render=function(){
  if(ui.page==='zhdict')return paint();
  const r=baseRender();
  if(ui.page==='studymerge'){
   const flip=document.querySelector('.u-flip.back'),d=uDeck(),c=flip&&d&&uCurrent(d),w=c&&ZG.words().find(x=>x.mid===c.mid);
   if(w&&!document.querySelector('.zd-open'))flip.insertAdjacentHTML('afterend','<button type="button" class="btn btn-outline zd-open" data-action="zd-open" data-w="'+esc(w.hz)+'">Dictionary</button>');
  }
  return r;
 };
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action;
  if(a==='zd-say'){ZG.say(el.dataset.w);return;}
  if(a==='zd-open'){query=el.dataset.w;page('zhdict');return;}
  return baseHandle(el);
 };
})();
