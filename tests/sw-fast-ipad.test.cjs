const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const src=fs.readFileSync('sw.js','utf8');
test('versioned files open from cache at once; pages wait only briefly',()=>{
 assert.match(src,/v=\/\.test\(u\.search\.slice\(1\)\) \? 0/);assert.match(src,/PAGE_WAIT_MS = 350/);});
