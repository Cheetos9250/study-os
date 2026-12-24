/* Owner, 24 Dec 2026: the 101 multiple-choice Math questions removed on 30 Nov 2026 are back (the saved ids still match). The written ones stay out: Practice does not show written questions. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const R=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Math has its multiple-choice questions again, no written ones',()=>{
  const D=new Function(R('data/courses/math.js')+';return D;')();assert.equal(D.quiz.length,34);
  const w={};new Function('window',R('scripts/math-practice-mcq.js'))(w);assert.equal(w.MATH_PRACTICE_MCQ.length,67);
  for(const q of D.quiz){assert.equal(new Set(q[2]).size,4);assert.ok(D.cats.some(c=>c[0]===q[0]));assert.ok(q[2][q[3]]);}
  assert.doesNotMatch(JSON.stringify(D.quiz),/โจทย์สไลด์/,'every question can be answered without the slides');
  for(const ch of [5,6,7])assert.deepEqual(JSON.parse(R('data/math-written/ch'+ch+'.json')),[]);
});
test('a chapter without questions is not reported as all answered right',()=>assert.match(R('scripts/study-course-engine.js'),/QS\.some\(q=>isOldQ\(q\)&&\(!qcats\.size\|\|qcats\.has\(q\.cat\)\)\)&&/));
