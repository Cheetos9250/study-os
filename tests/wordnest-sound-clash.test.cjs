/* a spoken word never talks over the right / wrong chime, and leaving a question stops its word */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const code=fs.readFileSync('language-os/wordnest-zh-games.js','utf8');
test('the word waits for the chime and stops when the question changes',()=>{
 assert.match(code,/Math\.max\(60,quietUntil-Date\.now\(\)\)/);
 assert.match(code,/chime\(ok\?700:600\);WordNestFx\.answer/);
 assert.match(code,/a==='zg-next'\)\{hush\(\)/);
 assert.match(code,/a==='zg-menu'\)\{hush\(\)/);
});
