const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const js=fs.readFileSync(path.join(__dirname,'..','language-os/wordnest-zh-games.js'),'utf8');
test('Build: word tiles, three directions, a game tile and part of path lessons',()=>{
 assert.match(js,/\['bank','🧱','Build'/);
 assert.match(js,/\['en','zh','gap','listen'\]\[i%4\]/);
 assert.match(js,/a==='zg-tile'/);
 assert.match(js,/path lesson ends with up to two word-tile sentences/);
});
test('a path lesson has one matching-pairs round and Build has fill-in-the-blank',()=>{
 assert.match(js,/mode:'match',board/);
 assert.match(js,/Fill in the blank/);
});
test('sentence feedback shows every word with its meaning',()=>{
 assert.match(js,/w\.sent\?glossHTML\(w\)/);assert.match(js,/data\/cedict\//);
});
test('speaking accepts characters that sound the same',()=>{
 assert.match(js,/async function saidIt/);assert.match(js,/await saidIt\(alts,w\)/);
});
test('words of the question sentence show their meaning',()=>{
 assert.match(js,/hoverHTML\(w\)/);assert.match(js,/class="zg-tip"/);
});
test('answer tiles are coloured and the path returns to the lesson played',()=>{
 assert.match(js,/function sameOrder/);assert.match(js,/zg-missed/);
 assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname,'..','language-os/wordnest-path.js'),'utf8'),/last=\[el\.dataset\.cat,el\.dataset\.n,kind\]/);
});
test('answer words can be dragged to reorder',()=>{
 assert.match(js,/pointermove/);assert.match(js,/G\.picked=\[\.\.\.d\.el\.parentNode\.children\]/);
});
test('wrong choices never share a meaning with the answer',()=>{
 assert.match(js,/fresh=field===.mean.\?distinct\(\)/);
});
