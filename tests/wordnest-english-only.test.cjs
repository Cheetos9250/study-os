const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {merge}=require('../language-os/wordnest-hsk.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const THAI=/[\u0E00-\u0E7F]/;
const zh=()=>JSON.parse(read('language-os/study-decks.json')).decks.find(d=>d.key==='zh');

test('the Chinese side has no Thai: lesson cards, HSK cards, stories, practice test',()=>{
 const deck=merge(zh(),JSON.parse(read('language-os/hsk-cards.json')));
 for(const c of deck.cards)assert.doesNotMatch(JSON.stringify(c),THAI,c[1]);
 assert.doesNotMatch(JSON.stringify(deck),THAI);
 for(const f of ['stories.json','hsk3-mock.json','hsk3-mock-2.json'])assert.doesNotMatch(read('language-os/'+f),THAI,f);
});

test('lesson card ids did not change, so review progress is kept',()=>{
 const ids=zh().cards.map(c=>c[4]);
 assert.equal(ids.length,279);
 assert.equal(new Set(ids).size,279);
 assert.equal(ids[0],'zr-1');assert.ok(ids.includes('z7-151'));
});

test('every lesson card still has an English meaning',()=>{
 for(const c of zh().cards)assert.match(c[5],/[A-Za-z0-9]/,c[1]);
});
