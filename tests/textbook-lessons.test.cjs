/* Accounting textbook lessons (subjects/textbook.html, 25 Dec 2026): read-only, every figure checked. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const T=require('../scripts/study-today.js'),K=require('./lesson-checks.cjs'),{section}=require('../scripts/study-lesson.js');
const D=T.parseCourseData(read('data/courses/textbook.js')),L=D.sum.filter(s=>s.cards);
test('each chapter has lessons and a short recap, or links to the course that teaches it',()=>{
 for(const [id,label] of D.cats){const all=D.sum.filter(s=>s.cat===id);assert.ok(all.length,label);
  const link=all.filter(s=>s.link);if(link.length)for(const s of link){const m=/^subjects\/iacc\.html\?tab=sum&cat=(c\d+)$/.exec(s.link[1]);assert.ok(m,s.link[1]);assert.match(read('data/courses/iacc.js'),new RegExp('\\["'+m[1]+'","'));}
  else{assert.ok(all.filter(s=>s.cards).length>=2,label);assert.equal(all.at(-1).h,'สรุปสั้น',label);assert.ok(all.at(-1).rows.length>=4,label);}}
 assert.equal(new Set(D.cats.map(c=>c[0])).size,D.cats.length);assert.ok(D.sum.every(s=>D.cats.some(c=>c[0]===s.cat)));
});
test('every chapter of the book is there, in book order',()=>{
 assert.deepEqual(D.cats.map(c=>c[0]),[...Array(26)].map((_,i)=>'ch'+String(i+1).padStart(2,'0')).concat('appB','appC','appD','appE','appF'));
});
test('journal entries balance, written sums are right, marks are paired',()=>{assert.ok(K.entries(L)>=148);assert.ok(K.sums(L)>=330);K.marks(D.sum);});
test('tables have one cell per column and draw with numbers on the right',()=>{
 for(const s of L)for(const t of s.tables||[])for(const r of t.rows)assert.equal(r.length,t.head.length,s.h+' '+r[0]);
 const h=section({h:'x',tables:[{t:'t',head:['a','b','c'],rows:[['x','1,200','(300)'],['**sum**','–','5%']]}]},'ch');
 assert.equal((h.match(/<td class="n">/g)||[]).length,4);assert.match(h,/<tr class="tot"><td><b>sum<\/b><\/td>/);
});
test('the textbook is not a course: no storage, no plan, grades or sync',()=>{
 const page=read('subjects/textbook.html');assert.ok(!T.COURSES.some(c=>c.key==='textbook'));assert.deepEqual([D.cards.length,D.quiz.length],[0,0]);
 assert.doesNotMatch(page,/study-course-engine|study-cloud|localStorage|study-course-storage/);
 assert.match(page,/id="tab-sum"/);assert.match(page,/id="sumCats"/);assert.match(page,/id="sumBody"/);
});
