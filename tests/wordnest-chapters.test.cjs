'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const js=fs.readFileSync(path.join(__dirname,'..','language-os/wordnest-path.js'),'utf8');
test('the path has a chapter list that starts a chapter and stores nothing',()=>{
 assert.match(js,/data-action="dp-toc"/);assert.match(js,/showModal\(\)/);assert.match(js,/a\.play\(u\.nodes\[j\]\)/);
 assert.doesNotMatch(js,/localStorage/);
});
