/* Language OS Chinese stories (Learn → Read): short HSK 1–3 stories written for this app (stories.json).
   A line is "word word:pīnyīn ， …"; pinyin comes from the deck unless written after the colon.
   Tap a word for its pinyin and meaning; ♫ reads a line. Nothing is saved. */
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
 const R={stories:null,open:null,word:null,th:false,error:false};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function load(){
  R.error=false;
  fetch('./stories.json?v=1').then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
   .then(j=>{R.stories=j;},()=>{R.error=true;})
   .then(()=>{if(ui.page==='zhread')paint();});
 }
 const sentence=line=>line.split(/ (?=[^\u0000-ɏ])/).map(t=>t.split(':')[0]).join('');
 function storyHTML(s){
  const words=new Map(ZG.words().map(w=>[w.hz,w])),lookup=new Map([...words].map(([k,w])=>[k,w.py]));
  const pinyin=!data.settings.hidePinyin;
  const lines=s.lines.map((l,n)=>'<div class="zr-line"><button type="button" class="btn btn-outline zr-play" data-action="zr-say" data-n="'+n+'" aria-label="Listen to this line">♫</button><div><p lang="zh">'
   +tokens(l[0],lookup).map(t=>!HAN.test(t.hz)?'<span>'+esc(t.hz)+'</span>'
     :'<button type="button" class="zr-w'+(R.word&&R.word.hz===t.hz?' on':'')+'" data-action="zr-word" data-w="'+esc(t.hz)+'" data-py="'+esc(t.py)+'"><ruby>'+esc(t.hz)+(pinyin?'<rt>'+esc(t.py)+'</rt>':'')+'</ruby></button>').join('')
   +'</p>'+(R.th?'<p class="zr-th" lang="th">'+esc(l[1])+'</p>':'')+'</div></div>').join('');
  const w=R.word,known=w&&words.get(w.hz);
  const card=w?'<div class="zr-card" role="status"><b lang="zh">'+esc(w.hz)+'</b><div><strong>'+esc(w.py)+'</strong><br>'+(known?esc(ZG.meaning(known)):'')+'</div>'
   +'<button type="button" class="btn btn-outline" data-action="zr-hear" aria-label="Listen to the word">♫</button><button type="button" class="btn btn-outline" data-action="zd-open" data-w="'+esc(w.hz)+'">Dictionary</button></div>':'';
  return heading(esc(s.title.replace(/ /g,'')),esc(s.th),'<button class="btn btn-outline" data-action="zr-list">← Stories</button>')
   +'<div class="panel zr">'+lines+'<button type="button" class="btn btn-outline" data-action="zr-th" aria-pressed="'+R.th+'">'+(R.th?'Hide Thai':'Show Thai')+'</button></div>'+card;
 }
 function html(){
  const back='<button class="btn btn-outline" data-page="zhgames">← Learn</button>';
  if(R.error)return heading('Read','',back)+'<div class="panel"><p>Could not load the stories. Check your connection.</p><button class="btn btn-primary" data-action="zr-start">Try again</button></div>';
  if(!R.stories)return heading('Read','',back)+'<div class="panel"><p>Loading…</p></div>';
  if(R.open!==null)return storyHTML(R.stories[R.open]);
  return heading('Read','Short stories. Tap any word to see what it means.',back)
   +'<div class="zg-modes">'+R.stories.map((s,i)=>'<button class="zg-mode" data-action="zr-open" data-i="'+i+'"><small>HSK '+s.level+'</small><b lang="zh">'+esc(s.title.replace(/ /g,''))+'</b><small lang="th">'+esc(s.th)+'</small></button>').join('')+'</div>';
 }
 function paint(){
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='Read';
  document.getElementById('mainContent').innerHTML=html();
 }
 const css=document.createElement('style');
 css.textContent='.zr{max-width:760px}.zr-line{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-bottom:1px solid var(--line);margin-bottom:6px}.zr-line p{margin:0;line-height:2.4;font-size:24px}'
  +'.zr-play{flex:none;min-width:44px;margin-top:8px}body.wn-zh .zr p button.zr-w.zr-w{font-size:28px!important}.zr .zr-w{background:none!important;border:0!important;padding:0 2px!important;min-height:0!important;font:500 26px/2 "Noto Sans SC","PingFang SC",system-ui,sans-serif!important;color:var(--text)!important;border-radius:8px!important;cursor:pointer}.zr .zr-w.on{background:rgba(80,130,230,.2)!important}'
  +'.zr-w rt{font-size:13px;color:var(--muted)}.zr-line .zr-th{font-size:15px;line-height:1.6;color:var(--muted)}.zr>.btn{margin-top:8px}'
  +'.zr-card{position:sticky;bottom:calc(76px + env(safe-area-inset-bottom));z-index:5;display:flex;flex-wrap:wrap;gap:12px;align-items:center;max-width:760px;margin-top:12px;padding:14px 16px;background:var(--bg);border:1px solid var(--line);border-radius:var(--r,22px)}'
  +'.zr-card b{font-size:30px}.zr-card div{flex:1;min-width:150px;line-height:1.5}';
 document.head.appendChild(css);
 (window.WordNestZhTiles=window.WordNestZhTiles||[]).push('<button class="zg-mode" data-action="zr-start"><span class="zg-ic" aria-hidden="true">📖</span><b>Read</b><small>Short stories with tap-to-look-up</small></button>');
 const baseRender=render;
 render=function(){if(ui.page==='zhread')return paint();return baseRender();};
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action;
  if(a==='zr-start'){R.open=null;R.word=null;ui.page='zhread';if(!R.stories)load();paint();window.scrollTo({top:0,behavior:'instant'});return;}
  if(a==='zr-open'){R.open=+el.dataset.i;R.word=null;R.th=false;paint();window.scrollTo({top:0,behavior:'instant'});return;}
  if(a==='zr-list'){R.open=null;paint();return;}
  if(a==='zr-th'){R.th=!R.th;paint();return;}
  if(a==='zr-say'){ZG.say(sentence(R.stories[R.open].lines[+el.dataset.n][0]));return;}
  if(a==='zr-word'){R.word={hz:el.dataset.w,py:el.dataset.py};ZG.say(R.word.hz);paint();return;}
  if(a==='zr-hear'){ZG.say(R.word.hz);return;}
  return baseHandle(el);
 };
})();
