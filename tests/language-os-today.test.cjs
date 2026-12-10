'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','language-os','index.html'),'utf8');
const nextStep=new Function('return '+/function nextStep\(.*$/m.exec(html)[0])();

test('Today offers one next step: cards first, then words, then new words',()=>{
 assert.deepEqual([nextStep(3,2,'notion').n,nextStep(3,2,'notion').go],[5,'data-page="studymerge"']);
 assert.equal(nextStep(0,2,'notion').go,'data-action="start-review"');
 assert.equal(nextStep(0,0,'finance').go,'data-action="start-learn" data-category="finance"');
});
