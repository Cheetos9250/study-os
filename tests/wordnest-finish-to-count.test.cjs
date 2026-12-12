/* leaving a path lesson half way must not mark its new words as studied */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const games=fs.readFileSync('language-os/wordnest-zh-games.js','utf8'),path=fs.readFileSync('language-os/wordnest-path.js','utf8');
test('new words of a path lesson are held and saved only when the lesson ends',()=>{
 assert.match(path,/ZG\.state\.hold=true/);
 assert.match(games,/if\(!cur&&G\.hold&&ui\.page==='zhgames'\)\{G\.held\.push\(\[w,correct\]\);return;\}/);
 assert.match(games,/if\(G\.i>=G\.items\.length&&G\.hold\)\{G\.hold=false;G\.held\.splice\(0\)\.forEach\(\(\[w,ok\]\)=>record\(w,ok,true\)\);\}/);
 assert.match(games,/G\.hold=false;G\.held=\[\];/);          // every new game starts clean
});
