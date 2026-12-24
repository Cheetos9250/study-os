/* Language OS Chinese stories (Learn → Read): short HSK 1–3 stories written for this app (stories.json).
   A line is "word word:pīnyīn ， …"; pinyin comes from the deck unless written after the colon.
   Tap a word for its meaning, Save word (puts it in the card review queue, WordNestZhGames.save), its grammar page and the dictionary.
   The player at the bottom reads the whole story line by line (owner, 24 Dec 2026). Nothing else is saved. */
'use strict';
(function(){
 const HAN=/\p{Script=Han}/u;
 /* "我 叫 小明:xiǎo míng 。" → [{hz, py}] ; py is '' for punctuation */
 function tokens(line,lookup){
  /* split at spaces that start a new Chinese word or punctuation, so pinyin after ":" may contain spaces */
  return line.split(/ (?=[^\u0000-ɏ])/).map(t=>{
   const i=t.indexOf(':'),hz=i<0?t:t.slice(0,i);
   return {hz,py:i<0?(HAN.test(hz)?lookup.get(hz)||'':''):t.slice(i+1)};
  });
 }
 if(typeof module==='object'&&module.exports){module.exports={tokens};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||!window.WordNestZhGames)return;
 const ZG=window.WordNestZhGames;
 const R={stories:null,open:null,word:null,en:false,error:false,at:0,on:false,run:0,rate:.8,wait:false};          // run: number of the current reading, so a late event of a stopped one is ignored
 const RATES=[.6,.8,1];
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function load(){
  R.error=false;
  fetch('./stories.json?v=2').then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
   .then(j=>{R.stories=j;},()=>{R.error=true;})
   .then(()=>{if(ui.page==='zhread')paint();});
 }
 const tied=t=>!!t&&/^[，。？！：；、”’）…]/.test(t.hz);                       // punctuation that must stay on the line of the word before it
 const sentence=line=>line.split(/ (?=[^\u0000-ɏ])/).map(t=>t.split(':')[0]).join('');
 const ICON={play:'<path d="M8 5l11 7-11 7z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14"/>',prev:'<path d="M18 6l-8 6 8 6zM6 6v12"/>',next:'<path d="M6 6l8 6-8 6zM18 6v12"/>'};
 const icon=k=>'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[k]+'</svg>';
 /* the menu under the line of the tapped word */
 function menuHTML(w,known){
  const has=known&&ZG.inReview(w.hz),G=window.WordNestGrammar,topic=G&&G.forWord(w.hz);
  return '<div class="zr-menu" role="group" aria-label="Word"><p role="status"><b lang="zh">'+esc(w.hz)+'</b> <strong>'+esc(w.py)+'</strong>'+(known?' · '+esc(ZG.meaning(known)):'')+'</p><div>'
   +(known?'<button type="button" class="btn btn-outline" data-action="zr-save"'+(has?' disabled':'')+'>'+(has?'✓ In your cards':'Save word')+'</button>':'')
   +(topic?'<button type="button" class="btn btn-outline" data-action="zr-grammar" data-id="'+topic.id+'">Grammar</button>':'')
   +'<button type="button" class="btn btn-outline" data-action="zd-open" data-w="'+esc(w.hz)+'">Dictionary</button></div></div>';
 }
 function storyHTML(s){
  const words=new Map(ZG.words().map(w=>[w.hz,w])),lookup=new Map([...words].map(([k,w])=>[k,w.py]));
  const pinyin=!data.settings.hidePinyin,w=R.word;
  const lines=s.lines.map((l,n)=>'<div class="zr-line" data-n="'+n+'"><p lang="zh">'
   +tokens(l[0],lookup).map((t,k,all)=>!HAN.test(t.hz)?'<span>'+esc(t.hz)+'</span>'+(tied(all[k])&&k?'</span>':'')
     :(tied(all[k+1])?'<span class="zr-nb">':'')+'<button type="button" class="zr-w'+(w&&w.n===n&&w.k===k?' on':'')+'" data-action="zr-word" data-n="'+n+'" data-k="'+k+'" data-w="'+esc(t.hz)+'" data-py="'+esc(t.py)+'"><ruby>'+esc(t.hz)+(pinyin?'<rt>'+esc(t.py)+'</rt>':'')+'</ruby></button>').join('')
   +'</p>'+(R.en?'<p class="zr-en">'+esc(l[1])+'</p>':'')+(w&&w.n===n?menuHTML(w,words.get(w.hz)):'')+'</div>').join('');
  const tool=(a,label,body,more='')=>'<button type="button" data-action="'+a+'" aria-label="'+label+'"'+more+'>'+body+'</button>';
  return heading(esc(s.title.replace(/ /g,'')),esc(s.en),'<button class="btn btn-outline" data-action="zr-list">← Stories</button>')
   +'<div class="panel zr">'+lines+'<button type="button" class="btn btn-outline" data-action="zr-en" aria-pressed="'+R.en+'">'+(R.en?'Hide English':'Show English')+'</button></div>'
   +'<div class="zr-player" role="group" aria-label="Read the story aloud"><div class="zr-bar" aria-hidden="true"><i></i></div><small id="zrAt"></small><div class="zr-tools">'
   +tool('zr-rate','Reading speed '+R.rate,R.rate+'×')+tool('zr-prev','Previous line',icon('prev'))+tool('zr-play','Play','',' class="zr-go"')+tool('zr-next','Next line',icon('next'))
   +tool('wn-pinyin','Show pinyin','拼音',' lang="zh" aria-pressed="'+pinyin+'"')+'</div></div>';
 }
 /* the line being read, the play button and the bar follow R without a repaint */
 function mark(follow){
  const go=document.querySelector('.zr-go');if(!go)return;
  const n=R.stories[R.open].lines.length;
  go.innerHTML=icon(R.on?'pause':'play');go.setAttribute('aria-label',R.on?'Pause':'Play');
  document.getElementById('zrAt').textContent='Line '+(R.at+1)+' of '+n;
  document.querySelector('.zr-bar i').style.width=(R.at+1)/n*100+'%';
  document.querySelectorAll('.zr-line').forEach((x,i)=>{const on=R.on&&i===R.at;x.classList.toggle('on',on);if(on&&follow)x.scrollIntoView({block:'nearest'});});
 }
 function stop(){R.run++;R.on=false;ZG.hush();mark();}
 /* one line, then the next; a browser cannot pause speech reliably, so Pause stops and Play starts the same line again */
 function play(n){
  const lines=R.stories[R.open].lines;
  if(!('speechSynthesis' in window)){toast('This browser cannot read aloud');return;}
  const run=++R.run;R.at=n;R.on=true;mark(true);
  ZG.say(sentence(lines[n][0]),R.rate,ok=>{
   if(run!==R.run)return;
   if(ok&&n+1<lines.length&&ui.page==='zhread')return play(n+1);
   R.on=false;if(ok)R.at=0;else toast('The voice stopped. Press Play to try again.');mark();
  });
 }
 function html(){
  const back='<button class="btn btn-outline" data-page="zhgames">← Learn</button>';
  if(R.error)return heading('Read','',back)+'<div class="panel"><p>Could not load the stories. Check your connection.</p><button class="btn btn-primary" data-action="zr-start">Try again</button></div>';
  if(!R.stories)return heading('Read','',back)+'<div class="panel"><p>Loading…</p></div>';
  if(R.open!==null)return storyHTML(R.stories[R.open]);
  return heading('Read','Short stories. Tap any word to see what it means.',back)
   +'<div class="zg-modes">'+R.stories.map((s,i)=>'<button class="zg-mode" data-action="zr-open" data-i="'+i+'"><small>HSK '+s.level+'</small><b lang="zh">'+esc(s.title.replace(/ /g,''))+'</b><small>'+esc(s.en)+'</small></button>').join('')+'</div>';
 }
 function paint(){
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='Read';
  document.getElementById('mainContent').innerHTML=html();
  mark();
 }
 const css=document.createElement('style');
 css.textContent='.zr{max-width:760px}.zr-line{padding:8px 10px;border-radius:14px;scroll-margin:90px 0 240px}.zr-line.on{background:var(--a10-soft)}.zr-line p{margin:0;line-height:2.4;font-size:24px}'
  +'body.wn-zh .zr p button.zr-w.zr-w{font-size:28px!important}.zr .zr-w{background:none!important;border:0!important;padding:0 2px!important;min-height:0!important;font:500 26px/2 "Noto Sans SC","PingFang SC",system-ui,sans-serif!important;color:var(--text)!important;border-radius:8px!important;cursor:pointer}.zr .zr-w.on{background:color-mix(in srgb,var(--a10) 24%,transparent)!important}'
  +'.zr-nb{white-space:nowrap}.zr-w rt{font-size:13px;color:var(--muted)}.zr-line .zr-en{font-size:15px;line-height:1.6;color:var(--muted)}.zr>.btn{margin-top:8px}'
  +'.zr-menu{max-width:440px;margin:6px 0 10px;padding:12px 14px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}.zr-line .zr-menu p{font-size:16px;line-height:1.5;margin:0 0 10px}.zr-menu p b{font-size:22px;color:var(--text)}.zr-menu>div{display:flex;flex-wrap:wrap;gap:8px}'
  +'.zr-player{position:sticky;bottom:12px;z-index:5;max-width:760px;margin-top:14px;padding:12px 18px;border:1px solid var(--line);border-radius:20px;background:var(--panel);box-shadow:0 20px 0 var(--bg)}@media(max-width:760px){.zr-player{bottom:calc(84px + env(safe-area-inset-bottom));padding:10px 12px}}@media(min-width:761px) and (max-width:1120px){.zr-player{margin-right:44px}}'          // room for the theme button in the corner
  +'.zr-bar{height:6px;border-radius:6px;background:var(--panel-2);overflow:hidden}.zr-bar i{display:block;height:100%;border-radius:6px;background:var(--a10)}.zr-player small{display:block;margin-top:6px;color:var(--muted);font-size:13px}'
  +'.zr-tools{display:flex;align-items:center;justify-content:space-between}.zr-player .zr-tools button{display:grid;place-items:center;min-width:52px;height:48px;padding:0 8px;border:0;border-radius:14px;background:none;color:var(--text);font-size:16px;font-weight:700;cursor:pointer}.zr-player .zr-tools button[aria-pressed=true]{background:var(--a10-soft)}'
  +'.zr-player .zr-tools .zr-go{width:58px;height:58px;padding:0;border-radius:50%;background:var(--a10);color:var(--a10-ink)}';
 document.head.appendChild(css);
 (window.WordNestZhTiles=window.WordNestZhTiles||[]).push('<button class="zg-mode" data-action="zr-start"><span class="zg-ic" aria-hidden="true">📖</span><b>Read</b><small>Short stories with tap-to-look-up</small></button>');
 /* the dictionary and a grammar page opened from a story lead back to it */
 window.WordNestRead={tokens,waiting:()=>R.wait};
 const top=()=>window.scrollTo({top:0,behavior:'instant'});
 const baseRender=render;
 render=function(){
  if(ui.page==='zhread')return paint();
  if(R.on)stop();
  const r=baseRender(),head=R.wait&&ui.page==='zhdict'&&document.querySelector('.page-heading');
  if(head)head.insertAdjacentHTML('beforeend','<button type="button" class="btn btn-outline" data-action="zr-back">← Story</button>');
  else if(ui.page!=='zhgrammar'&&!(ui.page==='zhgames'&&ZG.state.set))R.wait=false;          // the quiz of a grammar page comes back to it, so the way to the story stays
  return r;
 };
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action,n=R.open===null||!R.stories?0:R.stories[R.open].lines.length;
  if(a==='zr-start'){R.open=null;R.word=null;ui.page='zhread';if(!R.stories)load();paint();top();return;}
  if(a==='zr-open'){R.open=+el.dataset.i;R.word=null;R.en=false;R.at=0;if(window.WordNestGrammar)WordNestGrammar.load();paint();top();return;}
  if(a==='zr-list'){stop();R.open=null;paint();return;}
  if(a==='zr-en'){R.en=!R.en;paint();return;}
  if(a==='zr-play'){if(R.on)stop();else play(R.at);return;}
  if(a==='zr-prev'||a==='zr-next'){const to=Math.max(0,Math.min(n-1,R.at+(a==='zr-next'?1:-1)));play(to);return;}
  if(a==='zr-rate'){R.rate=RATES[(RATES.indexOf(R.rate)+1)%RATES.length];el.textContent=R.rate+'×';el.setAttribute('aria-label','Reading speed '+R.rate);if(R.on)play(R.at);return;}
  if(a==='zr-word'){stop();R.word={hz:el.dataset.w,py:el.dataset.py,n:+el.dataset.n,k:+el.dataset.k};R.at=R.word.n;ZG.say(R.word.hz);paint();return;}
  if(a==='zr-save'){const w=ZG.words().find(x=>x.hz===R.word.hz);if(w&&ZG.save(w))toast('Saved. It is in your review now.');paint();return;}
  if(a==='zr-back'){R.wait=false;ui.page='zhread';paint();const x=document.querySelector('.zr-w.on');if(x)x.scrollIntoView({block:'center',behavior:'instant'});return;}
  if(ui.page==='zhread'&&(a==='zd-open'||a==='zr-grammar')){stop();R.wait=true;if(a==='zr-grammar')return WordNestGrammar.open(el.dataset.id);}
  return baseHandle(el);
 };
})();
