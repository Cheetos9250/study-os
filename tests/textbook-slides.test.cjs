/* Accounting textbook as slides (25 Dec 2026): nothing is lost in the split, every picture file exists, nothing is stored. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const T=require('../scripts/study-today.js'),{split,html}=require('../scripts/study-slides.js');
const D=T.parseCourseData(read('data/courses/textbook.js')),of=c=>D.sum.filter(s=>s.cat===c);
test('every card, example, table, row and tip is on exactly one slide, in section order',()=>{
 for(const [c] of D.cats){const secs=of(c),S=split(secs,['1','x']);assert.equal(S[0].type,'cover');assert.equal(S[S.length-1].type,'end');
  assert.deepEqual(S.map(x=>x.sec),[...S.map(x=>x.sec)].sort((a,b)=>a-b));
  secs.forEach((s,i)=>{const mine=S.filter(x=>x.sec===i),given=new Set(mine.filter(x=>x.type==='prob').flatMap(x=>x.given));assert.ok(mine.length&&mine.every(x=>x.h===s.h),s.h);
   const same=(got,want,k)=>assert.deepEqual([...got].sort(),[...want].sort(),s.h+' '+k),flat=x=>JSON.stringify(x);
   same([...mine.flatMap(x=>x.cards||[]),...[...given].filter(g=>g.card).map(g=>g.card)].map(flat),(s.cards||[]).map(flat),'cards');
   same([...mine.filter(x=>x.t&&x.type==='table').map(x=>x.t),...[...given].filter(g=>g.table).map(g=>g.table)].map(flat),(s.tables||[]).map(flat),'tables');
   const steps=mine.flatMap(x=>x.type==='prob'?x.steps.map(y=>y.e):x.ex||[]),inGiven=(s.ex||[]).filter(e=>given.has(e));same([...steps,...inGiven],s.ex||[],'ex');
   assert.deepEqual(mine.filter(x=>x.rows).map(x=>[x.rows,x.head]),s.rows?[[s.rows,s.head]]:[],s.h);assert.deepEqual(mine.filter(x=>x.tip).map(x=>x.tip),s.tip?[s.tip]:[],s.h);
   assert.deepEqual(mine.filter(x=>x.v).map(x=>x.v).sort(),[...(s.viz||[])].sort(),s.h);assert.deepEqual(mine.filter(x=>x.c).map(x=>x.c),s.chk?[s.chk]:[],s.h);});
  const known=new Set(['cat','h','cards','ex','tables','rows','head','tip','pic','key','prob','viz','late','chk']);for(const s of secs)for(const k in s)assert.ok(known.has(k),'split() does not know '+k);}
});
test('each lesson section opens with a labelled picture and every card has one; the files are there and all are used',()=>{
 const files=new Set(fs.readdirSync(path.join(root,'assets/pics')).filter(f=>f.endsWith('.webp')).map(f=>f.slice(0,-5))),used=new Set();
 for(const s of D.sum.filter(s=>s.cards)){
  const p=s.pic.filter(Array.isArray);assert.ok(p.length>=2&&p.length<=5,s.h);for(const [n,t] of p){assert.ok(files.has(n),n);assert.ok(t.trim(),s.h);used.add(n);}
  s.pic.forEach((x,i)=>assert.equal(typeof x,i%2?'string':'object',s.h));
  for(const c of s.cards){assert.ok(files.has(c.pic),s.h+' '+c.t);used.add(c.pic);}}
 assert.deepEqual([...files].filter(f=>!used.has(f)),[]);assert.match(read('assets/pics/LICENSE.md'),/MIT License/);
});
test('a slide is drawn with its pictures, and names are escaped',()=>{
 const S=split([{h:'A & B',key:'k',pic:[['coin','Cash'],'>',['package','a < b']],cards:[{t:'One',pic:'coin',items:[['p','x']]},{t:'Two',items:[['p','y']]}],ex:['1 + 1 = ==2=='],prob:[{t:'P',g:['one'],s:[0]}],tip:'t'}],['1','x']);
 assert.deepEqual(S.map(s=>s.type),['cover','idea','cards','prob','end']);const [,a,b,c]=S.map(s=>html(s));
 assert.match(a,/<figure><img src="assets\/pics\/coin\.webp" alt="" [^>]*><figcaption>Cash/);assert.match(a,/→/);assert.match(a,/a &lt; b/);assert.match(a,/A &amp; B/);
 assert.equal((b.match(/<img/g)||[]).length,1);assert.match(c,/class="ans">2/);assert.match(c,/dk-tip/);
});
test('the page opens as slides, keeps the full page one tap away and stores nothing',()=>{
 const p=read('subjects/textbook.html');assert.match(p,/id="slView"/);assert.match(p,/view=page/);assert.match(p,/study-slides\.js\?v=\d+/);assert.doesNotMatch(p,/localStorage|sessionStorage/);
});
