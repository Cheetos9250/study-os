const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {merge}=require('../language-os/wordnest-hsk.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const rows=JSON.parse(read('language-os/hsk-cards.json'));
const zh=()=>JSON.parse(read('language-os/study-decks.json')).decks.find(d=>d.key==='zh');

test('every HSK row has a level, characters, pinyin, Thai and English, once',()=>{
 for(const r of rows){
  assert.ok([1,2,3,4].includes(r[0]),r[1]);   // 4 = More words
  assert.match(r[1],/^\p{Script=Han}+$/u);
  assert.ok(r[3]===''||/[\u0e00-\u0e7f]/.test(r[3]),r[1]);   // Thai is optional (never shown)
  assert.ok(r[2]&&r[4],r[1]);
 }
 assert.equal(new Set(rows.map(r=>r[1])).size,rows.length);
});

test('merge keeps the lesson cards and adds each new word once',()=>{
 const before=zh(),d=merge(zh(),rows);
 assert.deepEqual(d.cards.slice(0,before.cards.length),before.cards);
 assert.equal(new Set(d.cards.map(c=>c[4])).size,d.cards.length);
 assert.ok(d.cards.length>1000);
 assert.equal(merge(d,rows).cards.length,d.cards.length);
 assert.deepEqual(d.cats.slice(-4).map(c=>c[1]),['HSK 1','HSK 2','HSK 3','More words']);
});

test('progress for every card still fits in cloud sync (340 KB)',()=>{
 const s={};
 for(const c of merge(zh(),rows).cards)s[c[4]]={st:'rev',step:1,ease:2.5,ivl:365,lapses:12,ts:1800000000000,due:1830000000000,rl:30,last:4};
 assert.ok(Buffer.byteLength(JSON.stringify({s,m:{day:1800000000000,newDone:20},lim:20}))<300000);
});

test('the page loads the HSK words',()=>{
 assert.match(read('language-os/index.html'),/<script src="\.\/wordnest-hsk\.js\?v=\d+"><\/script>/);
});
