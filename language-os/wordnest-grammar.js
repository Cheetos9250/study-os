/* Language OS Chinese grammar (Learn → Grammar, owner, 24 Dec 2026): one pattern per page, from grammar.json (written for this app):
   the pattern, three examples, a common mistake and five questions. Lines use the format of stories.json ("word word:pīnyīn 。").
   Nothing is saved; answers only count toward the daily goal, like the Sentences game. */
'use strict';
(function(){
 const forWord=(topics,hz)=>(topics||[]).find(t=>t.keys.includes(hz));
 if(typeof module==='object'&&module.exports){module.exports={forWord};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||!window.WordNestZhGames||!window.WordNestRead)return;
 const ZG=window.WordNestZhGames,RD=window.WordNestRead,HAN=/\p{Script=Han}/u;
 const M={topics:null,open:null,error:false,loading:null};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function load(){
  if(M.topics||M.loading)return M.loading||Promise.resolve();
  M.error=false;
  return M.loading=fetch('./grammar.json?v=2').then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
   .then(j=>{M.topics=j;},()=>{M.error=true;}).then(()=>{M.loading=null;if(ui.page==='zhgrammar')paint();});
 }
 const plain=l=>RD.tokens(l,new Map()).map(t=>t.hz).join('');
 /* a line: the characters with the pattern in the accent colour, then its pinyin */
 function zh(l,keys,lookup){
  const t=RD.tokens(l,lookup);
  return '<div class="zgr-zh" lang="zh">'+t.map(x=>keys.includes(x.hz)?'<b>'+esc(x.hz)+'</b>':esc(x.hz)).join('')+'</div>'
   +(data.settings.hidePinyin?'':'<div class="zgr-py">'+esc(t.filter(x=>HAN.test(x.hz)).map(x=>x.py).join(' '))+'</div>');
 }
 const back=(action,text)=>'<button type="button" class="btn btn-outline" data-action="'+action+'">← '+text+'</button>';
 function topicHTML(t){
  const lookup=new Map(ZG.words().map(w=>[w.hz,w.py])),[why,wrong,right,en]=t.mistake;
  return heading('<span lang="zh">'+esc(t.title)+'</span>',esc(t.en),RD.waiting()?back('zr-back','Story'):back('zgr-list','Grammar'))
   +'<div class="zgr"><p class="zgr-form" aria-label="Pattern">'+t.form.map(f=>f==='，'?'<i>，</i>':'<span'+(HAN.test(f)?' class="k" lang="zh"':'')+'>'+esc(f)+'</span>').join('')+'</p>'
   +'<section class="panel"><h2>Examples</h2><ul>'+t.examples.map((x,i)=>'<li><button type="button" class="btn btn-outline" data-action="zgr-say" data-i="'+i+'" aria-label="Listen to example '+(i+1)+'">♫</button><div>'+zh(x[0],t.keys,lookup)+'<p>'+esc(x[1])+'</p></div></li>').join('')+'</ul></section>'
   +'<section class="panel zgr-bad"><h2>Common mistake</h2><p>'+esc(why)+'</p><div class="zgr-zh" lang="zh"><span aria-hidden="true">✗</span> <s>'+esc(plain(wrong))+'</s></div><div class="zgr-zh" lang="zh"><span aria-hidden="true">✓</span> '+esc(plain(right))+'</div><p>'+esc(en)+'</p></section>'
   +'<button type="button" class="btn btn-primary zgr-go" data-action="zgr-quiz">Practise '+t.quiz.length+' questions</button></div>';
 }
 function html(){
  const learn='<button class="btn btn-outline" data-page="zhgames">← Learn</button>';
  if(M.error)return heading('Grammar','',learn)+'<div class="panel"><p>Could not load the grammar pages. Check your connection.</p><button class="btn btn-primary" data-action="zgr-start">Try again</button></div>';
  if(!M.topics)return heading('Grammar','',learn)+'<div class="panel"><p>Loading…</p></div>';
  const t=M.topics.find(x=>x.id===M.open);
  if(t)return topicHTML(t);
  return heading('Grammar','One pattern on each page, with examples and practice.',learn)
   +'<div class="zg-modes">'+M.topics.slice().sort((a,b)=>a.level-b.level).map(x=>'<button class="zg-mode" data-action="zgr-open" data-id="'+x.id+'"><small>HSK '+x.level+'</small><b lang="zh">'+esc(x.title)+'</b><small>'+esc(x.en)+'</small></button>').join('')+'</div>';
 }
 function paint(){
  updateChrome();
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page==='zhgames'));
  const bc=document.getElementById('breadcrumbCurrent');if(bc)bc.textContent='Grammar';
  document.getElementById('mainContent').innerHTML=html();
 }
 const show=id=>{M.open=id;ui.page='zhgrammar';load();paint();window.scrollTo({top:0,behavior:'instant'});};
 const css=document.createElement('style');
 css.textContent='.zgr{max-width:760px;display:grid;gap:16px}.zgr .panel{margin:0}.zgr h2{margin:0 0 6px;font-size:18px}.zgr p{margin:0;font-size:16px;line-height:1.5}'
  +'.zgr .zgr-form{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-weight:600}.zgr-form span{padding:8px 12px;border:1px solid var(--line);border-radius:var(--r-s);background:var(--panel)}.zgr-form .k{border-color:transparent;background:var(--a10);color:var(--a10-ink)}.zgr-form i{font-style:normal}'
  +'.zgr ul{list-style:none;margin:0;padding:0}.zgr li{display:flex;gap:14px;align-items:flex-start;padding:12px 0}.zgr li+li{border-top:1px solid var(--line)}.zgr li .btn{flex:none;min-width:48px}'
  +'.zgr .zgr-zh{font-size:23px;line-height:1.5}.zgr-zh b{color:var(--acc-t)}.zgr .zgr-py{font-size:14px;color:var(--muted)}'
  +'.zgr .zgr-bad{background:var(--panel)!important;box-shadow:inset 3px 0 0 var(--no)!important}.zgr-bad .zgr-zh{margin-top:6px}.zgr .zgr-go{width:100%;min-height:54px;font-size:17px}';
 document.head.appendChild(css);
 (window.WordNestZhTiles=window.WordNestZhTiles||[]).push('<button class="zg-mode" data-action="zgr-start"><span class="zg-ic" aria-hidden="true">📘</span><b>Grammar</b><small>One pattern per page, then practise it</small></button>');
 window.WordNestGrammar={load,open:show,forWord:hz=>forWord(M.topics,hz)};
 const baseRender=render;
 render=function(){if(ui.page==='zhgrammar')return paint();return baseRender();};
 const baseHandle=handleAction;
 handleAction=function(el){
  const a=el.dataset.action,t=M.topics&&M.topics.find(x=>x.id===M.open);
  if(a==='zgr-start'||a==='zgr-list')return show(null);
  if(a==='zgr-open')return show(el.dataset.id);
  if(a==='zgr-say'&&t){ZG.say(plain(t.examples[+el.dataset.i][0]));return;}
  if(a==='zgr-quiz'&&t){ZG.startSet('g-'+t.id+'-',t.quiz,'Back to grammar');ui.page='zhgames';render();window.scrollTo({top:0,behavior:'instant'});return;}
  if(a==='zg-menu'&&ZG.state.set==='Back to grammar'){ZG.hush();ZG.state.set=null;ZG.state.mode='';return show(M.open);}
  return baseHandle(el);
 };
})();
