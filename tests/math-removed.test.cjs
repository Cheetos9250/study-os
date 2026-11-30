/* Owner, 30 Nov 2026: all Math practice questions removed. New Gemini questions still arrive through the Drive inbox. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const R=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Math has no practice questions stored in the site',()=>{
  const b=require('../scripts/build-question-bank.cjs').build();assert.equal(b.courses.math.questions.length,0);
  for(const ch of [5,6,7])assert.deepEqual(JSON.parse(R('data/math-written/ch'+ch+'.json')),[]);
});
