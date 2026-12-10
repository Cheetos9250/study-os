'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','language-os','index.html'),'utf8');
const nextStep=new Function('return '+/function nextStep\(.*$/m.exec(html)[0])();

test('Today offers one next step: cards first, then words, then new words',()=>{
 assert.deepEqual([nextStep(3,2,'notion').n,nextStep(3,2,'notion').go],[3,'data-page="studymerge"']);
 assert.deepEqual([nextStep(0,2,'notion').n,nextStep(0,2,'notion').go],[2,'data-action="start-review"']);
 assert.equal(nextStep(0,0,'finance').go,'data-action="start-learn" data-category="finance"');
});
