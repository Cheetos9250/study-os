'use strict';
/* the real choice code of the Chinese picture questions, run on every pictured word of the deck */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),games=read('language-os/wordnest-zh-games.js');
const {pictures,near}=require('../language-os/wordnest-emoji.js'),{merge}=require('../language-os/wordnest-hsk.js');
const cards=merge(JSON.parse(read('language-os/study-decks.json')).decks.find(d=>d.key==='zh'),JSON.parse(read('language-os/hsk-cards.json'))).cards;
const part=(from,to)=>{const i=games.indexOf(from),j=games.indexOf(to,i);assert.ok(i>=0&&j>i,from);return games.slice(i,j);};
const code=[part(' const NOTE=',' function srs()'),part(' const shuffle=',' function deck'),part(' const senses=','\n'),part(' function distinct()','\n'),part(' const pic=hz','/* "Select the word that matches')].join('\n');
const pictureOptions=new Function('window',code+'\nreturn pictureOptions;')({WordNestEmoji:pictures,WordNestNear:near});

test('every pictured word gets two other pictures that cannot be mistaken for it',()=>{
 const seen=new Set(),words=cards.filter(c=>!seen.has(c[1])&&seen.add(c[1])).map(c=>({cat:c[0],hz:c[1],alt:c[5],en:c[5]}));
 for(const w of words.filter(w=>pictures[w.hz]))for(let n=0;n<25;n++){
  const o=pictureOptions(w,words);assert.ok(o&&o.length===3&&o.includes(w.hz),w.hz+' has no choices');
  assert.equal(new Set(o.map(x=>pictures[x])).size,3,o.join(' '));
  assert.equal(new Set(o.map(x=>pictures[x].startsWith('p:'))).size,1,'photo beside a drawing: '+o.join(' '));
  for(const a of o)for(const b of o)assert.ok(a===b||!near(a,b),a+' beside '+b);
 }
});
test('an own word never gets the photo of a list word that is spelled the same',()=>{
 assert.match(read('language-os/index.html'),/const photoOf=w=>w\.id\.startsWith\('base-'\)&&PHOTOS\.has\(w\.en\)/);
});
