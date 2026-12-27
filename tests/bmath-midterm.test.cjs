/* Foundation Mathematics for Business, the three midterm chapters (27 Dec 2026): lessons, slides, practice. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),T=require('../scripts/study-today.js'),{split,html}=require('../scripts/study-slides.js');
const D=T.parseCourseData(read('data/courses/bmath.js')),MID=['mid1','mid2','mid3'];
test('the midterm chapters come first and have lessons, practice and cards',()=>{
 assert.deepEqual(D.cats.slice(0,3).map(c=>c[0]),MID);
 for(const c of MID){assert.ok(D.sum.filter(s=>s.cat===c&&s.lesson).length>=5,c);assert.ok(D.quiz.filter(q=>q[0]===c).length>=20,c);assert.ok(D.cards.filter(x=>x[0]===c).length>=8,c);}
 for(const q of D.quiz.filter(q=>/^mid/.test(q[0]))){assert.equal(q[2].length,4,q[1]);assert.equal(new Set(q[2]).size,4,q[1]);assert.ok(q[2][q[3]]&&q[4],q[1]);}
 assert.equal(new Set(D.cards.map(c=>c[4])).size,D.cards.length,'every card keeps its own review record');
});
test('every midterm slide draws, and closed answers are not in the page',()=>{
 let graphs=0,lines=0;
 for(const c of MID){const rows=D.sum.filter(s=>s.cat===c&&s.lesson),list=split(rows,['M'+c.slice(3),'x']);
  assert.equal(rows[0].link[1],'subjects/textbook.html?book=bmath&tab=sum&cat='+c);
  for(const s of list){const open=html(s,s.open),shut=html(s,0);assert.doesNotMatch(open,/undefined|NaN|\[object|==/,c+' '+s.type);
   if(s.type==='prob')assert.ok(!shut.includes('class="ans"')||s.done.length||s.given.length,c+' '+s.t);
   if(s.type==='viz'){if(s.v.k==='xy')graphs++;if(s.v.k==='nline')lines++;}}
  assert.ok(list.filter(s=>s.type==='prob').length>=5,c);assert.ok(list.filter(s=>s.type==='check').length>=5,c);}
 assert.ok(graphs>=3&&lines>=1);
});
test('the slide page takes the maths book from the address and stores nothing',()=>{
 const p=read('subjects/textbook.html');
 assert.match(p,/book=bmath/);
 /* sw.js saves what href/src name: both books must be named, at the versions the script writes */
 for(const f of ['data/courses/textbook.js','data/courses/bmath.js']){const v=new RegExp('href="'+f+'\\?v=(\\d+)"').exec(p);assert.ok(v&&p.includes(f.split('/').pop()+'?v='+v[1]+"'"),f);}
 assert.ok(read('subjects/bmath.html').includes(/data\/courses\/bmath\.js\?v=\d+/.exec(p)[0]));assert.match(p,/study-matrix\.js/);assert.doesNotMatch(p,/localStorage|sessionStorage/);
});
test('the absolute value slide says what |x| means',()=>{
 const s=split(D.sum.filter(s=>s.cat==='mid1'),['Midterm 1','x']).find(s=>s.type==='idea'&&/absolute value/.test(s.h));assert.match(html(s),/\|x\| = distance from 0/);
});
