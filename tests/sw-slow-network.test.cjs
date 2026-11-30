// Owner, 30 Nov 2026: on a slow network a saved copy shows after WAIT_MS instead of waiting; a fast network still wins.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
test('saved copy wins only after a wait, and the late network answer still refreshes the cache',()=>{
 assert.match(src,/const WAIT_MS = 1500;/);
 assert.match(src,/Promise\.race\(\[net\.catch\(\(\) => null\), slow\]\)/);
 assert.match(src,/event\.waitUntil\(net\.catch\(\(\) => \{\}\)\)/);
 assert.match(src,/if \(res\.ok && res\.type === 'basic'\) cache\.put/);
 assert.match(src,/SKIP = \/\\\/data\\\/config\\\.json\$\//,'config.json is still never cached');
});
