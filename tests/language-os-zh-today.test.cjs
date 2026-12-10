'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','language-os','index.html'),'utf8');
const zhStep=new Function('return '+/function zhStep\(.*$/m.exec(html)[0])();

test('Chinese Today: due cards first, then new cards, then a game',()=>{
 assert.deepEqual([zhStep(3,20).n,zhStep(3,20).go],[3,'data-page="studymerge"']);
 assert.deepEqual([zhStep(0,20).n,zhStep(0,20).button],[20,'Start learning']);
 assert.equal(zhStep(0,0).go,'data-page="zhgames"');
});
