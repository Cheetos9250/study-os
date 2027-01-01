/* Language OS Chinese dictionary (?lang=zh → Dictionary): type Chinese characters to get pinyin, meanings and
   audio from CC-CEDICT, kept in data/cedict/ (built by scripts/build-cedict.cjs). Pinyin or English finds words
   in the flashcards and in the HSK 4-6 word bank. The answer side of a Chinese flashcard links here. Nothing is sent out.
   Word bank (24 Dec 2026): the buttons HSK 1-6 list every word of a level, with a practice round. bank-zh.json has rows
   [level, characters, pinyin, Thai, English], or [level, characters] when the word already has a flashcard. Bank words have no
   flashcard and save no schedule: about 3,100 more would pass the 340 KB sync limit of the Chinese progress.
   Tapping a word shows its example sentence from zh-examples.json {word: [sentence, pinyin, English]}, loaded on the first tap. */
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
 /* bank rows → words like the deck's; a word with a flashcard is that card, so the two can never disagree */
 function bankWords(rows,words){
  const card=new Map(words.map(w=>[w.hz,w]));
  return rows.map(([level,hz,py,th,en])=>({level,w:card.get(hz)||(py?{hz,py,en:th,alt:en,mid:'bank-'+hz,cat:'bank',bank:true}:null)})).filter(x=>x.w);
 }
 if(typeof module==='object'&&module.exports){module.exports={SHARDS,shard,toneMarks,deckMatches,bankWords};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||!window.WordNestZhGames)return;
 const ZG=window.WordNestZhGames,cache=new Map();
 let query='',run=0,level=0,shown=0,rows=null,loading=null;
 const PAGE=50;
 /* the bank comes on the first search or the first HSK 4-6 button, never at the start */
 const loadBank=()=>rows?Promise.resolve():loading=loading||fetch('./bank-zh.json?v=1').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(j=>{rows=j;}).finally(()=>{loading=null;});
 const bank=()=>rows?bankWords(rows,ZG.words()):[];
 const levelWords=()=>{if(level>3)return bank().filter(x=>x.level===level).map(x=>x.w);const of=(uDeck('zh')||{}).level||{};return ZG.words().filter(w=>of[w.hz]===level);};
 let examples=null;
 const loadExamples=()=>examples=examples||fetch('./zh-examples.json?v=2').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).catch(e=>{examples=null;throw e;});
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
 const hear=word=>'<button type="button" class="btn btn-outline" data-action="zd-say" data-w="'+esc(word)+'" aria-label="ฟัง '+esc(word)+'">♫</button>';
 function card(word,list){
  return '<div class="panel zd-entry"><div class="zd-head"><b lang="zh">'+esc(word)+'</b>'+hear(word)+'</div>'
   +list.map(([py,def])=>'<p><strong>'+esc(toneMarks(py))+'</strong> '+esc(def)+'</p>').join('')+'</div>';
 }
 const mine=list=>list.length?'<h2>ในบัตรคำ</h2>'+list.map(row).join(''):'';
 const row=w=>'<div class="word-row"><div class="word-meta"><h3 lang="zh"><button type="button" class="wn-dict" data-action="zd-ex" data-w="'+esc(w.hz)+'" aria-expanded="false" title="ประโยคตัวอย่าง">'+esc(w.hz)+'</button> <small>'+esc(w.py)+'</small></h3><p><span lang="th">'+esc(w.en)+'</span>'+(w.alt?' · '+esc(w.alt):'')+'</p></div><div class="word-trail">'+hear(w.hz)+'</div></div>';
 /* where the HSK 4-6 words come from: under their lists and under search results */
 const SOURCE='Sources: <a href="https://github.com/drkameleon/complete-hsk-vocabulary" target="_blank" rel="noopener">complete-hsk-vocabulary</a> (MIT), <a href="https://cc-cedict.org/" target="_blank" rel="noopener">CC-CEDICT</a> (CC BY-SA 4.0); Thai by AI';
 async function levelList(){
  const box=document.getElementById('zdOut'),turn=++run;
  if(!box)return;
  if(level>3&&!rows){
   box.innerHTML='<p>กำลังโหลด…</p>';
   try{await loadBank();}catch{if(turn===run&&box.isConnected)box.innerHTML='<p>โหลดคำไม่ได้ เช็กอินเทอร์เน็ตแล้วแตะระดับอีกครั้ง</p>';return;}
   if(turn!==run||!box.isConnected)return;
  }
  const list=levelWords();
  if(!list.length){box.innerHTML='<p>กำลังโหลด…</p>';return;}          // the deck is still on its way: render() runs again when it is in
  box.innerHTML='<div class="zd-bar"><p>'+list.length.toLocaleString('en')+' คำ</p><button type="button" class="btn btn-primary" data-action="zd-practise">ฝึก 10 คำ</button></div>'
   +list.slice(0,shown).map(row).join('')+(list.length>shown?'<button type="button" class="btn btn-outline zd-more" data-action="zd-more">ดูเพิ่ม</button>':'')
   +'<p class="zd-src">แตะคำเพื่อดูประโยคตัวอย่าง'
   +(level>3?' คำที่ไม่มีในบัตรคำจะนับแค่เป้ารายวัน '+SOURCE+'':'')+'</p>';
 }
 async function search(){
  if(level)return levelList();
  const box=document.getElementById('zdOut'),turn=++run;
  if(!box)return;
  const q=query.trim();
  if(q&&!rows){try{await loadBank();}catch{}if(turn!==run||!box.isConnected)return;}          // offline: the cards still answer
  const more=q?deckMatches(q,bank().map(x=>x.w).filter(w=>w.bank)):[],own=mine(q?deckMatches(q,ZG.words()):ZG.words().slice(0,50)),cards=own+(more.length?'<h2>คำ HSK 4–6</h2>'+more.map(row).join('')+'<p class="zd-src">'+SOURCE+'</p>':'');
  const chars=[...q].filter(c=>HAN.test(c));
  if(!chars.length){box.innerHTML=cards||(q?'<p>ไม่พบคำนี้ พิมพ์เป็นตัวจีนเพื่อค้นทั้งพจนานุกรม</p>':'');return;}
  box.innerHTML='<p>กำลังค้นหา…</p>';
  let html;
  try{
   const word=chars.join(''),whole=await entries(word);
   html=whole?card(word,whole):'';
   if(chars.length>1){
    const parts=[];
    for(const c of new Set(chars.slice(0,8))){const e=await entries(c);if(e)parts.push(card(c,e));}
    if(parts.length)html+='<h2>ตัวอักษร</h2>'+parts.join('');
   }
   if(!html)html='<p>ไม่มีในพจนานุกรม</p>';
   html+='<p class="zd-src">Source: <a href="https://cc-cedict.org/" target="_blank" rel="noopener">CC-CEDICT</a> (CC BY-SA 4.0)</p>';
  }catch{html='<p>โหลดพจนานุกรมไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่</p>';}
  if(turn===run&&box.isConnected)box.innerHTML=html+cards;          // a newer search wins
 }
 const openEx='#zdOut [data-action="zd-ex"][aria-expanded="true"]';
 function paint(){
  const open=[...document.querySelectorAll(openEx)].map(b=>b.dataset.w);          // the page is drawn again when the cards come in: keep the open examples open
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhdict'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='Words';
  document.getElementById('mainContent').innerHTML=heading('คลัง','คำศัพท์ เรื่องอ่าน และไวยากรณ์')
   +'<div class="zt-tiles zt-shelf">'+[['zr-start','读','เรื่องอ่าน','ใช้คำในระดับของคุณ','r'],['zgr-start','法','ไวยากรณ์','หน้าละหนึ่งเรื่อง','g'],['','卡','บัตรคำ','พลิกดูแล้วให้คะแนนตัวเอง','o']].map(([a,hz,t,sub,tone])=>'<button type="button" class="zt-tile" '+(a?'data-action="'+a+'"':'data-page="studymerge"')+'><span class="zt-seal '+tone+'" lang="zh" aria-hidden="true">'+hz+'</span><span><b>'+t+'</b><small>'+sub+'</small></span></button>').join('')+'</div><h2 class="zt-h">คำศัพท์</h2>'
   +'<input type="search" class="search-input zd-input" id="zdInput" lang="zh" placeholder="ค้นหา 学习, xuexi หรือ study" aria-label="ค้นหาในพจนานุกรมจีน" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(query)+'">'
   +'<div class="u-cats levels" role="group" aria-label="Level">'+[1,2,3,4,5,6].map(n=>'<button type="button" class="'+(level===n?'on':'')+'" data-action="zd-level" data-v="'+n+'" aria-pressed="'+(level===n)+'">HSK '+n+'</button>').join('')+'</div>'
   +'<div id="zdOut" aria-live="polite"></div>';
  const done=search();
  if(open.length)done.then(()=>document.querySelectorAll('#zdOut [data-action="zd-ex"][aria-expanded="false"]').forEach(b=>{if(open.includes(b.dataset.w))handleAction(b);}));
 }
 const marks=()=>document.querySelectorAll('[data-action="zd-level"]').forEach(b=>{const on=+b.dataset.v===level;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
 let timer;
 document.addEventListener('input',e=>{if(e.target.id==='zdInput'){query=e.target.value;if(level){level=0;marks();}clearTimeout(timer);timer=setTimeout(search,300);}});
 const css=document.createElement('style');
 css.textContent='.zd-input{width:100%;max-width:560px;min-height:48px;font-size:18px;margin-bottom:16px}#zdOut h2{font-size:18px;margin:20px 0 8px}'
  +'.zd-entry{margin-bottom:10px;padding:16px 18px}.zd-entry p{margin:6px 0 0;font-size:15px;line-height:1.5}.zd-head{display:flex;align-items:center;justify-content:space-between;gap:12px}'
  +'.zd-head b{font-size:32px}.zd-src{font-size:12px;color:var(--muted)}.zd-src a{color:var(--link)}.zd-open{margin:10px 0}'
  +'.zd-bar{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px}.zd-bar p{margin:0}#zdOut .word-row{margin-bottom:8px}#zdOut .word-row h3{font-size:22px;margin:0}#zdOut .word-row small{font-size:15px;color:var(--muted)}#zdOut .word-meta{min-width:0;overflow-wrap:anywhere}#zdOut .word-meta p{white-space:normal}.word-row:has(.zd-ex){flex-wrap:wrap}.zd-ex{flex:0 0 100%;padding-top:10px;border-top:1px solid var(--line);display:flex;align-items:center;gap:12px;justify-content:space-between}#zdOut .zd-ex p{margin:0;line-height:1.6;min-width:0;color:var(--muted)}#zdOut .zd-ex b{font-size:18px;font-weight:500;color:var(--text)}.zd-more{grid-column:1/-1;width:100%;margin-top:6px}#zdOut .zd-src{grid-column:1/-1}';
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
   if(w&&!document.querySelector('.zd-open'))document.querySelector('.u-rate').insertAdjacentHTML('afterend','<button type="button" class="btn btn-outline zd-open" data-action="zd-open" data-w="'+esc(w.hz)+'">Dictionary</button>');
  }
  return r;
 };
 const baseHandle=handleAction,BACK='กลับไปคลัง';
 handleAction=function(el){
  const a=el.dataset.action;
  if(a==='zd-say'){ZG.say(el.dataset.w);return;}
  if(a==='zd-ex'){
   const row=el.closest('.word-row'),old=row.querySelector('.zd-ex');el.setAttribute('aria-expanded',!old);if(old){old.remove();return;}
   const box=document.createElement('div');box.className='zd-ex';box.innerHTML='<p>กำลังโหลด…</p>';row.appendChild(box);
   loadExamples().then(j=>{const x=Object.hasOwn(j,el.dataset.w)&&j[el.dataset.w];box.innerHTML=x?'<p><b lang="zh">'+esc(x[0])+'</b><br>'+esc(WordNestPinyin.erhua(x[1]))+'<br>'+esc(x[2])+'<br><small class="zd-src">Example: <a href="https://github.com/no7z/hsk-sentences-audio" target="_blank" rel="noopener">hsk-sentences-audio</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>)</small></p>'+hear(x[0]):'<p>No example sentence yet.</p>';},()=>{box.innerHTML='<p>Could not load the example. Check your connection and tap the word again.</p>';});
   return;
  }
  if(a==='zd-open'){query=el.dataset.w;level=0;page('zhdict');return;}
  if(a==='zd-level'){const n=+el.dataset.v;clearTimeout(timer);level=level===n?0:n;shown=PAGE;query='';document.getElementById('zdInput').value='';marks();search();return;}
  if(a==='zd-more'){const y=scrollY;shown+=PAGE;levelList().then(()=>window.scrollTo({top:y,behavior:'instant'}));return;}
  if(a==='zd-practise'){
   const all=levelWords(),pick=all.map(w=>[Math.random(),w]).sort((x,y)=>x[0]-y[0]).slice(0,10).map(x=>x[1]);
   ZG.ready().then(()=>{ZG.state.miss=false;ZG.start('mix',pick,all);ZG.state.back=false;ZG.state.set=BACK;ui.page='zhgames';render();window.scrollTo({top:0,behavior:'instant'});});return;
  }
  if(a==='zg-menu'&&ZG.state.set===BACK){ZG.hush();ZG.state.set=null;ZG.state.mode='';page('zhdict');return;}
  return baseHandle(el);
 };
})();
