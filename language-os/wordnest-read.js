/* Language OS Chinese stories (Learn → Read): short HSK 1–3 stories written for this app (stories.json) and 61 longer ones for
   HSK 1–6 (graded/, CC BY 4.0, scripts/build-graded.cjs; each loads when it is opened).
   A line is "word word:pīnyīn ， …"; pinyin comes from the deck unless written after the colon. In graded/ it is a list: [characters, pinyin, note] or punctuation.
   Tap a word for its meaning, Save word (puts it in the card review queue, WordNestZhGames.save), its grammar page and the dictionary.
   The player at the bottom reads the whole story line by line (owner, 24 Dec 2026). Nothing else is saved. */
'use strict';
(function(){
 const HAN=/\p{Script=Han}/u;
 /* "我 叫 小明:xiǎo míng 。" → [{hz, py}] ; py is '' for punctuation */
 function tokens(line,lookup){
  if(Array.isArray(line))return line.map(t=>typeof t==='string'?{hz:t,py:''}:{hz:t[0],py:t[1],gl:t[2]});
  /* split at spaces that start a new Chinese word or punctuation, so pinyin after ":" may contain spaces */
  return line.split(/ (?=[^\u0000-ɏ])/).map(t=>{
   const i=t.indexOf(':'),hz=i<0?t:t.slice(0,i);
   return {hz,py:i<0?(HAN.test(hz)?lookup.get(hz)||'':''):t.slice(i+1)};
  });
 }
 /* the card's reading is the one in the story: 上 shang and shàng yes, 空 kōng and kòng no */
 const letters=p=>p.normalize('NFD').toLowerCase().replace(/[^a-z\u0308]/g,''),tones=p=>p.normalize('NFD').replace(/[^\u0300\u0301\u0304\u030c]/g,'');
 const sameReading=(a,b)=>letters(a)===letters(b)&&(tones(a)===tones(b)||tones(a).length!==tones(b).length);
 /* punctuation stays on the line of its word: closing marks with the word before, opening marks with the word after */
 function units(toks){
  const out=[];let open=false;
  toks.forEach((t,k)=>{const x={...t,k},last=out[out.length-1];
   if(/^[“‘（《]/.test(t.hz)){if(open)last.push(x);else out.push([x]);open=true;}
   else if(last&&(open||/^[，。？！：；、”’）》…]/.test(t.hz))){last.push(x);open=false;}
   else out.push([x]);});
  return out;
 }
 if(typeof module==='object'&&module.exports){module.exports={tokens,units,sameReading};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||!window.WordNestZhGames)return;
 const ZG=window.WordNestZhGames;
 const R={stories:null,open:null,word:null,en:false,error:false,at:0,on:false,run:0,rate:.8,wait:false,level:0,shown:new Set()};          // run: number of the current reading, so a late event of a stopped one is ignored
 const NOTES={小明:'Xiaoming (a name)',您好:'hello (polite)'};          // the two words of stories.json that neither the cards nor the dictionary have
 const RATES=[.6,.8,1];
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function load(){
  R.error=false;
  Promise.all([get('./stories.json?v=4'),get('./graded/index.json?v=1'),get('./stories-th.json?v=1').catch(()=>[])])
   .then(([own,more,th])=>{R.stories=own.map((s,i)=>({...s,th:th[i],chars:s.lines.map(l=>sentence(l[0])).join('').replace(/\P{Script=Han}/gu,'').length}))
    .concat(more.map(([id,level,title,en,sub,chars])=>({id,level,title,en,sub,chars})));},()=>{R.error=true;})
   .then(()=>{if(ui.page==='zhread')paint();});
 }
 const get=url=>fetch(url).then(r=>{if(!r.ok)throw Error(r.status);return r.json();});
 function loadStory(){
  const s=R.stories[R.open];if(s.lines)return;
  s.error=false;
  get('./graded/'+s.id+'.json?v=1').then(j=>{s.lines=j.lines;},()=>{s.error=true;})
   .then(()=>{if(ui.page==='zhread'&&R.stories[R.open]===s)paint();});
 }
 const sentence=line=>tokens(line,new Map()).map(t=>t.hz).join('');
 const ICON={play:'<path d="M8 5l11 7-11 7z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14"/>',prev:'<path d="M18 6l-8 6 8 6zM6 6v12"/>',next:'<path d="M6 6l8 6-8 6zM18 6v12"/>'};
 const icon=k=>'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[k]+'</svg>';
 /* the menu under the line of the tapped word */
 function menuHTML(w,card){
  const known=card&&sameReading(card.py,w.py)?card:null,has=known&&ZG.inReview(w.hz),G=window.WordNestGrammar,topic=G&&G.forWord(w.hz);
  return '<div class="zr-menu" role="group" aria-label="Word"><p role="status"><b lang="zh">'+esc(w.hz)+'</b> <strong>'+esc(w.py)+'</strong>'+' · '+(known?'<span lang="th">'+esc(known.en)+'</span>':w.gl?esc(w.gl):'<span data-gl="'+esc(w.hz)+'" data-py="'+esc(w.py)+'">…</span>')+'</p><div>'
   +(known?'<button type="button" class="btn btn-outline" data-action="zr-save"'+(has?' disabled':'')+'>'+(has?'✓ อยู่ในบัตรคำแล้ว':'เก็บคำนี้')+'</button>':'')
   +(topic?'<button type="button" class="btn btn-outline" data-action="zr-grammar" data-id="'+topic.id+'">ไวยากรณ์</button>':'')
   +'<button type="button" class="btn btn-outline" data-action="zd-open" data-w="'+esc(w.hz)+'">พจนานุกรม</button></div></div>';
 }
 function linesHTML(s,from,to){
  const words=new Map(ZG.words().map(w=>[w.hz,w])),lookup=new Map([...words].map(([k,w])=>[k,w.py]));
  const pinyin=!data.settings.hidePinyin,w=R.word;
  const one=(t,n)=>!HAN.test(t.hz)?'<span>'+esc(t.hz)+'</span>'
   :'<button type="button" class="zr-w'+(w&&w.n===n&&w.k===t.k?' on':'')+'" data-action="zr-word" data-n="'+n+'" data-k="'+t.k+'" data-w="'+esc(t.hz)+'" data-py="'+esc(t.py)+'"><ruby>'+esc(t.hz)+(pinyin?'<rt>'+esc(t.py)+'</rt>':'')+'</ruby></button>';
  return s.lines.slice(from,to).map((l,i)=>{const n=from+i;
   return '<div class="zr-line'+(l[2]===1?' zr-part':'')+'" data-n="'+n+'"><p lang="zh">'
    +units(tokens(l[0],lookup)).map(u=>u.length>1?'<span class="zr-nb">'+u.map(t=>one(t,n)).join('')+'</span>':one(u[0],n)).join('')
    +(R.en?'':'<button type="button" class="zr-tr" data-action="zr-tr" data-n="'+n+'" aria-expanded="'+R.shown.has(n)+'">แปล</button>')+'</p>'+(R.en||R.shown.has(n)?'<p class="zr-en">'+esc(s.th?s.th[n+1]:l[1])+'</p>':'')+(w&&w.n===n?menuHTML(w,words.get(w.hz)):'')+'</div>';}).join('');
 }
 /* a long story has 4,000 words: a tap repaints only the lines that change */
 function repaintLines(...ns){
  const s=R.stories[R.open];
  for(const n of new Set(ns)){const x=document.querySelector('.zr-line[data-n="'+n+'"]');if(x)x.outerHTML=linesHTML(s,n,n+1);}
  ZG.fillGloss();
 }
 const CREDIT='<p class="zr-src">Story: <a href="https://github.com/KarlClinckspoor/bilingual-zh-en-book" target="_blank" rel="noopener">bilingual-zh-en-book</a>, written and translated by an AI (Claude, Anthropic), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';
 function storyHTML(s){
  const top=heading(esc(s.title.replace(/ /g,'')),esc(s.th?s.th[0]:s.en),'<button class="btn btn-outline" data-action="zr-list">← เรื่องอ่าน</button>');
  if(!s.lines)return top+'<div class="panel">'+(s.error?'<p>โหลดเรื่องไม่ได้ ลองเช็กอินเทอร์เน็ต</p><button class="btn btn-primary" data-action="zr-again">ลองใหม่</button>':'<p>กำลังโหลด…</p>')+'</div>';
  const pinyin=!data.settings.hidePinyin,lines=linesHTML(s,0,s.lines.length);
  const tool=(a,label,body,more='')=>'<button type="button" data-action="'+a+'" aria-label="'+label+'"'+more+'>'+body+'</button>';
  return top+'<div class="panel zr">'+lines+(s.id?CREDIT:'')+'</div>'
   +'<div class="zr-player" role="group" aria-label="ฟังทั้งเรื่อง"><div class="zr-bar" aria-hidden="true"><i></i></div><small id="zrAt"></small><div class="zr-tools">'
   +tool('zr-rate','ความเร็ว '+R.rate,R.rate+'×')+tool('zr-prev','บรรทัดก่อน',icon('prev'))+tool('zr-play','เล่น','',' class="zr-go"')+tool('zr-next','บรรทัดถัดไป',icon('next'))
   +tool('wn-pinyin','แสดงพินอิน','拼音',' lang="zh" aria-pressed="'+pinyin+'"')+tool('zr-en','แสดงคำแปลทุกบรรทัด','แปล',' aria-pressed="'+R.en+'"')+'</div></div>';
 }
 /* the line being read, the play button and the bar follow R without a repaint */
 function mark(follow){
  const go=document.querySelector('.zr-go');if(!go)return;
  const n=R.stories[R.open].lines.length;
  go.innerHTML=icon(R.on?'pause':'play');go.setAttribute('aria-label',R.on?'หยุด':'เล่น');
  document.getElementById('zrAt').textContent='บรรทัด '+(R.at+1)+' จาก '+n;
  document.querySelector('.zr-bar i').style.width=(R.at+1)/n*100+'%';
  document.querySelectorAll('.zr-line').forEach((x,i)=>{const on=R.on&&i===R.at;x.classList.toggle('on',on);if(on&&follow)x.scrollIntoView({block:'nearest'});});
 }
 function stop(){R.run++;R.on=false;ZG.hush();mark();}
 /* one line, then the next; a browser cannot pause speech reliably, so Pause stops and Play starts the same line again */
 function play(n){
  const lines=R.stories[R.open].lines;
  if(!('speechSynthesis' in window)){toast('เบราว์เซอร์นี้อ่านออกเสียงไม่ได้');return;}
  const run=++R.run;R.at=n;R.on=true;mark(true);
  ZG.say(sentence(lines[n][0]),R.rate,ok=>{
   if(run!==R.run)return;
   if(ok&&n+1<lines.length&&ui.page==='zhread')return play(n+1);
   R.on=false;if(ok)R.at=0;else toast('เสียงหยุดไป กดเล่นอีกครั้ง');mark();
  });
 }
 /* the stories open at the level of the next lesson on the map; the short ones go up to HSK 3 */
 const myLevel=()=>{const P=window.WordNestPath,now=P&&P.chapters().find(b=>b.nodes.some(x=>x.state==='now'));return now?Math.min(3,+P.levelOf(now.cat)||3):1;};
 function html(){
  const back='<button class="btn btn-outline" data-page="zhdict">← คลัง</button>';
  if(R.error)return heading('เรื่องอ่าน','',back)+'<div class="panel"><p>โหลดเรื่องอ่านไม่ได้ ลองเช็กอินเทอร์เน็ต</p><button class="btn btn-primary" data-action="zr-start">ลองใหม่</button></div>';
  if(!R.stories)return heading('เรื่องอ่าน','',back)+'<div class="panel"><p>กำลังโหลด…</p></div>';
  if(R.open!==null)return storyHTML(R.stories[R.open]);
  const level=R.level||(R.level=myLevel()),tiles=list=>'<div class="zg-modes">'+list.map(([s,i])=>'<button class="zg-mode" data-action="zr-open" data-i="'+i+'"><b lang="zh">'+esc(s.title.replace(/ /g,''))+'</b><small>'+esc(s.th?s.th[0]:s.en)+'</small><small>'+s.chars.toLocaleString('en')+' ตัวอักษร</small></button>').join('')+'</div>';
  const all=R.stories.map((s,i)=>[s,i]).filter(([s])=>s.level===level),own=all.filter(([s])=>!s.id),long=all.filter(([s])=>s.id);
  return heading('เรื่องอ่าน','แตะคำเพื่อดูความหมาย แตะ “แปล” เพื่อดูคำแปลทีละบรรทัด',back)
   +'<div class="u-cats" role="group" aria-label="ระดับ">'+[1,2,3,4,5,6].map(n=>'<button type="button" class="'+(level===n?'on':'')+'" data-action="zr-level" data-v="'+n+'" aria-pressed="'+(level===n)+'">HSK '+n+'</button>').join('')+'</div>'
   +(own.length?'<h2 class="zt-h">เรื่องสั้น ใช้เฉพาะคำ HSK '+(level>1?'1–'+level:1)+'</h2>'+tiles(own):'')
   +(long.length?'<h2 class="zt-h">เรื่องยาว</h2><p class="subheading">มีคำนอกระดับปนอยู่บ้าง แปลเป็นภาษาอังกฤษ</p>'+tiles(long):'');
 }
 function paint(){
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='Read';
  /* English or pinyin on and off: the line at the top of the screen stays where it was */
  const seen=[...document.querySelectorAll('.zr-line')].find(x=>x.getBoundingClientRect().bottom>90),was=seen&&seen.getBoundingClientRect().top;
  document.getElementById('mainContent').innerHTML=html();
  const now=seen&&document.querySelector('.zr-line[data-n="'+seen.dataset.n+'"]');
  if(now&&scrollY>0)window.scrollBy({top:now.getBoundingClientRect().top-was,behavior:'instant'});
  ZG.fillGloss();mark();
 }
 const css=document.createElement('style');
 css.textContent='.zr{max-width:760px}.zr-line{padding:8px 10px;border-radius:var(--r);scroll-margin:90px 0 240px}.zr-line.on{background:var(--a10-soft)}.zr-line p{margin:0;line-height:2.4;font-size:24px}'
  +'#mainContent .zr :is(.zr-w,.zr-line p[lang]){font-size:24px!important}.zr .zr-w{background:none!important;border:0!important;padding:0 2px!important;min-height:0!important;font:500 24px/2 "Noto Sans SC","PingFang SC",system-ui,sans-serif!important;color:var(--text)!important;border-radius:8px!important;cursor:pointer}.zr .zr-w.on{background:color-mix(in srgb,var(--a10) 24%,transparent)!important}'
  +'.zr .zr-tr:not(#x){min-width:52px;min-height:44px!important;margin-left:8px;padding:0 10px!important;border:0!important;border-radius:99px!important;background:none!important;color:var(--acc-t)!important;font:600 14px/1.4 var(--ui)!important;vertical-align:middle;cursor:pointer}.zr .zr-tr[aria-expanded=true]:not(#x){background:var(--a10-soft)!important}'
  +'.zr-nb{white-space:nowrap}.zr-part{margin-top:18px}.zr-part ruby{font-weight:700}.zr p.zr-src{margin:14px 0 0;padding:0 10px;color:var(--muted)}.zr-src a{color:inherit}.zr-w rt{font-size:13px;color:var(--muted)}.zr-line .zr-en{font-size:15px;line-height:1.6;color:var(--muted)}'
  +'.zr-menu{max-width:440px;margin:6px 0 10px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--r);background:var(--panel)}.zr-line .zr-menu p{font-size:16px;line-height:1.5;margin:0 0 10px}.zr-menu p b{font-size:22px;color:var(--text)}.zr-menu>div{display:flex;flex-wrap:wrap;gap:8px}'
  +'.zr-player{position:sticky;bottom:12px;z-index:5;max-width:760px;margin-top:14px;padding:12px 18px;border:1px solid var(--line);border-radius:var(--r);background:var(--panel);box-shadow:0 20px 0 var(--bg)}@media(max-width:899.98px){.zr-player{bottom:calc(84px + env(safe-area-inset-bottom));padding:10px 12px}}'
  +'.zr-bar{height:6px;border-radius:6px;background:var(--panel-2);overflow:hidden}.zr-bar i{display:block;height:100%;border-radius:6px;background:var(--a10)}.zr-player small{display:block;margin-top:6px;color:var(--muted);font-size:13px}'
  +'.zr-tools{display:flex;align-items:center;justify-content:space-between}.zr-player .zr-tools button{display:grid;place-items:center;min-width:52px;height:48px;padding:0 8px;border:0;border-radius:var(--r-s);background:none;color:var(--text);font-size:16px;font-weight:600;cursor:pointer}.zr-player .zr-tools button[aria-pressed=true]{background:var(--a10-soft)}'
  +'.zr-player .zr-tools .zr-go{width:58px;height:58px;padding:0;border-radius:50%;background:var(--a10);color:var(--a10-ink)}';
 document.head.appendChild(css);
 /* the dictionary and a grammar page opened from a story lead back to it */
 window.WordNestRead={tokens,waiting:()=>R.wait};
 const top=()=>window.scrollTo({top:0,behavior:'instant'});
 const baseRender=render;
 render=function(){
  if(ui.page==='zhread')return paint();
  if(R.on)stop();
  const r=baseRender(),head=R.wait&&ui.page==='zhdict'&&document.querySelector('.page-heading');
  if(head)head.insertAdjacentHTML('beforeend','<button type="button" class="btn btn-outline" data-action="zr-back">← กลับไปเรื่องที่อ่าน</button>');
  else if(ui.page!=='zhgrammar'&&!(ui.page==='zhgames'&&ZG.state.set))R.wait=false;          // the quiz of a grammar page comes back to it, so the way to the story stays
  return r;
 };
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action,n=R.open===null||!R.stories?0:(R.stories[R.open].lines||[]).length;
  if(a==='zr-start'){R.open=null;R.word=null;ui.page='zhread';if(!R.stories)load();paint();top();return;}
  if(a==='zr-level'){R.level=+el.dataset.v;paint();return;}
  if(a==='zr-again'){loadStory();paint();return;}
  if(a==='zr-open'){R.open=+el.dataset.i;loadStory();R.word=null;R.en=false;R.shown.clear();R.at=0;if(window.WordNestGrammar)WordNestGrammar.load();paint();top();return;}
  if(a==='zr-list'){stop();R.open=null;paint();return;}
  if(a==='zr-tr'){const n=+el.dataset.n;if(!R.shown.delete(n))R.shown.add(n);repaintLines(n);const x=document.querySelector('.zr-tr[data-n="'+n+'"]');if(x)x.focus({preventScroll:true});return;}
  if(a==='zr-en'){R.en=!R.en;paint();return;}
  if(a==='zr-play'){if(R.on)stop();else play(R.at);return;}
  if(a==='zr-prev'||a==='zr-next'){const to=Math.max(0,Math.min(n-1,R.at+(a==='zr-next'?1:-1)));play(to);return;}
  if(a==='zr-rate'){R.rate=RATES[(RATES.indexOf(R.rate)+1)%RATES.length];el.textContent=R.rate+'×';el.setAttribute('aria-label','ความเร็ว '+R.rate);if(R.on)play(R.at);return;}
  if(a==='zr-word'){stop();const was=R.word,n=+el.dataset.n,k=+el.dataset.k;R.word={hz:el.dataset.w,py:el.dataset.py,n,k,gl:tokens(R.stories[R.open].lines[n][0],new Map())[k].gl||NOTES[el.dataset.w]};R.at=n;ZG.say(R.word.hz);repaintLines(was?was.n:n,n);mark();return;}
  if(a==='zr-save'){const w=ZG.words().find(x=>x.hz===R.word.hz);if(w&&ZG.save(w))toast('เก็บแล้ว คำนี้อยู่ในรายการทบทวน');repaintLines(R.word.n);return;}
  if(a==='zr-back'){R.wait=false;ui.page='zhread';paint();const x=document.querySelector('.zr-w.on');if(x)x.scrollIntoView({block:'center',behavior:'instant'});return;}
  if(ui.page==='zhread'&&(a==='zd-open'||a==='zr-grammar')){stop();R.wait=true;if(a==='zr-grammar')return WordNestGrammar.open(el.dataset.id);}
  return baseHandle(el);
 };
})();
