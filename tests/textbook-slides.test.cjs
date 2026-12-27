/* Accounting textbook as slides (25 Dec 2026): nothing is lost in the split, every picture file exists, nothing is stored. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const T=require('../scripts/study-today.js'),{split,html}=require('../scripts/study-slides.js');
const D=T.parseCourseData(read('data/courses/textbook.js')),M=T.parseCourseData(read('data/courses/bmath.js')),of=c=>D.sum.filter(s=>s.cat===c);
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
  const known=new Set(['cat','h','cards','ex','tables','rows','head','tip','flow','photo','cover','key','prob','viz','late','chk']);for(const s of secs)for(const k in s)assert.ok(known.has(k),'split() does not know '+k);}
});
test('photographs: every chapter has one on its cover, the files are there, credited, all used once; no emoji left',()=>{
 const dir=path.join(root,'assets/photos'),files=new Set(fs.readdirSync(dir).filter(f=>f.endsWith('.webp')).map(f=>f.slice(0,-5))),credits=read('assets/photos/CREDITS.md'),used=[];
 for(const [c] of D.cats)assert.ok(of(c)[0].cover,c+' has no cover photo');
 for(const c of ['mid1','mid2','mid3'])assert.ok(M.sum.find(s=>s.cat===c).cover,c);
 for(const s of [...D.sum,...M.sum])for(const n of [s.cover,s.photo])if(n){assert.match(n,/^[a-z-]+(@\d{1,2})?$/);const f=n.split('@')[0];assert.ok(files.has(f),f);used.push(f);}
 assert.equal(new Set(used).size,used.length);assert.deepEqual([...files].filter(f=>!used.includes(f)),[]);
 for(const f of files){assert.match(credits,new RegExp('^\\| '+f+'\\.webp \\| [^|]+ \\| https://commons\\.wikimedia\\.org/','m'));assert.ok(fs.statSync(path.join(dir,f+'.webp')).size<320000,f+' is too big');}
 for(const f of ['scripts/study-slides.js','subjects/textbook.html','data/courses/textbook.js','data/courses/bmath.js'])assert.doesNotMatch(read(f),/assets\/pics|"pic"|\p{Emoji_Presentation}/u,f);
});
test('each lesson section says its flow as label, sign, label',()=>{
 for(const s of D.sum.filter(s=>s.cards)){assert.ok(s.flow.length%2&&s.flow.length>=3,s.h);s.flow.forEach((x,i)=>i%2?assert.match(x,/^[><+−=÷×|]$/,s.h):assert.ok(x.trim(),s.h));}
});
test('a slide is drawn with its photo and flow, and names are escaped',()=>{
 const sec={h:'A & B: High-low',key:'k',flow:['Cash','>','a < b'],photo:'shop@80',cover:'street',cards:[{t:'One',items:[['p','x']]},{t:'Two',items:[['p','y']]}],ex:['1 + 1 = ==2=='],prob:[{t:'P',g:['one'],s:[0]}],tip:'t'};
 const S=split([sec],['1','x']);assert.deepEqual(S.map(s=>s.type),['cover','idea','cards','prob','end']);const [o,a,b,c]=S.map(s=>html(s));
 assert.match(o,/<img class="dk-ph" src="assets\/photos\/street\.webp" alt="">/);assert.match(o,/Chapter 1</);
 assert.match(a,/src="assets\/photos\/shop\.webp" alt="" style="object-position:80% 50%"/);assert.match(a,/→<\/i> a &lt; b/);assert.match(a,/A &amp; B/);assert.match(a,/<span class="nb">High-low<\/span>/);
 assert.doesNotMatch(b,/<img/);assert.match(c,/class="ans">2/);assert.match(c,/dk-tip/);
 const same=split([{...sec,key:'Cash, then a < b',photo:undefined}],['1','x']).map(s=>html(s))[1];assert.doesNotMatch(same,/dk-flow|<img/);
});
test('the page opens as slides, keeps the full page one tap away and stores nothing',()=>{
 const p=read('subjects/textbook.html');assert.match(p,/id="slView"/);assert.match(p,/view=page/);assert.match(p,/study-slides\.js\?v=\d+/);assert.doesNotMatch(p,/localStorage|sessionStorage/);
});
