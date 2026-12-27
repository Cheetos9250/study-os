/* The accounting textbook as a study deck (owner, 27 Dec 2026: "professional slides I can really study from").
   split(): the `sum` rows of one chapter in, a list of slides out: chapter cover, then per section an idea slide,
   explanations, a drawing, worked examples that open one step at a time, and a check question; then a chapter summary.
   Every card, example, table and row is on a slide. html(slide, k): one slide with k steps open; what is still closed is
   not in the HTML, so Read aloud cannot say it. Pure: no storage.
   Fields used here and ignored by the full page (field list: docs/agents-reference.md, subjects/textbook.html):
   key, flow, photo, cover, viz, prob, late, chk. Photographs: assets/photos/<name>.webp (CC0, see assets/photos/CREDITS.md). */
(function(root,factory){
 'use strict';const api=factory(typeof require==='function'?require('./study-lesson.js'):root.StudyLesson);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.StudySlides=api;
})(typeof window!=='undefined'?window:null,function(Lesson){
 'use strict';
 const ans=Lesson.ans,esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
 const len=c=>c.items.reduce((n,i)=>n+i[1].length+(i[0]==='li'?25:0),0),lines=e=>e.split('\n').length;
 const calc=/[=×÷→]/;
 /* what a closed step may show: its first line when that is only the question, else the bold words, else the sum without its answer */
 function prompt(e){
  const l=e.split('\n'),b=/^\*\*(.+?)\*\*/.exec(l[0]);
  if(b)return l.length>1&&!calc.test(l[0].slice(b[0].length))?l[0]:b[0];
  if(/^(Dr|Cr) /.test(l[0]))return '**What is the journal entry?**';
  return l[0].split(/ = | → /)[0]+' = ?';
 }
 const results=e=>(e.match(/==(.+?)==/g)||[]).join(' · ');
 const ROOM=13;                                           // lines of steps that fit beside the question on an iPad
 function problem(s,p){
  const given=(p.g||[]).map(g=>typeof g==='number'?s.ex[g]:/^c\d+$/.test(g)?{card:s.cards[+g.slice(1)]}:/^t\d+$/.test(g)?{table:s.tables[+g.slice(1)]}:g);
  const steps=p.s.map(x=>Array.isArray(x)?{ask:x[1],e:s.ex[x[0]]}:{ask:prompt(s.ex[x]),e:s.ex[x]}),pages=[[]];let room=ROOM;
  steps.forEach(st=>{const n=lines(st.e)+1;if(n>room&&pages[pages.length-1].length){pages.push([]);room=ROOM;}pages[pages.length-1].push(st);room-=n;});
  let done=[];
  return pages.map((steps,i)=>{const o={type:'prob',t:p.t,given,done:done.slice(),steps,part:pages.length>1?[i+1,pages.length]:null,open:steps.length};
   done=done.concat(steps.filter(x=>results(x.e)).map(x=>[(/^\*\*(.+?)\*\*/.exec(x.e)||[0,x.ask])[1].replace(/\*\*/g,''),results(x.e)]));return o;});
 }
 /* the takeaway already names every step of the flow: do not say it twice */
 const words=x=>String(x).toLowerCase().match(/[a-z0-9]+/g)||[],said=s=>{const k=new Set(words(s.key));return s.flow.every((x,i)=>i%2||words(x).every(w=>k.has(w)));};
 function split(sections,title){
  const out=[{type:'cover',sec:-1,title,photo:(sections[0]||{}).cover,list:sections.map(s=>s.h)}];
  sections.forEach((s,sec)=>{
   const add=o=>out.push(Object.assign({sec,h:s.h,open:0},o)),used=new Set((s.prob||[]).flatMap(p=>(p.g||[]).filter(g=>/^[ct]\d+$/.test(g)))),viz=s.viz||[];
   if(s.key)add({type:'idea',key:s.key,flow:s.flow&&!said(s)?s.flow:null,photo:s.photo});
   let last=null;(s.cards||[]).forEach((c,i)=>{if(used.has('c'+i))return;
    if(last&&last.cards.length<2&&len(last.cards[0])+len(c)<=560)last.cards.push(c);else{last={type:'cards',cards:[c]};add(last);last=out[out.length-1];}});
   viz.filter(v=>!v.post).forEach(v=>add({type:'viz',v}));
   if(s.rows)add({type:'table',rows:s.rows,head:s.head});
   const tables=()=>(s.tables||[]).forEach((t,i)=>{if(!used.has('t'+i))add({type:'table',t});});
   if(!s.late)tables();                                   // late: 1 = the tables show the answers of the examples
   if(s.cards)(s.prob||[]).forEach(p=>problem(s,p).forEach(add));
   else if(s.ex)add({type:'drill',ex:s.ex,open:1});
   if(s.late)tables();
   viz.filter(v=>v.post).forEach(v=>add({type:'viz',v}));
   if(s.tip)out[out.length-1].tip=s.tip;
   if(s.chk)add({type:'check',c:s.chk});
  });
  const main=sections.map((s,i)=>[s,i]).filter(x=>x[0].key);
  out.push({type:'end',sec:sections.length,title,keys:main.map(x=>[x[0].h,x[0].key,x[1]]),open:0});
  return out;
 }

 /* drawings: HTML and CSS, so the words keep their size on a phone */
 const fmt=n=>(n<0?'−':'')+Math.abs(n).toLocaleString('en-US',{maximumFractionDigits:2});
 function top(max){const p=Math.pow(10,Math.floor(Math.log10(max)));return [1,1.5,2,3,4,5,6,8,10].map(x=>x*p).find(x=>x>=max);}
 const legend=v=>v.s.length<2?'':'<div class="vz-leg">'+v.s.map((s,i)=>'<span><i class="s'+i+'"></i>'+esc(s[0])+'</span>').join('')+'</div>';
 const DRAW={
  /* {k:'line'|'bar', x:[labels], s:[[name,[values]]], y:unit, lo: where the axis starts (lines only, say it in y)} */
  plot(v){
   const lo=v.lo||0,max=lo+top(Math.max(...v.s.flatMap(s=>s[1]))-lo),pc=y=>(y-lo)/(max-lo)*100,n=v.x.length,few=n*v.s.length<=8,at=i=>(i+.5)/n*100;
   let h=legend(v)+'<div class="vz-plot"><div class="vz-grid">'+[1,.75,.5,.25,0].map(g=>'<span style="bottom:'+g*100+'%"><b>'+fmt(lo+(max-lo)*g)+'</b></span>').join('')+'</div>';
   if(v.k==='line')h+='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+v.s.map((s,j)=>'<polyline class="s'+j+'" points="'+s[1].map((y,i)=>at(i)+','+(100-pc(y))).join(' ')+'"/>').join('')+'</svg>';
   h+='<div class="vz-cols">'+v.x.map((x,i)=>'<div class="vz-col" tabindex="0">'+(v.k==='line'
     ?v.s.map((s,j)=>'<i class="dot s'+j+'" style="bottom:'+pc(s[1][i])+'%"></i>').join('')
     :'<div class="vz-bars">'+v.s.map((s,j)=>'<i class="s'+j+'" style="height:'+pc(s[1][i])+'%">'+(few?'<b>'+fmt(s[1][i])+'</b>':'')+'</i>').join('')+'</div>')
    +'<div class="vz-tip"><b>'+esc(x)+'</b>'+v.s.map((s,j)=>'<span><i class="s'+j+'"></i>'+esc(s[0])+' '+fmt(s[1][i])+'</span>').join('')+'</div><u>'+esc(x)+'</u></div>').join('')+'</div></div>';
   return h+(v.y?'<div class="vz-note">'+esc(v.y)+'</div>':'');
  },
  /* {k:'fall', r:[[label, +/−amount] | [label, total, 1]]}: how one amount becomes another */
  fall(v){
   let run=0;const r=v.r.map(x=>{const a=x[2]?0:run,b=x[2]?x[1]:run+x[1];run=b;return [x[0],Math.min(a,b),Math.max(a,b),x[1],x[2]];});
   const lo=Math.min(0,...r.map(x=>x[1])),max=Math.max(...r.map(x=>x[2]))-lo;
   return '<div class="vz-fall">'+r.map(x=>'<div class="'+(x[4]?'tot':x[3]<0?'neg':'pos')+'"><span>'+ans(x[0])+'</span><em><i style="left:'+(x[1]-lo)/max*100+'%;width:'+Math.max(.4,(x[2]-x[1])/max*100)+'%"></i></em><b>'+fmt(x[3])+'</b></div>').join('')+'</div>';
  },
  /* {k:'t', a:[{n:account, d:[[label,amount]], c:[…], b:['d'|'c',label,amount]}]}: T-accounts */
  t(v){
   const side=(l,b,on)=>'<div>'+(l||[]).map(x=>'<p><span>'+esc(x[0])+'</span><b>'+fmt(x[1])+'</b></p>').join('')+'</div>'+'';
   return '<div class="vz-t">'+v.a.map(a=>'<section><h3>'+esc(a.n)+'</h3><div class="tb">'+side(a.d)+side(a.c)+'</div>'+(a.b?'<div class="tb bal"><div>'+(a.b[0]==='d'?'<p><span>'+esc(a.b[1])+'</span><b>'+fmt(a.b[2])+'</b></p>':'')+'</div><div>'+(a.b[0]==='c'?'<p><span>'+esc(a.b[1])+'</span><b>'+fmt(a.b[2])+'</b></p>':'')+'</div></div>':'')+'</section>').join('')+'</div>';
  },
  /* {k:'xy', x:[from,to], y:[from,to], s:[[name,[a,b,c]]] = y = ax² + bx + c, p:[[x,y,label]]}: a graph */
  xy(v){
   const [x0,x1]=v.x,[y0,y1]=v.y,X=x=>(x-x0)/(x1-x0)*100,Y=y=>(y1-y)/(y1-y0)*100;
   const step=span=>{const p=Math.pow(10,Math.floor(Math.log10(span/5)));return [1,2,5,10].map(m=>m*p).find(t=>span/t<=7);};
   const ticks=(a,b)=>{const t=step(b-a),r=[];for(let n=Math.ceil(a/t)*t;n<=b;n+=t)r.push(n);return r;},tx=ticks(x0,x1),ty=ticks(y0,y1);
   const line=(a,b,c,d,ax)=>'<line'+(ax?' class="ax"':'')+' x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'"/>';
   const zx=Math.min(100,Math.max(0,X(0))),zy=Math.min(100,Math.max(0,Y(0)));
   const svg=tx.map(x=>line(X(x),0,X(x),100)).join('')+ty.map(y=>line(0,Y(y),100,Y(y))).join('')+line(0,zy,100,zy,1)+line(zx,0,zx,100,1)
    +v.s.map(([,[a,b,c]],j)=>'<polyline class="s'+j+'" points="'+Array.from({length:81},(_,i)=>{const x=x0+(x1-x0)*i/80;return (i*1.25)+','+Y(a*x*x+b*x+c).toFixed(2);}).join(' ')+'"/>').join('');
   return legend(v)+'<div class="vz-xy"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+svg+'</svg>'
    +tx.filter(x=>x).map(x=>'<b style="left:'+X(x)+'%;top:'+zy+'%">'+fmt(x)+'</b>').join('')+ty.filter(y=>y).map(y=>'<u style="left:'+zx+'%;top:'+Y(y)+'%">'+fmt(y)+'</u>').join('')
    +(v.p||[]).map(p=>'<i'+(X(p[0])>62?' class="lf"':'')+' style="left:'+X(p[0])+'%;top:'+Y(p[1])+'%"><span>'+esc(p[2])+'</span></i>').join('')+'</div>';
  },
  /* {k:'nline', x:[from,to], r:[[label, from|null, to|null, 1 = from included, 1 = to included]]}: intervals */
  nline(v){
   const [x0,x1]=v.x,X=x=>(x-x0)/(x1-x0)*100,end=(x,on)=>x===null?'':'<s'+(on?' class="in"':'')+' style="left:'+X(x)+'%"></s><b style="left:'+X(x)+'%">'+fmt(x)+'</b>';
   return '<div class="vz-nl">'+v.r.map(([t,a,b,ia,ib])=>'<div><span>'+ans(t)+'</span><em role="img" aria-label="from '+(a===null?'minus infinity':a)+' to '+(b===null?'infinity':b)+'"><i style="left:'+(a===null?0:X(a))+'%;right:'+(b===null?0:100-X(b))+'%"></i>'+end(a,ia)+end(b,ib)+'</em></div>').join('')+'</div>';
  },
  /* {k:'time', p:[[when, what, 1 = the point to look at]]} */
  time(v){return '<ol class="vz-time">'+v.p.map(p=>'<li'+(p[2]?' class="on"':'')+'><b>'+ans(p[0])+'</b><span>'+ans(p[1])+'</span></li>').join('')+'</ol>';},
  /* {k:'tree', q:question, b:[[answer, result or a tree {q,b}]]} */
  tree(v){const t=n=>'<div class="vz-q">'+ans(n.q)+'</div><div class="vz-b">'+n.b.map(b=>'<div><em>'+ans(b[0])+'</em>'+(typeof b[1]==='object'?t(b[1]):'<div class="vz-a">'+ans(b[1])+'</div>')+'</div>').join('')+'</div>';return '<div class="vz-tree">'+t(v)+'</div>';}
 };
 DRAW.line=DRAW.bar=DRAW.plot;

 /* "name" or "name@80" (80 = keep the part 80% from the left when the sides are cut);
    a photograph shows the business of the lesson; it never carries information, so its alt is empty */
 const photo=n=>{if(!n)return '';const [f,x]=n.split('@');return '<img class="dk-ph" src="assets/photos/'+f+'.webp" alt=""'+(x?' style="object-position:'+x+'% 50%"':'')+'>';},SIGN={'>':'→','<':'←'};
 /* flow: [label, sign, label, …]; signs: > < + − = ÷, or | between things that only stand side by side */
 const flow=f=>'<div class="dk-flow'+(f.includes('|')?' side':'')+'">'+f.map((x,i)=>i%2?'':'<span>'+(i&&f[i-1]!=='|'?'<i>'+(SIGN[f[i-1]]||esc(f[i-1]))+'</i> ':'')+esc(x)+'</span>').join(' ')+'</div>';
 /* journal lines as a journal: account, debit, credit */
 const text=e=>ans(e).replace(/(?:<span class="jl.*?<\/span><\/span>)+/g,m=>'<div class="je"><span class="jh"><span>Account</span> <span>Debit</span> <span>Credit</span></span>'+m.replace(/<span>(?:Dr|Cr) /g,'<span>')+'</div>');
 /* headings never break inside "High-low", and a " · " stays at the end of a line */
 const head=t=>esc(t).replace(/\w+(?:-\w+)+/g,'<span class="nb">$&</span>').replace(/ · /g,'\u00a0· ');
 const card=c=>{let h='<div class="dk-card"><h3>'+ans(c.t)+'</h3><div>',ul='';
  c.items.forEach(([k,v])=>{if(k==='li'){ul+='<li><div>'+text(v)+'</div></li>';return;}if(ul){h+='<ul>'+ul+'</ul>';ul='';}h+='<div class="'+(k==='f'?'fx':k==='note'?'nt':'tx')+'">'+text(v)+'</div>';});
  return h+(ul?'<ul>'+ul+'</ul>':'')+'</div></div>';};
 const given=g=>typeof g==='string'?'<div class="tx">'+text(g)+'</div>':g.table?Lesson.table(g.table):card(g.card).replace(/^<div class="dk-card"><h3>.*?<\/h3>/,'<div class="dk-given">');
 /* the right answer is written first in the data; its place on the slide depends on the question, always the same */
 function order(c){let x=2166136261;for(const ch of c.q)x=Math.imul(x^ch.charCodeAt(0),16777619);const o=c.o.map((t,i)=>[t,i]);for(let i=o.length-1;i>0;i--){x^=x<<13;x^=x>>>17;x^=x<<5;const j=(x>>>0)%(i+1);[o[i],o[j]]=[o[j],o[i]];}return o;}
 const BODY={
  cover:s=>'<div class="dk-cover">'+photo(s.photo)+'<div><p class="no">'+esc((/^\d/.test(s.title[0])?'Chapter ':'')+s.title[0])+'</p><h2>'+head(s.title[1])+'</h2><ol>'+s.list.map((x,i)=>'<li><button type="button" data-sec="'+i+'">'+esc(x)+'</button></li>').join('')+'</ol></div></div>',
  idea:s=>'<div class="dk-idea'+(s.photo?' has':'')+'"><div><h2>'+head(s.h)+'</h2>'+(s.key?'<div class="dk-key">'+ans(s.key)+'</div>':'')+(s.flow?flow(s.flow):'')+'</div>'+photo(s.photo)+'</div>',
  cards:s=>'<div class="dk-cards n'+s.cards.length+'">'+s.cards.map(card).join('')+'</div>',
  viz:s=>'<h2>'+ans(s.v.t)+'</h2><div class="vz">'+DRAW[s.v.k](s.v)+'</div>'+(s.v.n?'<div class="vz-note">'+ans(s.v.n)+'</div>':''),
  table:s=>s.t?(s.t.t?'<h2>'+ans(s.t.t)+'</h2>':'')+Lesson.table(Object.assign({},s.t,{t:''})):Lesson.table({head:s.head,rows:s.rows}),
  prob(s,k){
   return '<h2><small>Worked example'+(s.part?' · part '+s.part.join(' of '):'')+'</small> '+ans(s.t)+'</h2><div class="dk-prob"><aside>'+s.given.map(given).join('')
    +(s.done.length?'<div class="dk-done"><b>Found so far</b>'+s.done.map(d=>'<div><span>'+ans(d[0])+'</span> → '+ans(d[1])+'</div>').join('')+'</div>':'')+'</aside><div class="dk-steps">'
    +s.steps.slice(0,k).map(x=>'<div class="dk-step">'+text(x.e)+'</div>').join('')+(k<s.steps.length?'<div class="dk-step ask">'+ans(s.steps[k].ask)+'<small>Try it first, then show the answer</small></div>':'')+'</div></div>';
  },
  drill:(s,k)=>'<h2><small>Quick drill</small> Try it before you see the answer</h2><div class="dk-steps">'+s.ex.map(e=>'<div class="dk-step'+(k?'':' ask')+'">'+(k?text(e):ans(prompt(e)))+'</div>').join('')+'</div>',
  check(s,k,pick){
   const c=s.c,o=order(c),done=pick!==undefined;
   return '<h2><small>Check yourself</small> '+ans(c.q)+'</h2><div class="dk-opts">'+o.map(([t,i],n)=>'<button type="button" data-o="'+i+'"'+(done?' disabled class="'+(i===0?'ok':i===pick?'no':'')+'"':'')+'><b>'+'ABCD'[n]+'</b><span>'+ans(t)+'</span>'+(done&&(i===0||i===pick)?'<em>'+(i===0?'✓ Correct':'✗ Your answer')+'</em>':'')+'</button>').join('')+'</div>'+(done?'<div class="dk-why" role="status">'+text(c.w)+'</div>':'');
  },
  end(s,k,p,picks){
   const seen=s.keys.filter(x=>picks&&picks[x[2]]!==undefined),miss=seen.filter(x=>picks[x[2]]!==0);
   return '<h2><small>Chapter summary</small> '+esc(s.title.join(' '))+'</h2><ol class="dk-end">'+s.keys.map(x=>'<li><span>'+ans(x[1])+'</span>'+(miss.includes(x)?' <button type="button" data-sec="'+x[2]+'">Review</button>':'')+'</li>').join('')+'</ol>'+(seen.length?'<div class="dk-why">Check questions right: '+(seen.length-miss.length)+' of '+seen.length+'</div>':'');
  }
 };
 function html(s,k,pick,picks){
  const head=s.sec>=0&&s.h&&s.type!=='idea'?'<div class="dk-kick">'+esc(s.h)+'</div>':'';
  return '<div class="sec dk is-'+s.type+'">'+head+'<div class="dk-body">'+BODY[s.type](s,k===undefined?s.open:k,pick,picks)+(s.tip?'<div class="dk-tip">'+ans(s.tip)+'</div>':'')+'</div></div>';
 }
 return {split,html,prompt,order};
});
