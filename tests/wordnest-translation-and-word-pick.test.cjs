/* "Complete the translation" and "Select the word that matches the picture" are part of a path lesson */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const g=fs.readFileSync('language-os/wordnest-zh-games.js','utf8');
test('the translation question blanks English words, offers English chips and takes no more words than blanks',()=>{
 assert.match(g,/dir:'enfill',eng:toks,blanks,target/);
 assert.match(g,/const FILL=d=>d==='fill'\|\|d==='enfill'/);
 assert.match(g,/gram\|\|read\(1,true\),enf,/);
});
test('the picture-to-word question does not speak the answer when it appears',()=>{
 assert.match(g,/mode:'revpic',pic:true,rev:true/);
 const speaks=/const speaksOnShow=it=>[^\n]*/.exec(g)[0].split('||')[0];
 assert.doesNotMatch(speaks,/revpic/);
 assert.match(g,/G\.mode==='trans'\|\|G\.mode==='revpic'\?'meaning':G\.mode/);
});
