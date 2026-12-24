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
 /* the trail of one topic (owner, 13 Dec 2026, like the big apps): a practice after every two lessons, a unit review, then speaking.
    Nothing is stored: an extra step counts as passed once the lesson after it has been started, or the whole topic is learned. */
 function trail(nodes,speak){
  const out=[],all=nodes.flatMap(n=>n.words),over=nodes.every(n=>n.state==='done'),add=(kind,n,words,done)=>out.push({kind,n,words,state:done||over?'done':'open'});
  nodes.forEach((l,j)=>{
   out.push({kind:'lesson',n:j,words:l.words,state:l.state,done:l.done,total:l.total});
   if(j%2===1)add('practice',j,nodes[j-1].words.concat(l.words),!!(nodes[j+1]&&nodes[j+1].done));
  });
  if(nodes.length>2)add('review',0,all,false);
  if(speak)add('speak',0,all,false);
  return out;
 }
 /* the first 40 words are shown as four small themes of two lessons each (only the heading changes, lesson numbers stay) */
 const THEMES=['Hello, how are you?','Family and drinks','Food, friends, things','Names and study'];
 if(typeof module==='object'&&module.exports){module.exports={units,SIZE,xpOf,xpTotal,quests,order,CORE,trail};return;}
 if(!window.WORDNEST||typeof homeHTML!=='function'||typeof isZh!=='function')return;
 const ZG=window.WordNestZhGames,zh=()=>isZh()&&!!ZG;
 function zhWords(){
  const T=window.WordNestTopics,all=ZG.words();
  const deck=typeof uDeck==='function'&&USTATE.ready?uDeck('zh'):null;
  return T?order(all,deck&&deck.level||{},T):all;
 }
 /* the words met by the end of this lesson: its sentences and wrong choices use only these */
 function known(lesson){const all=zhWords(),end=Math.max(...lesson.map(x=>all.findIndex(w=>w.mid===x.mid)));return new Set(all.slice(0,end+1).map(w=>w.hz));}
 function zhNames(){
  const names=Object.fromEntries(((typeof uDeck==='function'&&USTATE.ready&&uDeck('zh').cats)||[]).map(c=>[c[0],c[1]]));
  const T=window.WordNestTopics;
  names['h1:start']='HSK 1 · First words';
  if(T)for(const lv of [1,2,3,4])for(const t of T.list)names['h'+lv+':'+t[0]]=(lv===4?'More words':'HSK '+lv)+' · '+t[1];
  return names;
 }
 const some=(ws,n)=>ws.map(w=>[Math.random(),w]).sort((a,b)=>a[0]-b[0]).slice(0,n).map(x=>x[1]);          // a practice or review takes a few of the words, so it stays short
 /* what each language provides: its words, which are studied, chapter names, and how to play a lesson */
 const A={
  zh:{size:5,flag:'<b>中文</b>',words:zhWords,seen:()=>ZG.srs().s,names:zhNames,
   deck:()=>typeof uDeck==='function'&&USTATE.ready?uDeck('zh'):null,
   play(l){ZG.ready().then(()=>{ZG.state.miss=false;ZG.state.known=known(l.words);if(l.kind==='speak')ZG.start('speak',l.words);else ZG.start('mix',l.words);ZG.state.known=null;if(!ZG.state.mode)return;ZG.state.back=true;ZG.state.hold=true;ui.page='zhgames';render();window.scrollTo({top:0,behavior:'instant'});});}},
  en:{flag:'<b>English</b>',words:()=>allWords().map(w=>({cat:w.category,mid:w.id})),seen:()=>Object.fromEntries(allWords().filter(w=>progressFor(w.id).seen).map(w=>[w.id,1])),
   names:()=>Object.fromEntries(CATEGORIES.map(c=>[c.id,c.name])),deck:()=>typeof uDeck==='function'&&USTATE.ready?uDeck('eng'):null,
   play(l){ui.learn={category:l.words[0]&&allWords().find(w=>w.id===l.words[0].mid).category,review:false,ids:l.words.map(w=>w.mid),index:0,stage:0,feedback:null,hadError:false,done:false,completed:0};ui.page='learn';render();}}
 };
 const L=()=>zh()?A.zh:A.en;
 const ico=(h,n)=>'<img class="dp-ico" src="./pics/'+h+'.svg" alt="" width="'+(n||24)+'" height="'+(n||24)+'">';
 const BEND=[0,-46,-72,-46,0,46,72,46],ROW=108;
 let view=null;                                        // the level shown, when the learner chose one
 const PATHS={lesson:'M2 9l10-5 10 5-10 5zM6 12v4c3 3 9 3 12 0v-4',practice:'M3 9v6M7 6v12M17 6v12M21 9v6M7 12h10',review:'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 4 5M17 6h3c0 3-1 5-4 5M12 14v4M8 20h8',speak:'M12 4a3 3 0 0 1 3 3v4a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v3',done:'M5 13l4 4 10-11'};
 const icon=(kind,state)=>'<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+PATHS[kind==='lesson'&&state==='done'?'done':kind]+'"/></svg>';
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
   +'<section class="dp-card"><h3>Daily goal</h3><p>Answer '+goal+' words today</p><div class="dp-meter" role="progressbar" aria-label="Daily goal" aria-valuemin="0" aria-valuemax="'+goal+'" aria-valuenow="'+Math.min(done,goal)+'"><i style="width:'+pct+'%"></i><b>'+Math.min(done,goal)+' / '+goal+'</b><span aria-hidden="true">'+ico('1f381',34)+'</span></div></section>'
   +'<section class="dp-card"><h3>Daily quests</h3>'+quests(dayData()).map(q=>'<div class="dp-q'+(q.done?' dp-qd':'')+'"><p>'+(q.done?'✓ ':'')+q.text+'</p><div class="dp-meter dp-qm" role="progressbar" aria-label="'+q.text.replace(/<[^>]*>|"/g,'')+'" aria-valuemin="0" aria-valuemax="'+q.goal+'" aria-valuenow="'+q.n+'"><i style="width:'+Math.round(q.n/q.goal*100)+'%"></i><b>'+q.n+' / '+q.goal+'</b></div></div>').join('')+'</section>'
   +'<section class="dp-card"><h3>Review</h3><p>'+(due?due+' card'+(due===1?' is':'s are')+' ready to review':'Nothing to review right now')+'</p>'+(due?'<button type="button" class="btn btn-primary" data-page="studymerge">Review now</button>':'')+'</section>'
   +(zh()?'<section class="dp-card"><h3>HSK 3 plan</h3><p>Your path to test day</p><button type="button" class="btn btn-outline" data-action="zp-open">Open the plan</button></section>':'')+'</aside>';
  /* one level at a time (HSK 1, 2, 3, more); English shows everything */
  const sec=u=>(/^h(\d):/.exec(u.cat)||[0,'x'])[1],secs=[...new Set(list.map(sec))],nowU=list.find(u=>u.nodes.some(x=>x.state==='now'));
  const at=zh()?(secs.includes(view)?view:sec(nowU||list[list.length-1])):null;
  const blocks=list.filter(u=>!at||sec(u)===at).flatMap(u=>u.cat!=='h1:start'?[{u,name:u.name,nodes:u.nodes,from:0}]
   :THEMES.map((name,i)=>({u,name,nodes:u.nodes.slice(i*2,i*2+2),from:i*2})).filter(b=>b.nodes.length));
  const speak=zh()&&!!(window.SpeechRecognition||window.webkitSpeechRecognition);
  const what={practice:'practice',review:'unit review',speak:'speaking'};
  let k=0,started=false;
  const html=blocks.map((b,i)=>{
   const items=zh()?trail(b.nodes,speak):b.nodes.map((l,j)=>({kind:'lesson',n:j,words:l.words,state:l.state,done:l.done,total:l.total}));
   const words=b.nodes.reduce((a,x)=>a+x.total,0),done=b.nodes.reduce((a,x)=>a+x.done,0),ahead=started;
   if(b.nodes.some(x=>x.state==='now'))started=true;
   const xs=[],li=items.map((l,j)=>{
    const x=BEND[k++%BEND.length];xs.push(x);
    const n=b.from+l.n,pct=l.kind==='lesson'?Math.round(l.done/l.total*100):0;
    const label=b.name+', '+(l.kind==='lesson'?'lesson '+(n+1)+', '+l.done+' of '+l.total+' words learned':what[l.kind])+(l.state==='now'?', start here':'');
    return '<li class="dp-'+l.state+(ahead?' dp-ahead':'')+'" style="--x:'+x+'px">'
     +(l.state==='now'?'<span class="dp-bubble" aria-hidden="true">START</span>':'')
     +'<span class="dp-ring" style="--p:'+pct+'%"><button type="button" class="dp-node" data-action="dp-go" data-cat="'+b.u.cat+'" data-n="'+(l.kind==='lesson'?n:b.from+l.n)+'" data-kind="'+l.kind+'" data-from="'+b.from+'" data-count="'+b.nodes.length+'" aria-label="'+label+'"'+(l.state==='now'?' aria-current="step"':'')+'>'+icon(l.kind,l.state)+'</button></span></li>';
   }).join('');
   const h=xs.length*ROW,d=xs.map((x,j)=>j?'C'+xs[j-1]+' '+(j*ROW)+' '+x+' '+(j*ROW)+' '+x+' '+(j*ROW+ROW/2):'M'+x+' '+(ROW/2)).join(' ');
   return '<section class="dp-unit dp-u'+(i%5)+'"><div class="dp-banner"><div><h2>'+b.name+'</h2><small><b class="dp-num">'+(i+1)+'</b> '+done+' / '+words+' words</small></div>'
    +'<span class="dp-acts"><button type="button" class="dp-guide" data-action="dp-toc" aria-label="All chapters"><b aria-hidden="true">☰</b> <span>Chapters</span></button>'
    +(i===0&&zh()?'<button type="button" class="dp-guide" data-action="zp-open" aria-label="HSK 3 plan">'+ico('1f5fa',26)+' <span>Plan</span></button>':'')+'</span></div>'
    +'<div class="dp-trail">'+(i%2===0?WordNestPanda.svg('wave','dp-panda'):'')+'<svg class="dp-line" width="200" height="'+h+'" viewBox="-100 0 200 '+h+'" aria-hidden="true"><path d="'+d+'"/></svg><ol>'+li+'</ol></div></section>';
  }).join('');
  const names={1:'HSK 1',2:'HSK 2',3:'HSK 3',4:'More words',x:'Book words'},i=secs.indexOf(at);
  const go=(j,text)=>secs[j]===undefined||!at?'':'<button type="button" class="dp-section" data-action="dp-sec" data-sec="'+secs[j]+'"><small>'+text+'</small><b>'+names[secs[j]]+'</b></button>';
  return '<div class="dp"><div class="dp-main"><div class="dp-top">'+stats+'</div>'+go(i-1,'Back to')+html+go(i+1,'Next section')
   +(nowU?'<button type="button" class="dp-back" data-action="dp-now" aria-label="Go to my lesson" hidden>↑</button>':'')+'</div>'+side+'</div>';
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
  +'.dp-u0{--c:#c2226b}.dp-u1{--c:#b85500}.dp-u2{--c:#0d7f55}.dp-u3{--c:#6b3fc8}.dp-u4{--c:#0d6fa8}'
  +'.dp-unit{margin:0 0 14px;padding:12px 12px 4px;border-radius:26px;background:color-mix(in srgb,var(--c) 9%,transparent)}'
  +'.dp-banner{position:sticky;top:8px;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 6px;padding:12px 18px;border-radius:18px;background:color-mix(in srgb,var(--c) 18%,var(--panel,var(--white)));color:var(--text);box-shadow:0 0 0 12px color-mix(in srgb,var(--c) 9%,var(--bg))}'
  +'.dp-banner h2{margin:0 0 4px;font-size:21px;color:var(--text)}.dp-banner small{font-weight:800;opacity:.85}.dp-num{display:inline-block;min-width:24px;margin-right:6px;padding:1px 7px;border-radius:8px;background:var(--c);color:#fff;text-align:center}'
  +'.dp .dp-guide{flex:none;height:48px;border:0;background:transparent;cursor:pointer}'
  +'.dp-acts{display:flex;flex:none}.dp .dp-guide b{display:block;line-height:1}.dp .dp-guide{width:auto;min-width:56px;padding:0 6px;color:var(--text);font-size:22px}.dp .dp-guide span{font-size:12px;font-weight:800}'
  +'.dp-toc{width:min(520px,94vw);max-height:80vh;padding:0 14px 14px;border:2px solid var(--line);border-radius:22px;background:var(--panel,var(--white));color:var(--text)}.dp-toc::backdrop{background:rgba(0,0,0,.55)}'
  +'.dp-toc-head{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;padding:14px 4px 10px;background:var(--panel,var(--white))}.dp-toc-head h2{margin:0;font-size:20px}.dp-toc-head button{width:44px;height:44px;border:0;background:transparent;color:var(--text);font-size:20px;cursor:pointer}'
  +'.dp-toc>button{display:flex;align-items:center;gap:14px;width:100%;margin:0 0 8px;padding:10px 12px;border:2px solid var(--line);border-radius:16px;background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}.dp-toc>button[aria-current]:not(#x){border-color:var(--c)!important;border-width:3px!important}'
  +'.dp-toc i{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--c);color:#fff;font-style:normal;font-weight:900}.dp-toc b,.dp-toc small{display:block}.dp-toc small{opacity:.75}'
  +'.dp-trail{position:relative;padding-top:30px}.dp-trail ol{position:relative;list-style:none;margin:0;padding:0}'
  +'.dp-line{position:absolute;left:50%;top:30px;margin-left:-100px;overflow:visible}.dp-line path{fill:none;stroke:color-mix(in srgb,var(--c) 26%,transparent);stroke-width:10;stroke-linecap:round}'
  +'.dp-trail li{display:flex;flex-direction:column;align-items:center;justify-content:center;width:max-content;height:'+ROW+'px;margin:0 auto;position:relative;left:var(--x)}'
  +'.dp-ring{display:grid;place-items:center;width:92px;height:92px;border-radius:50%;background:conic-gradient(var(--c) var(--p,0%),transparent 0)}'
  +'.dp .dp-node{display:grid;place-items:center;width:72px;height:66px;border:0;border-radius:50%!important;background:var(--c);color:#fff;cursor:pointer;box-shadow:0 7px 0 color-mix(in srgb,var(--c),#000 32%),inset 0 4px 0 rgba(255,255,255,.28);transition:transform .08s,box-shadow .08s}'
  +'.dp .dp-node:active{transform:translateY(5px);box-shadow:0 2px 0 color-mix(in srgb,var(--c),#000 32%)}'
  +'.dp .dp-open .dp-node,.dp .dp-ahead .dp-node{background:color-mix(in srgb,var(--muted) 34%,var(--panel,var(--white)));color:var(--muted);box-shadow:0 7px 0 color-mix(in srgb,var(--muted) 48%,var(--panel,var(--white)))}'
  +'.dp .dp-ahead:first-child .dp-node{background:var(--c);color:#fff;box-shadow:0 7px 0 color-mix(in srgb,var(--c),#000 32%)}'
  +'.dp .dp-done .dp-node{background:#ffc800;color:#7a4b00;box-shadow:0 7px 0 #c79500,inset 0 4px 0 rgba(255,255,255,.4)}'
  +'.dp-bubble{position:absolute;z-index:2;bottom:calc(50% + 40px);padding:5px 12px;border:2px solid var(--c);border-radius:10px;background:var(--panel,var(--white));color:var(--c);font-weight:900;font-size:13px;white-space:nowrap;animation:dp-hop 1.4s ease-in-out infinite}'
  +':root[data-theme="dark"] .dp-bubble{color:color-mix(in srgb,var(--c) 60%,#fff)}@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .dp-bubble{color:color-mix(in srgb,var(--c) 60%,#fff)}}'
  +'@keyframes dp-hop{50%{transform:translateY(-6px)}}@media(prefers-reduced-motion:reduce){.dp-bubble{animation:none}}'
  +'.dp .dp-section{display:flex;flex-direction:column;align-items:center;width:100%;margin:6px 0 16px;padding:12px;border:2px solid var(--line);border-bottom-width:5px;border-radius:18px;background:transparent;color:var(--text);font:inherit;cursor:pointer}.dp-section small{opacity:.75}.dp-section b{font-size:19px}'
  +'.dp .dp-back{position:sticky;bottom:92px;z-index:6;display:block;width:48px;height:48px;margin:0 auto 0 0;border:2px solid var(--line);border-bottom-width:5px;border-radius:50%;background:var(--panel,var(--white));color:var(--text);font-size:22px;font-weight:900;cursor:pointer}'
  +'.dp .dp-back[hidden]{display:none}.dp-panda{position:absolute;width:96px;height:115px;top:40px;right:4%;pointer-events:none}'
  +'@media(max-width:520px){.dp .dp-guide span{display:none}.dp-panda{width:70px;height:84px;right:0}}';
 document.head.appendChild(css);
 /* table of contents: every chapter with its progress; tap one to play its next lesson (the first one again when all are done) */
 function chapters(){
  const a=L(),list=units(a.words(),a.seen(),a.names(),a.size),now=list.findIndex(u=>u.nodes.some(n=>n.state==='now'));
  const d=document.createElement('dialog');d.className='dp-toc';d.setAttribute('aria-label','Chapters');
  d.innerHTML='<div class="dp-toc-head"><h2>Chapters</h2><button type="button" data-x aria-label="Close">✕</button></div>'
   +list.map((u,i)=>'<button type="button" class="dp-u'+(i%4)+'" data-n="'+i+'"'+(i===now?' aria-current="step"':'')+'><i>'+(u.done>=u.total?'★':i+1)+'</i><span><b>'+u.name+'</b><small>'+u.done+' / '+u.total+' words</small></span></button>').join('');
  d.onclick=e=>{const b=e.target.closest('button');if(!b&&e.target!==d)return;      // a tap outside the list closes it
   d.close();const u=b&&b.dataset.n&&list[+b.dataset.n];if(!u)return;
   view=(/^h(\d):/.exec(u.cat)||[0,'x'])[1];
   const j=Math.max(0,u.nodes.findIndex(n=>n.state!=='done'));last=[u.cat,String(j)];a.play(u.nodes[j]);window.scrollTo({top:0,behavior:'instant'});};
  d.onclose=()=>d.remove();document.body.appendChild(d);d.showModal();
  const cur=d.querySelector('[aria-current]');if(cur)cur.scrollIntoView({block:'center'});
 }
 let last=null;
 const baseHandle=handleAction;
 handleAction=function(el){
  if(el.dataset.action==='dp-toc')return chapters();
  if(el.dataset.action==='dp-sec'){view=el.dataset.sec;render();window.scrollTo({top:0,behavior:'instant'});return;}
  if(el.dataset.action==='dp-now'){view=null;render();const b=document.querySelector('.dp-now');if(b)b.scrollIntoView({block:'center'});return;}
  if(el.dataset.action==='dp-go'){
   const a=L(),u=units(a.words(),a.seen(),a.names(),a.size).find(x=>x.cat===el.dataset.cat),l=u&&u.nodes[+el.dataset.n];
   const d=el.dataset,mine=u&&u.nodes.slice(+d.from,+d.from+(+d.count)),kind=d.kind||'lesson';
   const item=kind==='lesson'?l:mine&&trail(u.nodes.slice(+d.from,+d.from+(+d.count)),true).find(x=>x.kind===kind&&+d.from+x.n===+d.n);
   if(item){last=[el.dataset.cat,el.dataset.n,kind];a.play(kind==='lesson'?item:{words:some(item.words,kind==='speak'?8:5),kind});window.scrollTo({top:0,behavior:'instant'});}
   return;
  }
  if(ZG&&el.dataset.action==='zg-menu'&&ZG.state.back){ZG.state.back=false;ZG.state.mode='';ui.page='home';render();
   const b=last&&[...document.querySelectorAll('[data-action="dp-go"]')].find(x=>x.dataset.cat===last[0]&&x.dataset.n===last[1]&&(x.dataset.kind||'lesson')===(last[2]||'lesson'));
   if(b)b.scrollIntoView({block:'center',behavior:'instant'});else window.scrollTo({top:0,behavior:'instant'});return;}
  return baseHandle(el);
 };
 /* the arrow back to the current lesson shows only when that lesson is off the screen */
 addEventListener('scroll',()=>{const b=document.querySelector('.dp-back'),n=document.querySelector('.dp-now');if(!b)return;const r=n&&n.getBoundingClientRect();b.hidden=!!r&&r.bottom>0&&r.top<innerHeight;},{passive:true});
 /* Enter on the path starts the lesson marked START */
 document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.ctrlKey||e.metaKey||e.altKey||ui.page!=='home'||/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test((e.target||{}).tagName))return;
  const b=document.querySelector('.dp-now .dp-node');if(b){e.preventDefault();b.click();}
 });
 if(ui.page==='home')render();
})();
