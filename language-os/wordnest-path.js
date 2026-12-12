/* Language OS (Chinese and English): Today as a learning path (owner, 12 Dec 2026), laid out like Duolingo: a stats bar on
   top, a coloured banner for each chapter, then one round button per lesson of about 10 words on a winding path.
   Tap the button to play that lesson. Reads the study progress that already exists; nothing new is saved. */
'use strict';
(function(){
 const SIZE=10;                                       // words in one lesson button (one 10-question round)
 /* chapters in book order, each cut into lessons of 10 words; the first lesson not finished is "now" */
 function units(words,seen,names,size=SIZE){
  const by=new Map();
  for(const w of words){if(!by.has(w.cat))by.set(w.cat,[]);by.get(w.cat).push(w);}
  let found=false;
  return [...by].map(([cat,list])=>{
   const nodes=[];
   const k=Math.max(1,Math.ceil(list.length/size));      // fewest lessons of at most `size` words (English 10, Chinese 5), sizes as even as possible
   for(let j=0,i=0;j<k;j++){
    const ws=list.slice(i,i+=Math.floor(list.length/k)+(j<list.length%k?1:0)),done=ws.filter(w=>seen[w.mid]||(w.also||[]).some(m=>seen[m])).length;
    nodes.push({words:ws,total:ws.length,done,state:done>=ws.length?'done':found?'open':(found=true,'now')});
   }
   return {cat,name:(names&&names[cat])||cat,nodes,total:list.length,done:nodes.reduce((a,n)=>a+n.done,0)};
  });
 }
 /* XP and daily quests (owner, 13 Dec 2026, Duolingo style). Nothing is stored: both are worked out from the answers the app already keeps per day
    (answered, correct). A right answer is worth 2 XP, a wrong one 1 XP, so a 10-question lesson is 10 to 20 XP. */
 const xpOf=d=>{const a=Number(d&&d.answered)||0,c=Math.min(a,Number(d&&d.correct)||0);return c*2+(a-c);};
 const xpTotal=days=>Object.values(days||{}).reduce((s,d)=>s+xpOf(d),0);
 const QUESTS=[['Earn 20 XP',d=>xpOf(d),20],['Get 10 answers right',d=>Math.min(Number(d.correct)||0,10),10],['Answer 25 questions',d=>Math.min(Number(d.answered)||0,25),25]];
 const quests=d=>QUESTS.map(([text,f,goal])=>{const n=Math.min(goal,f(d||{}));return{text,n,goal,done:n>=goal};});
 /* Chinese order, easy to hard (owner, 13 Dec 2026): first the core words in teaching order, then HSK 1, 2, 3, each cut into topics
    (people, food, time …) in the topic's own order; book-lesson words go to their HSK level, More words and the rest of the book come after.
    A word keeps its id; only the chapter key changes to e.g. "h1:food". */
 const LEVEL=/^h([1234])$/;
 const CORE='你好 我 是 老师 学生 你 他 她 中国 人 很 好 不 吗 呢 爸爸 妈妈 喝 水 茶 吃 米饭 喜欢 朋友 我们 这 那 的 叫 什么 名字 想 要 有 没有 你们 谢谢 学习 汉语 哪'.split(' ');   // five per lesson, each five makes sentences
 function order(all,level,T){
  const levelOf=w=>{const m=LEVEL.exec(w.cat);return CORE.includes(w.hz)?1:m?+m[1]:level[w.hz]<=3?level[w.hz]:0;};
  const place=new Map();T.words.forEach((t,a)=>t[2].split(/\s+/).forEach((hz,b)=>{if(!place.has(hz))place.set(hz,a*1000+b);}));
  const topic=id=>T.list.findIndex(t=>t[0]===id);
  const rank=(w,i,lv)=>{if(!lv)return 35e5+i;const c=CORE.indexOf(w.hz);if(c>=0)return c;
   return (lv===4?5:lv)*1e6+(place.has(w.hz)?place.get(w.hz):topic(T.of(w.hz))*1000+999);};
  const had=new Map(),once=w=>{const k=w.hz+'|'+w.py.replace(/\s/g,'').toLowerCase(),first=had.get(k);if(first){first.also.push(w.mid);return false;}had.set(k,w);return true;};
  return all.map((w,i)=>{const lv=levelOf(w),r=rank(w,i,lv);return {w:lv?Object.assign({},w,{cat:r<CORE.length?'h1:start':'h'+lv+':'+T.of(w.hz)}):w,r,i};})
   .sort((a,b)=>a.r-b.r||a.i-b.i).map(x=>Object.assign({},x.w,{also:[]})).filter(once);
 }
 if(typeof module==='object'&&module.exports){module.exports={units,SIZE,xpOf,xpTotal,quests,order,CORE};return;}
 if(!window.WORDNEST||typeof homeHTML!=='function'||typeof isZh!=='function')return;
 const ZG=window.WordNestZhGames,zh=()=>isZh()&&!!ZG;
 function zhWords(){
  const T=window.WordNestTopics,all=ZG.words();
  const deck=typeof uDeck==='function'&&USTATE.ready?uDeck('zh'):null;
  return T?order(all,deck&&deck.level||{},T):all;
 }
 /* the words met by the end of this lesson: its sentences and wrong choices use only these */
 function known(lesson){const all=zhWords(),last=lesson[lesson.length-1],end=all.findIndex(w=>w.mid===last.mid);return new Set(all.slice(0,end+1).map(w=>w.hz));}
 function zhNames(){
  const names=Object.fromEntries(((typeof uDeck==='function'&&USTATE.ready&&uDeck('zh').cats)||[]).map(c=>[c[0],c[1]]));
  const T=window.WordNestTopics;
  names['h1:start']='HSK 1 · First words';
  if(T)for(const lv of [1,2,3,4])for(const t of T.list)names['h'+lv+':'+t[0]]=(lv===4?'More words':'HSK '+lv)+' · '+t[1];
  return names;
 }
 /* what each language provides: its words, which are studied, chapter names, and how to play a lesson */
 const A={
  zh:{size:5,flag:'<b>中文</b>',words:zhWords,seen:()=>ZG.srs().s,names:zhNames,
   deck:()=>typeof uDeck==='function'&&USTATE.ready?uDeck('zh'):null,
   play(l){ZG.ready().then(()=>{ZG.state.miss=false;ZG.state.known=known(l.words);ZG.start('mix',l.words);ZG.state.known=null;if(!ZG.state.mode)return;ZG.state.back=true;ui.page='zhgames';render();window.scrollTo({top:0,behavior:'instant'});});}},
  en:{flag:'<b>English</b>',words:()=>allWords().map(w=>({cat:w.category,mid:w.id})),seen:()=>Object.fromEntries(allWords().filter(w=>progressFor(w.id).seen).map(w=>[w.id,1])),
   names:()=>Object.fromEntries(CATEGORIES.map(c=>[c.id,c.name])),deck:()=>typeof uDeck==='function'&&USTATE.ready?uDeck('eng'):null,
   play(l){ui.learn={category:l.words[0]&&allWords().find(w=>w.id===l.words[0].mid).category,review:false,ids:l.words.map(w=>w.mid),index:0,stage:0,feedback:null,hadError:false,done:false,completed:0};ui.page='learn';render();}}
 };
 const L=()=>zh()?A.zh:A.en;
 const ico=(h,n)=>'<img class="dp-ico" src="./pics/'+h+'.svg" alt="" width="'+(n||24)+'" height="'+(n||24)+'">';
 const BEND=[0,-46,-72,-46,0,46,72,46];
  homeHTML=function(){
  const a=L(),words=a.words();
  if(!words.length)return '<div class="dp"><div class="dp-main"><p class="subheading">Loading your path…</p></div></div>';          // cards still loading
  const list=units(words,a.seen(),a.names(),a.size);
  const done=dayData().answered,goal=Math.max(1,Number(data.settings.goal)||10),deck=a.deck();
  const due=deck?uStats(deck).due:0;
  const stats='<div class="dp-stats"><span class="dp-chip">'+a.flag+'</span>'
   +'<button type="button" class="dp-chip" data-page="progress" aria-label="Streak '+streakCount()+' days">'+ico('1f525')+' <b>'+streakCount()+'</b></button>'
   +'<span class="dp-chip" aria-label="'+xpTotal(data.days)+' XP in total">'+ico('26a1')+' <b>'+xpTotal(data.days)+'</b></span>'
   +'<span class="dp-chip dp-goal" style="--p:'+Math.min(100,done/goal*100)+'%" aria-label="Today '+Math.min(done,goal)+' of '+goal+'"><i></i><b>'+Math.min(done,goal)+'/'+goal+'</b></span>'
   +(due?'<button type="button" class="dp-chip dp-due" data-page="studymerge">↻ <b>'+due+'</b> due</button>':'')+'</div>';
  const pct=Math.min(100,Math.round(done/goal*100));
  const side='<aside class="dp-side">'+stats
   +'<section class="dp-card"><h3>Daily goal</h3><p>Answer '+goal+' words today</p><div class="dp-meter" role="progressbar" aria-valuemin="0" aria-valuemax="'+goal+'" aria-valuenow="'+Math.min(done,goal)+'"><i style="width:'+pct+'%"></i><b>'+Math.min(done,goal)+' / '+goal+'</b><span aria-hidden="true">'+ico('1f381',34)+'</span></div></section>'
   +'<section class="dp-card"><h3>Daily quests</h3>'+quests(dayData()).map(q=>'<div class="dp-q'+(q.done?' dp-qd':'')+'"><p>'+(q.done?'✓ ':'')+q.text+'</p><div class="dp-meter dp-qm" role="progressbar" aria-valuemin="0" aria-valuemax="'+q.goal+'" aria-valuenow="'+q.n+'"><i style="width:'+Math.round(q.n/q.goal*100)+'%"></i><b>'+q.n+' / '+q.goal+'</b></div></div>').join('')+'</section>'
   +'<section class="dp-card"><h3>Review</h3><p>'+(due?due+' card'+(due===1?' is':'s are')+' ready to review':'Nothing to review right now')+'</p>'+(due?'<button type="button" class="btn btn-primary" data-page="studymerge">Review now</button>':'')+'</section>'
   +(zh()?'<section class="dp-card"><h3>HSK 3 plan</h3><p>Your path to test day</p><button type="button" class="btn btn-outline" data-action="zp-open">Open the plan</button></section>':'')+'</aside>';
  let n=0;
  const html=list.map((u,i)=>{
   const nodes=u.nodes.map((l,j)=>{
    const k=n++,pct=Math.round(l.done/l.total*100);
    const label=u.name+', lesson '+(j+1)+', '+l.done+' of '+l.total+' words learned'+(l.state==='now'?', start here':'');
    return '<li class="dp-'+l.state+'" style="--x:'+BEND[k%BEND.length]+'px">'
     +(l.state==='now'?'<span class="dp-bubble" aria-hidden="true">START</span>':'')
     +'<span class="dp-ring" style="--p:'+pct+'%"><button type="button" class="dp-node" data-action="dp-go" data-cat="'+u.cat+'" data-n="'+j+'" aria-label="'+label+'"'+(l.state==='now'?' aria-current="step"':'')+'><span aria-hidden="true">'+(l.state==='done'?'★':j+1)+'</span></button></span></li>';
   }).join('');
   return '<section class="dp-unit dp-u'+(i%4)+'"><div class="dp-banner"><div><small>Unit '+(i+1)+'</small><h2>'+u.name+'</h2><small>'+u.done+' / '+u.total+' words</small></div>'
    +'<span class="dp-acts"><button type="button" class="dp-guide" data-action="dp-toc" aria-label="All chapters"><b aria-hidden="true">☰</b> <span>Chapters</span></button>'
    +(i===0&&zh()?'<button type="button" class="dp-guide" data-action="zp-open" aria-label="HSK 3 plan">'+ico('1f5fa',26)+' <span>Plan</span></button>':'')+'</span></div>'
    +'<div class="dp-trail">'+(i%2===0?WordNestPanda.svg('wave','dp-panda'):'')+'<ol>'+nodes+'</ol></div></section>';
  }).join('');
  return '<div class="dp"><div class="dp-main"><div class="dp-top">'+stats+'</div>'+html
   +(zh()?'<section class="dp-unit dp-u4"><div class="dp-banner"><div><small>Next goal</small><h2>HSK 3 plan</h2></div></div>'
   +'<div class="dp-trail"><ol><li style="--x:0px"><span class="dp-ring"><button type="button" class="dp-node" data-action="zp-open" aria-label="Open the HSK 3 plan"><span aria-hidden="true">'+ico('1f3c6',40)+'</span></button></span></li></ol></div></section>':'')+'</div>'+side+'</div>';
 };
 const css=document.createElement('style');
 css.textContent='.dp-main{max-width:620px;margin:0 auto}.dp-side{display:none}'
  +'@media(min-width:1100px){.dp{display:grid;grid-template-columns:minmax(0,620px) 340px;gap:44px;justify-content:center;align-items:start}.dp-main{margin:0;width:100%}.dp-top{display:none}.dp-side{display:block;position:sticky;top:20px}.dp-side .dp-stats{justify-content:space-between;gap:6px;margin:0 0 18px}.dp-side .dp-chip{padding:0 10px}}'
  +'.dp-card{margin:0 0 16px;padding:18px 20px;border:2px solid var(--line);border-radius:20px;background:var(--panel,var(--white))}.dp-card h3{margin:0 0 6px;font-size:20px}.dp-card p{margin:0 0 12px;color:var(--text);font-weight:700}'
  +'.dp-meter{position:relative;display:flex;align-items:center;height:28px;border-radius:99px;background:color-mix(in srgb,var(--muted) 25%,var(--panel));overflow:visible}.dp-meter i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:#58b80f;box-shadow:inset 0 4px 0 rgba(255,255,255,.28)}.dp-meter b{position:relative;margin:0 auto;font-size:14px}.dp-meter span{position:absolute;right:-6px;display:flex}.dp-ico{display:block}'
  +'.dp-q{margin:0 0 12px}.dp-q p{margin:0 0 6px}.dp-qm{height:22px}.dp-qm b{font-size:13px}.dp-qd p{color:#58b80f}'
  +'.dp-stats{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:2px 0 14px}'
  +'.dp .dp-chip{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border:2px solid var(--line);border-bottom-width:5px;border-radius:16px;background:var(--panel,var(--white));color:var(--text);font:inherit;font-size:16px;font-weight:800}'
  +'.dp button.dp-chip{cursor:pointer}.dp button.dp-chip:active{transform:translateY(3px);border-bottom-width:2px}'
  +'.dp-goal i{width:22px;height:22px;border-radius:50%;background:conic-gradient(#58b80f var(--p),color-mix(in srgb,var(--muted) 30%,transparent) 0)}'
  +'.dp-u0{--c:#2f7d07}.dp-u1{--c:#1169b0}.dp-u2{--c:#7c3fc8}.dp-u3{--c:#a85800}.dp-u4{--c:#b3261e}'
  +'.dp-banner{position:sticky;top:8px;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:18px 0 6px;padding:14px 18px;border-radius:20px;background:var(--c);color:#fff;box-shadow:0 5px 0 color-mix(in srgb,var(--c),#000 30%)}'
  +'.dp-banner small{color:#fff;font-weight:800;opacity:.92}.dp-banner h2{margin:2px 0 0;font-size:22px;color:#fff}'
  +'.dp .dp-guide{flex:none;width:48px;height:48px;border:0;border-left:2px solid rgba(255,255,255,.35);border-radius:0;background:transparent;font-size:26px;cursor:pointer}'
  +'.dp-acts{display:flex;flex:none}.dp .dp-guide b{display:block;line-height:1}.dp .dp-guide{width:auto;min-width:56px;padding:0 6px;color:#fff;font-size:22px}.dp .dp-guide span{font-size:12px;font-weight:800}'
  +'.dp-toc{width:min(520px,94vw);max-height:80vh;padding:0 14px 14px;border:2px solid var(--line);border-radius:22px;background:var(--panel,var(--white));color:var(--text)}.dp-toc::backdrop{background:rgba(0,0,0,.55)}'
  +'.dp-toc-head{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;padding:14px 4px 10px;background:var(--panel,var(--white))}.dp-toc-head h2{margin:0;font-size:20px}.dp-toc-head button{width:44px;height:44px;border:0;background:transparent;color:var(--text);font-size:20px;cursor:pointer}'
  +'.dp-toc>button{display:flex;align-items:center;gap:14px;width:100%;margin:0 0 8px;padding:10px 12px;border:2px solid var(--line);border-radius:16px;background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}.dp-toc>button[aria-current]:not(#x){border-color:var(--c)!important;border-width:3px!important}'
  +'.dp-toc i{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--c);color:#fff;font-style:normal;font-weight:900}.dp-toc b,.dp-toc small{display:block}.dp-toc small{opacity:.75}'
  +'.dp-trail{position:relative}.dp-trail ol{list-style:none;margin:0;padding:14px 0 6px}'
  +'.dp-trail li{display:flex;flex-direction:column;align-items:center;width:max-content;margin:0 auto;padding:10px 0;position:relative;left:var(--x)}'
  +'.dp-ring{display:grid;place-items:center;width:96px;height:96px;border-radius:50%;background:conic-gradient(var(--c) var(--p,0%),color-mix(in srgb,var(--muted) 28%,transparent) 0)}'
  +'.dp-open .dp-ring,.dp-done .dp-ring{background:none}'
  +'.dp .dp-node{width:76px;height:68px;border:0;border-radius:50%!important;background:var(--c);color:#fff;font:inherit;font-size:28px;font-weight:900;cursor:pointer;box-shadow:0 8px 0 color-mix(in srgb,var(--c),#000 32%),inset 0 4px 0 rgba(255,255,255,.28);transition:transform .08s,box-shadow .08s}'
  +'.dp .dp-node:active{transform:translateY(6px);box-shadow:0 2px 0 color-mix(in srgb,var(--c),#000 32%)}'
  +'.dp .dp-done .dp-node{background:#ffc800;color:#7a4b00;box-shadow:0 8px 0 #c79500,inset 0 4px 0 rgba(255,255,255,.4);font-size:32px}'
  +'.dp-now .dp-ring{width:104px;height:104px}'
  +'.dp-bubble{padding:6px 14px;border-radius:12px;background:var(--panel,var(--white));color:var(--text);border:2px solid var(--muted);font-weight:800;font-size:14px;animation:dp-hop 1.4s ease-in-out infinite}'
  +'@keyframes dp-hop{50%{transform:translateY(-6px)}}@media(prefers-reduced-motion:reduce){.dp-bubble{animation:none}}'
  +'.dp-panda{position:absolute;width:96px;height:115px;top:50%;margin-top:-58px;right:4%;pointer-events:none}'
  +'@media(max-width:520px){.dp .dp-guide span{display:none}.dp-panda{width:76px;height:91px;margin-top:-46px;right:0}}';
 document.head.appendChild(css);
 /* table of contents: every chapter with its progress; tap one to play its next lesson (the first one again when all are done) */
 function chapters(){
  const a=L(),list=units(a.words(),a.seen(),a.names(),a.size),now=list.findIndex(u=>u.nodes.some(n=>n.state==='now'));
  const d=document.createElement('dialog');d.className='dp-toc';d.setAttribute('aria-label','Chapters');
  d.innerHTML='<div class="dp-toc-head"><h2>Chapters</h2><button type="button" data-x aria-label="Close">✕</button></div>'
   +list.map((u,i)=>'<button type="button" class="dp-u'+(i%4)+'" data-n="'+i+'"'+(i===now?' aria-current="step"':'')+'><i>'+(u.done>=u.total?'★':i+1)+'</i><span><b>'+u.name+'</b><small>'+u.done+' / '+u.total+' words</small></span></button>').join('');
  d.onclick=e=>{const b=e.target.closest('button');if(!b&&e.target!==d)return;      // a tap outside the list closes it
   d.close();const u=b&&b.dataset.n&&list[+b.dataset.n];if(!u)return;
   const j=Math.max(0,u.nodes.findIndex(n=>n.state!=='done'));last=[u.cat,String(j)];a.play(u.nodes[j]);window.scrollTo({top:0,behavior:'instant'});};
  d.onclose=()=>d.remove();document.body.appendChild(d);d.showModal();
  const cur=d.querySelector('[aria-current]');if(cur)cur.scrollIntoView({block:'center'});
 }
 let last=null;
 const baseHandle=handleAction;
 handleAction=function(el){
  if(el.dataset.action==='dp-toc')return chapters();
  if(el.dataset.action==='dp-go'){
   const a=L(),u=units(a.words(),a.seen(),a.names(),a.size).find(x=>x.cat===el.dataset.cat),l=u&&u.nodes[+el.dataset.n];
   if(l){last=[el.dataset.cat,el.dataset.n];a.play(l);window.scrollTo({top:0,behavior:'instant'});}
   return;
  }
  if(ZG&&el.dataset.action==='zg-menu'&&ZG.state.back){ZG.state.back=false;ZG.state.mode='';ui.page='home';render();
   const b=last&&[...document.querySelectorAll('[data-action="dp-go"]')].find(x=>x.dataset.cat===last[0]&&x.dataset.n===last[1]);
   if(b)b.scrollIntoView({block:'center',behavior:'instant'});else window.scrollTo({top:0,behavior:'instant'});return;}
  return baseHandle(el);
 };
 /* Enter on the path starts the lesson marked START */
 document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.ctrlKey||e.metaKey||e.altKey||ui.page!=='home'||/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test((e.target||{}).tagName))return;
  const b=document.querySelector('.dp-now .dp-node');if(b){e.preventDefault();b.click();}
 });
 if(ui.page==='home')render();
})();
