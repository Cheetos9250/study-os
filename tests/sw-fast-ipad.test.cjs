const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const src=fs.readFileSync('sw.js','utf8');
test('cached pages and files open at once; pull-to-reload bypasses the saved response',()=>{
 assert.match(src,/if \(saved && req\.cache !== 'reload'\)/);
 assert.match(src,/event\.waitUntil\(background\);[\s\S]*return saved;/);
 assert.doesNotMatch(src,/PAGE_WAIT_MS|WAIT_MS/);
});
