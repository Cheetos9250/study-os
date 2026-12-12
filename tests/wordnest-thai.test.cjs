const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {merge,addThai}=require('../language-os/wordnest-hsk.js');
const read=p=>JSON.parse(fs.readFileSync(path.join(__dirname,'..',p),'utf8'));
const zh=()=>read('language-os/study-decks.json').decks.find(d=>d.key==='zh');
const thai=read('language-os/zh-thai.json');

test('every Chinese card has a Thai meaning',()=>{
 for(const c of merge(zh(),read('language-os/hsk-cards.json')).cards)assert.match(thai[c[1]]||'',/[\u0E00-\u0E7F]/,c[1]);
});

test('only the Thai shows, English is kept unseen, ids stay',()=>{
 const before=zh().cards[0],d=addThai(addThai(zh(),thai),thai),c=d.cards[0];
 assert.equal(c[4],before[4]);
 assert.equal(c[5],thai[c[1]]);
 assert.equal(c[8],before[5]);
 for(const i of [2,6])assert.equal(c[i],before[i].split('\n')[0]+'\n'+thai[c[1]]);
});
