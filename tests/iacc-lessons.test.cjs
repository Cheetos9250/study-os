/* Intermediate Accounting 1: full lessons for chapters 1-9 on the Lessons page (25 Dec 2026). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),T=require('../scripts/study-today.js');
const D=T.parseCourseData(fs.readFileSync(path.join(root,'data/courses/iacc.js'),'utf8'));
const L=D.sum.filter(s=>s.lesson),BOOK=['c1','c2','c3','c4','c5','c6','c7','c8','c9'];
const K=require('./lesson-checks.cjs');
test('chapters 1-9 have at least two lessons with worked examples, before the recap table',()=>{
 for(const c of BOOK){const all=D.sum.filter(s=>s.cat===c),n=all.filter(s=>s.lesson).length;
  assert.ok(n>=2,c);assert.ok(all.slice(0,n).every(s=>s.lesson),c+' order');assert.ok(all.length>n&&all.slice(n).every(s=>s.rows&&/สรุปสั้น$/.test(s.h)),c+' recap');}
 for(const s of L){assert.ok(s.cards.length>=2&&s.ex.length>=2,s.h);for(const c of s.cards)for(const [k,v] of c.items){assert.ok(['p','li','f','note'].includes(k),s.h);assert.ok(v);}}
});
test('every journal entry in the lessons balances',()=>assert.ok(K.entries(L)>=45));
test('sums written out in the lessons are right',()=>assert.ok(K.sums(L)>=60));
test('==answer== marks only stand where the page turns them red',()=>K.marks(D.sum));
