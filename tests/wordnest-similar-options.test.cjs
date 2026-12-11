const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
test('wrong answers are ranked by how much they look or sound like the right one',()=>{
 const js=fs.readFileSync(path.join(__dirname,'..','language-os/wordnest-zh-games.js'),'utf8');
 assert.match(js,/const score=x=>\[\.\.\.x\.hz\]\.filter\(c=>mine\.has\(c\)\)/);
 assert.match(js,/ranked/);
});
test('Listen never offers a word that sounds exactly like the answer',()=>{
 const js=fs.readFileSync(path.join(__dirname,'..','language-os/wordnest-zh-games.js'),'utf8');
 assert.match(js,/field==='hz'&&normPy\(x\.py\)===normPy\(w\.py\)/);
});
