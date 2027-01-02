// A cached copy opens immediately; a successful network response refreshes it for next time.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
test('saved copy returns immediately while the network refreshes the cache in the background',()=>{
 assert.match(src,/const background = net\.catch\(\(\) => \{\}\);/);
 assert.match(src,/if \(saved && req\.cache !== 'reload'\) \{[\s\S]*?event\.waitUntil\(background\);[\s\S]*?return saved;/);
 assert.match(src,/if \(res\.ok && res\.type === 'basic'\) await cache\.put/);
 assert.match(src,/SKIP = \/\\\/data\\\/config\\\.json\$\//,'config.json is still never cached');
});
