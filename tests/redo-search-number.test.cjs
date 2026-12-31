const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('Redo links open the wrong answers unanswered',()=>{
 assert.match(read('study/mistakes.html'),/\?tab=prac&redo=1&q=/);
 assert.match(read('scripts/study-course-engine.js'),/const reviewFresh=x=>linkRedo\(x\)\|\|/);
});
test('search leaves out the chapters a course page hides',()=>{
 const hide=JSON.stringify(read('subjects/eco.html').match(/hideCats:(\[[^\]]*\])/)[1]);
 assert.ok(read('scripts/study-search.js').includes('HIDDEN={eco:'+JSON.parse(hide)+'}'));
});
test('Try it reads a thousands comma',()=>{
 const F=require('../scripts/study-formula-calc.js'),p=F.parse('Total = A + 1,000');
 assert.equal(F.evaluate(p,{A:1}),1001);
});
