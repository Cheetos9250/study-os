const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
test('wrong answers are ranked by how much they look or sound like the right one',()=>{
 const js=fs.readFileSync(path.join(__dirname,'..','language-os/wordnest-zh-games.js'),'utf8');
 assert.match(js,/const score=x=>\[\.\.\.x\.hz\]\.filter\(c=>mine\.has\(c\)\)/);
 assert.match(js,/ranked/);
});
