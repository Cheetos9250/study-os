/* Language OS (Chinese and English): Today as a timeline, one chapter at a time (owner, 24 Dec 2026; before that a winding path):
   how far the level is, the chapter's name, then its lessons on a line. The first unfinished lesson is the open card.
   Tap a lesson to play it; nothing is locked. Reads the study progress that already exists; only the place in a half-done lesson is saved (wordnest-resume.js). */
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
 /* the first 40 words are shown as four small themes of two lessons each */
 const THEMES=['Hello, how are you?','Family and drinks','Food, friends, things','Names and study'];
 /* the chapters shown one at a time: every unit, the first one as its themes */
 const chaptersOf=list=>list.flatMap(u=>u.cat!=='h1:start'?[{key:u.cat+'/0',cat:u.cat,name:u.name,nodes:u.nodes,from:0}]
  :THEMES.map((name,i)=>({key:u.cat+'/'+i*2,cat:u.cat,name,nodes:u.nodes.slice(i*2,i*2+2),from:i*2})).filter(b=>b.nodes.length));
 /* a long chapter keeps only the steps around the current one open: [earlier, shown, later]. A finished chapter shows everything. */
 function around(items){
  const now=items.findIndex(x=>x.kind==='lesson'&&x.state!=='done');
  if(now<0)return [[],items,[]];
  const from=now>3?now-1:0,to=items.length>now+8?now+6:items.length;
  return [items.slice(0,from),items.slice(from,to),items.slice(to)];
 }
 if(typeof module==='object'&&module.exports){module.exports={units,SIZE,xpOf,xpTotal,quests,order,CORE,trail,chaptersOf,around};return;}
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
  zh:{size:5,flag:'<b>中文</b>',words:zhWords,seen:()=>ZG.seen(),names:zhNames,
   deck:()=>typeof uDeck==='function'&&USTATE.ready?uDeck('zh'):null,
   play(l,old){const mine=last;ZG.ready().then(()=>{if(old)ZG.resume(old);else{ZG.state.miss=false;ZG.state.known=known(l.words);if(l.kind==='speak')ZG.start('speak',l.words);else ZG.start('mix',l.words);ZG.state.known=null;}if(!ZG.state.mode)return;ZG.state.back=true;ZG.state.hold=true;ZG.state.path=mine;ui.page='zhgames';render();window.scrollTo({top:0,behavior:'instant'});});}},
  en:{flag:'<b>English</b>',words:()=>allWords().map(w=>({cat:w.category,mid:w.id,hz:w.en})),seen:()=>Object.fromEntries(allWords().filter(w=>progressFor(w.id).seen).map(w=>[w.id,1])),
   names:()=>Object.fromEntries(topics().map(c=>[c.id,c.name])),deck:()=>typeof uDeck==='function'&&USTATE.ready?uDeck('eng'):null,
   play(l,old){openLesson(l.words[0].cat,l.words.map(w=>w.mid),true);if(old){Object.assign(ui.learn,old,{t0:Date.now()-old.t0});showQuestion();}ui.learn.path=last;}}
 };
 const L=()=>zh()?A.zh:A.en;
 /* a lesson left half way: which step it is, and its state kept after every tap from the first answer on. The time away does not count. */
 const R=window.WordNestResume,langNow=()=>zh()?'zh':'en',idOf=(cat,n,kind)=>[cat,n,kind].join('|'),midsOf=l=>l.kind==='lesson'||!l.kind?l.words.map(w=>w.mid).join():'';
 const half=(cat,n,l)=>R.load(langNow(),idOf(cat,n,l.kind||'lesson'),midsOf(l));
 function keep(){
  const s=zh()?ZG.state:ui.learn,p=s&&s.path;if(!p)return;
  if(zh()?!s.hold:s.done){R.clear(langNow());s.path=null;return;}
  if(zh()?s.i||s.answer!==null:s.index||s.stage)R.save(langNow(),p.id,p.words,Object.assign({},s,{t0:Date.now()-s.t0,path:null,known:null}));
 }
 let view=null;                                        // the chapter shown, when the learner chose one
 const PATHS={lesson:'M2 9l10-5 10 5-10 5zM6 12v4c3 3 9 3 12 0v-4',practice:'M3 9v6M7 6v12M17 6v12M21 9v6M7 12h10',review:'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 4 5M17 6h3c0 3-1 5-4 5M12 14v4M8 20h8',streak:'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9z',xp:'M13 3L6 13h5l-1 8 7-10h-5z',speak:'M12 4a3 3 0 0 1 3 3v4a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v3',done:'M5 13l4 4 10-11'};
 const icon=(kind,state)=>'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+PATHS[state==='done'?'done':kind]+'"/></svg>';
 const NAMES={1:'HSK 1',2:'HSK 2',3:'HSK 3',4:'More words',x:'Book words'},levelOf=cat=>(/^h(\d):/.exec(cat)||[0,'x'])[1];
 const isNow=b=>b.nodes.some(x=>x.state==='now');
 const textOf=w=>'<span'+(zh()?' lang="zh"':'')+'>'+String(w.hz).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))+'</span>';
  homeHTML=function(){
  const a=L(),words=a.words();
  if(!words.length)return '<div class="dp"><div class="dp-main"><p class="subheading">Loading your path…</p></div></div>';          // cards still loading
  const list=units(words,a.seen(),a.names(),a.size);
  const done=dayData().answered,goal=Math.max(1,Number(data.settings.goal)||10),deck=a.deck();
  const due=deck?uStats(deck).due:0;
  const stats='<div class="dp-stats"><span class="dp-chip">'+a.flag+'</span>'
   +'<button type="button" class="dp-chip" data-page="progress" aria-label="Streak '+streakCount()+' days">'+icon('streak')+' <b>'+streakCount()+'</b></button>'
   +'<span class="dp-chip" aria-label="'+xpTotal(data.days)+' XP in total">'+icon('xp')+' <b>'+xpTotal(data.days)+'</b></span>'
   +'<span class="dp-chip dp-goal" style="--p:'+Math.min(100,done/goal*100)+'%" aria-label="Today '+Math.min(done,goal)+' of '+goal+'"><i></i><b>'+Math.min(done,goal)+'/'+goal+'</b></span>'
   +(due?'<button type="button" class="dp-chip dp-due" data-page="studymerge">↻ <b>'+due+'</b> due</button>':'')+'</div>';
  const pct=Math.min(100,Math.round(done/goal*100));
  const side='<aside class="dp-side">'+stats
   +'<section class="dp-card"><h3>Daily goal</h3><p>Answer '+goal+' words today</p><div class="dp-meter" role="progressbar" aria-label="Daily goal" aria-valuemin="0" aria-valuemax="'+goal+'" aria-valuenow="'+Math.min(done,goal)+'"><i style="width:'+pct+'%"></i><b>'+Math.min(done,goal)+' / '+goal+'</b></div></section>'
   +'<section class="dp-card"><h3>Daily quests</h3>'+quests(dayData()).map(q=>'<div class="dp-q'+(q.done?' dp-qd':'')+'"><p>'+(q.done?'✓ ':'')+q.text+'</p><div class="dp-meter dp-qm" role="progressbar" aria-label="'+q.text.replace(/<[^>]*>|"/g,'')+'" aria-valuemin="0" aria-valuemax="'+q.goal+'" aria-valuenow="'+q.n+'"><i style="width:'+Math.round(q.n/q.goal*100)+'%"></i><b>'+q.n+' / '+q.goal+'</b></div></div>').join('')+'</section>'
   +'<section class="dp-card"><h3>Review</h3><p>'+(due?due+' card'+(due===1?' is':'s are')+' ready to review':'Nothing to review right now')+'</p>'+(due?'<button type="button" class="btn btn-primary" data-page="studymerge">Review now</button>':'')+'</section>'
   +(zh()?'<section class="dp-card"><h3>HSK 3 plan</h3><p>Your path to test day</p><button type="button" class="btn btn-outline" data-action="zp-open">Open the plan</button></section>':'')+'</aside>';
  const all=chaptersOf(list),nowAt=all.findIndex(isNow),picked=all.findIndex(b=>b.key===view),i=picked>=0?picked:nowAt>=0?nowAt:all.length-1,b=all[i],next=all[i+1];
  const level=zh()?levelOf(b.cat):null,mine=level?list.filter(u=>levelOf(u.cat)===level):list,sum=k=>mine.reduce((n,u)=>n+u[k],0),part=Math.floor(sum('done')/sum('total')*100);
  const speak=zh()&&!!(window.SpeechRecognition||window.webkitSpeechRecognition);
  const items=zh()?trail(b.nodes,speak):b.nodes.map((l,j)=>({kind:'lesson',n:j,words:l.words,state:l.state,done:l.done,total:l.total}));
  const cur=items.find(x=>x.kind==='lesson'&&x.state!=='done'),[early,shown,late]=around(items);
  const row=l=>{
   const n=b.from+l.n,on=l===cur,old=on&&half(b.cat,n,l),at=old&&(zh()?[old.i,old.items.length]:[old.index*3+old.stage,old.ids.length*3]);
   const name={practice:'Practice',review:'Chapter review',speak:'Speaking'}[l.kind]||'Lesson '+(n+1);
   const info=l.kind==='lesson'?l.words.map(textOf).join(' · '):l.kind==='practice'?'Words of lessons '+n+' and '+(n+1):l.kind==='review'?'5 words of this chapter':'Say words of this chapter';
   return '<li class="dp-'+(on?'now':l.state==='done'?'done':'open')+' dp-k-'+l.kind+'"><button type="button" class="dp-node" data-action="dp-go" data-cat="'+b.cat+'" data-n="'+n+'" data-kind="'+l.kind+'" data-from="'+b.from+'" data-count="'+b.nodes.length+'"'+(on?' aria-current="step"':'')+'>'
    +'<span class="dp-dot">'+icon(l.kind,l.state)+'</span><span class="dp-txt"><b>'+name+(l.state==='done'?'<span class="dp-sr">, done</span>':'')+'</b><small>'+info+'</small>'
    +(on?(l.done?'<small>'+l.done+' of '+l.total+' words learned</small>':'')+(old?'<small>Question '+(at[0]+1)+' of '+at[1]+'</small>':'')+'<span class="dp-start">'+(l.done||old?'Continue':'Start')+'</span>':'')+'</span></button></li>';
  };
  const rows=l=>'<ol>'+l.map(row).join('')+'</ol>',fold=(l,text)=>l.length?'<details><summary>'+l.length+' '+text+(l.length>1?' steps':' step')+'</summary>'+rows(l)+'</details>':'';
  const lessons=b.nodes.filter(x=>x.state==='done').length;
  return '<div class="dp"><div class="dp-main"><div class="dp-top">'+stats+'</div>'
   +'<div class="dp-level"><p><b>'+(level?NAMES[level]:'All words')+'</b><span>'+part+'% done</span></p><div class="dp-lbar" role="progressbar" aria-label="'+(level?NAMES[level]:'All words')+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+part+'"><i style="width:'+part+'%"></i></div></div>'
   +'<div class="dp-head"><div><h1>'+b.name.replace(/^HSK \d · |^More words · /,'')+'</h1><p>'+lessons+' of '+b.nodes.length+(b.nodes.length===1?' lesson':' lessons')+' done</p></div><button type="button" class="dp-guide" data-action="dp-toc">Chapters</button></div>'
   +'<div class="dp-line">'+fold(early,'earlier')+rows(shown)+fold(late,'more')+'</div>'
   +(next?'<button type="button" class="dp-section" data-action="dp-sec" data-sec="'+next.key+'"><small>Next chapter</small><b>'+next.name+'</b></button>':'')
   +(nowAt>=0&&nowAt!==i?'<button type="button" class="dp-section" data-action="dp-now"><b>Back to my lesson</b></button>':'')+'</div>'+side+'</div>';
 };
 const css=document.createElement('style');
 css.textContent='.dp-main{max-width:620px;margin:0 auto}.dp-side{display:none}'
  +'@media(min-width:1100px){.dp{display:grid;grid-template-columns:minmax(0,620px) 340px;gap:44px;justify-content:center;align-items:start}.dp-main{margin:0;width:100%}.dp-top{display:none}.dp-side{display:block;position:sticky;top:20px}.dp-side .dp-stats{justify-content:space-between;gap:6px;margin:0 0 18px}.dp-side .dp-chip{padding:0 10px}}'
  +'.dp-card{margin:0 0 20px;padding:0 0 20px;border-bottom:1px solid var(--line)}.dp-card:last-child{border:0}.dp-card h3{margin:0 0 6px;font-size:15px;font-weight:600;color:var(--muted)}.dp-card p{margin:0 0 12px;color:var(--text)}'
  /* the count sits at the end of the text line, the thin bar under it */
  +'.dp-meter{position:relative;height:6px;border-radius:99px;background:var(--panel-2)}.dp-meter i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:var(--a10)}.dp-meter b{position:absolute;right:0;bottom:14px;font-size:14px;font-weight:600}'
  +'.dp-q{margin:0 0 16px}.dp-q p{margin:0 0 8px}.dp-qd p{color:var(--ok-t)}'
  +'.dp-stats{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:2px 0 14px}'
  +'.dp .dp-chip{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;border:1px solid var(--line);border-radius:var(--r-s);background:var(--panel);color:var(--text);font:inherit;font-size:15px;font-weight:600}.dp-chip svg{width:18px;height:18px;color:var(--muted)}'
  +'.dp button.dp-chip{cursor:pointer}'
  +'.dp-goal i{width:18px;height:18px;border-radius:50%;background:conic-gradient(var(--a10) var(--p),var(--panel-2) 0)}'
  +'.dp-level p{display:flex;justify-content:space-between;margin:0 0 8px;font-size:16px}.dp-level p span{color:var(--muted)}.dp-lbar{height:6px;border-radius:10px;background:var(--panel-2);overflow:hidden}.dp-lbar i{display:block;height:100%;border-radius:10px;background:var(--a10)}'
  +'.dp-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin:26px 0 18px}.dp-head h1{margin:0;font-size:28px;line-height:1.25}.dp-head p{margin:4px 0 0;color:var(--muted);font-size:16px}'
  +'.dp .dp-guide{flex:none;min-height:46px;padding:0 14px;border:1px solid var(--line);border-radius:var(--r-s);background:var(--panel);color:var(--text);font:inherit;font-weight:600;cursor:pointer}'
  +'.dp-toc{width:min(520px,94vw);max-height:80vh;padding:0 14px 14px;border:1px solid var(--line);border-radius:var(--r);background:var(--panel);color:var(--text)}.dp-toc::backdrop{background:rgba(0,0,0,.55)}'
  +'.dp-toc-head{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;padding:14px 4px 10px;background:var(--panel,var(--white))}.dp-toc-head h2{margin:0;font-size:20px}.dp-toc-head button{width:44px;height:44px;border:0;background:transparent;color:var(--text);font-size:20px;cursor:pointer}'
  +'.dp-toc>button{display:flex;align-items:center;gap:14px;width:100%;margin:0 0 8px;padding:10px 12px;border:1px solid var(--line);border-radius:var(--r);background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}.dp-toc>button[aria-current]:not(#x){border-color:var(--a10)!important;border-width:2px!important}.dp-toc h3{margin:14px 4px 8px;font-size:15px;color:var(--muted)}'
  +'.dp-toc i{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--panel-2);color:var(--text);font-style:normal;font-weight:600}.dp-toc .ok i{background:color-mix(in srgb,var(--ok) 16%,transparent);color:var(--ok-t)}.dp-toc b,.dp-toc small{display:block}.dp-toc small{color:var(--muted)}'
  +'.dp-line ol{list-style:none;margin:0;padding:0}.dp-line li{position:relative;padding-bottom:8px}.dp-line li::before{content:"";position:absolute;left:25px;top:30px;bottom:-14px;width:3px;background:var(--line-strong,#8884)}.dp-line li.dp-done::before{background:var(--ok)}.dp-line>:last-child>li:last-child::before,.dp-line details li:last-child::before{display:none}'
  +'.dp .dp-node{position:relative;display:flex;align-items:flex-start;gap:16px;width:100%;padding:0;border:0;background:transparent;color:var(--text);font:inherit;text-align:left;cursor:pointer}'
  +'.dp-dot{flex:none;display:grid;place-items:center;width:53px;height:53px;border-radius:50%;background:var(--panel-2);color:var(--muted);box-shadow:0 0 0 4px var(--bg)}.dp-done .dp-dot{background:color-mix(in srgb,var(--ok) 16%,var(--bg));color:var(--ok-t)}.dp-now .dp-dot{background:var(--a10);color:var(--a10-ink)}'
  +'.dp-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding:5px 0}.dp-txt b{font-size:17px;line-height:1.35}.dp-txt small{font-size:15px;line-height:1.5;color:var(--muted)}'
  +'.dp-now .dp-txt{padding:14px 16px 16px;border:1px solid var(--line);border-radius:var(--r);background:var(--panel)}.dp-start{display:grid;place-items:center;min-height:44px;margin-top:10px;border-radius:var(--r-s);background:var(--a10);color:var(--a10-ink);font-size:16px;font-weight:600}'
  +'.dp-line details{margin:0 0 10px}.dp-line summary{display:flex;align-items:center;min-height:44px;padding:0 14px;border-radius:var(--r-s);background:var(--panel-2);font-weight:600;cursor:pointer}.dp-line details[open] summary{margin-bottom:12px}.dp-line summary::before{content:"›";margin-right:10px;font-size:20px}.dp-line details[open] summary::before{transform:rotate(90deg)}.dp-line summary::-webkit-details-marker{display:none}'
  +'.dp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}'
  +'.dp .dp-section{display:flex;flex-direction:column;align-items:center;width:100%;margin:6px 0 16px;padding:12px;border:1px solid var(--line);border-radius:var(--r);background:var(--panel);color:var(--text);font:inherit;cursor:pointer}.dp-section small{color:var(--muted)}.dp-section b{font-size:17px;font-weight:600}.dp-line+.dp-section{margin-top:14px}'
  +'@media(max-width:520px){.dp-head h1{font-size:24px}}';
 document.head.appendChild(css);
 /* every chapter with its progress, by level; tap one to see its lessons */
 function chapters(){
  const a=L(),list=chaptersOf(units(a.words(),a.seen(),a.names(),a.size));let level='';
  const d=document.createElement('dialog');d.className='dp-toc';d.setAttribute('aria-label','Chapters');
  d.innerHTML='<div class="dp-toc-head"><h2>Chapters</h2><button type="button" data-x aria-label="Close">✕</button></div>'
   +list.map((b,i)=>{const n=b.nodes.reduce((s,x)=>s+x.total,0),done=b.nodes.reduce((s,x)=>s+x.done,0),lv=zh()?NAMES[levelOf(b.cat)]:'',head=lv!==level?'<h3>'+(level=lv)+'</h3>':'';
    return head+'<button type="button" data-key="'+b.key+'"'+(done>=n?' class="ok"':'')+(isNow(b)?' aria-current="step"':'')+'><i>'+(done>=n?'✓':i+1)+'</i><span><b>'+b.name.replace(/^HSK \d · |^More words · /,'')+'</b><small>'+done+' / '+n+' words</small></span></button>';}).join('');
  d.onclick=e=>{const b=e.target.closest('button');if(!b&&e.target!==d)return;      // a tap outside the list closes it
   d.close();if(b&&b.dataset.key){view=b.dataset.key;render();window.scrollTo({top:0,behavior:'instant'});}};
  d.onclose=()=>d.remove();document.body.appendChild(d);d.showModal();
  const cur=d.querySelector('[aria-current]');if(cur)cur.scrollIntoView({block:'center'});
 }
 let last=null;
 const baseHandle=handleAction;
 handleAction=function(el){
  if(el.dataset.action==='dp-toc')return chapters();
  if(el.dataset.action==='dp-sec'){view=el.dataset.sec;render();window.scrollTo({top:0,behavior:'instant'});return;}
  if(el.dataset.action==='dp-now'){view=null;render();window.scrollTo({top:0,behavior:'instant'});return;}
  if(el.dataset.action==='dp-go'){
   const a=L(),u=units(a.words(),a.seen(),a.names(),a.size).find(x=>x.cat===el.dataset.cat),l=u&&u.nodes[+el.dataset.n];
   const d=el.dataset,mine=u&&u.nodes.slice(+d.from,+d.from+(+d.count)),kind=d.kind||'lesson';
   const item=kind==='lesson'?l:mine&&trail(u.nodes.slice(+d.from,+d.from+(+d.count)),true).find(x=>x.kind===kind&&+d.from+x.n===+d.n);
   if(item){const old=half(d.cat,d.n,item);last=[el.dataset.cat,el.dataset.n,kind];last.id=idOf(d.cat,d.n,kind);last.words=midsOf(item);a.play(kind==='lesson'?item:{words:some(item.words,kind==='speak'?8:5),kind},old);window.scrollTo({top:0,behavior:'instant'});}
   return;
  }
  const zhBack=ZG&&el.dataset.action==='zg-menu'&&ZG.state.back;
  if(zhBack||el.dataset.action==='exit-learn'&&ui.learn&&ui.learn.back){keep();if(zhBack){ZG.state.back=false;ZG.state.mode='';ZG.state.path=null;}ui.learn=null;ui.page='home';render();
   const b=last&&[...document.querySelectorAll('[data-action="dp-go"]')].find(x=>x.dataset.cat===last[0]&&x.dataset.n===last[1]&&(x.dataset.kind||'lesson')===(last[2]||'lesson'));
   if(b&&b.getClientRects().length)b.scrollIntoView({block:'center',behavior:'instant'});else window.scrollTo({top:0,behavior:'instant'});return;}
  const done=baseHandle(el);keep();return done;
 };
 /* a typed or spoken answer comes without a tap: kept when the app goes to the background */
 document.addEventListener('visibilitychange',()=>{if(document.hidden)keep();});
 /* Enter on the path starts the lesson of the open card */
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.key!=='Enter'||e.ctrlKey||e.metaKey||e.altKey||ui.page!=='home'||/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test((e.target||{}).tagName))return;
  const b=document.querySelector('.dp-now .dp-node');if(b){e.preventDefault();b.click();}
 });
 if(ui.page==='home')render();
})();
