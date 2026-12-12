const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const js=fs.readFileSync(path.join(__dirname,'..','language-os/wordnest-zh-games.js'),'utf8');
test('Build: word tiles, three directions, a game tile and part of path lessons',()=>{
 assert.match(js,/\['bank','🧱','Build'/);
 assert.match(js,/\['en','zh','listen'\]\[i%3\]/);
 assert.match(js,/a==='zg-tile'/);
 assert.match(js,/path lesson ends with up to two word-tile sentences/);
});
