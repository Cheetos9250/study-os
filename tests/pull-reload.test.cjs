const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const r=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('pull to reload: home-screen app only, asks the network, and sw.js does not answer it from the cache',()=>{
 assert.match(r('scripts/study-theme.js'),/navigator\.standalone===true&&window\.top===window\.self/);
 assert.match(r('scripts/study-pull.js'),/cache:'reload'/);
 assert.match(r('sw.js'),/if \(saved && req\.cache !== 'reload'\)/);
 assert.doesNotMatch(r('scripts/study-pull.js'),/localStorage|sessionStorage/);
});
