const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const T=require('../scripts/study-today.js'),r=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('course names follow the registrar, tags and term stay fixed',()=>{
 assert.deepEqual(T.COURSES.slice(0,3).map(c=>[c.full,c.name,c.term]),[['ACC','Foundations of Accounting','Year 1 · Term 1'],['ECO','Principles of Economics','Year 1 · Term 1'],['MATH','Mathematics for Life','Year 1 · Term 1']]);
 const f=JSON.parse(r('data/formulas.json')).courses;for(const c of T.COURSES){assert.equal(f[c.key].name,c.name);assert.ok(r(c.data).replace(/": "/g,'":"').includes('"title":"'+c.name+'"'),c.key);}
});
test('names that match question data stay short',()=>{
 assert.match(r('scripts/study-course-engine.js'),/SUBJ=\{acc:'Accounting'/);assert.match(r('scripts/study-inbox.js'),/acc: 'Accounting'/);
});
test('Practice lists live courses only; Archive groups finished ones by term',()=>{
 assert.match(r('study/practice.html'),/LIVE\.length\?LIVE\.map/);assert.doesNotMatch(r('study/practice.html'),/data-s="eng"/);
 assert.match(r('pages/archive.html'),/c\.term===t/);assert.match(r('pages/archive.html'),/review=1/);
});
