const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../scripts/study-today.js'),{build}=require('../scripts/build-question-bank.cjs');
test('the question bank shows the site names and still finds its questions',()=>{
 const b=build();for(const c of T.COURSES){assert.equal(b.courses[c.key].name,c.name);assert.ok(b.courses[c.key].questions.length>30,c.key);}
});
