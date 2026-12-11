const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {tokens}=require('../language-os/wordnest-read.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const stories=JSON.parse(read('language-os/stories.json'));
const deck=JSON.parse(read('language-os/study-decks.json')).decks.find(d=>d.key==='zh').cards;
const lookup=new Map(JSON.parse(read('language-os/hsk-cards.json')).map(r=>[r[1],r[2]]));
for(const c of deck)lookup.set(c[1],c[7][1]);

test('tokens keep pinyin written after a colon, spaces included',()=>{
 assert.deepEqual(tokens('我 叫 小明:xiǎo míng ， 好',new Map([['我','wǒ']])),
  [{hz:'我',py:'wǒ'},{hz:'叫',py:''},{hz:'小明',py:'xiǎo míng'},{hz:'，',py:''},{hz:'好',py:''}]);
});

test('every word in every story has pinyin, and every line an English translation',()=>{
 const missing=[];
 for(const s of stories)for(const [zh,en] of s.lines){
  assert.match(en,/[A-Za-z]{2}/);
  for(const t of tokens(zh,lookup))if(/\p{Script=Han}/u.test(t.hz)&&!t.py)missing.push(t.hz);
 }
 assert.deepEqual([...new Set(missing)],[]);
});

test('stories only use characters from the deck and HSK list',()=>{
 const known=new Set([...lookup.keys()].join(''));
 const unknown=stories.flatMap(s=>s.lines.flatMap(l=>[...l[0].replace(/:[^⺀-￿]+/g,'')].filter(c=>/\p{Script=Han}/u.test(c)&&!known.has(c))));
 assert.deepEqual([...new Set(unknown)],[]);
});

test('the page loads the stories',()=>{
 assert.match(read('language-os/index.html'),/<script src="\.\/wordnest-read\.js\?v=\d+"><\/script>/);
});
