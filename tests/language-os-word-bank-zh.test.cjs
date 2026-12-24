const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {bankWords,deckMatches}=require('../language-os/wordnest-zh-dict.js'),{merge}=require('../language-os/wordnest-hsk.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),json=p=>JSON.parse(read(p));
const rows=json('language-os/bank-zh.json'),thai=json('language-os/zh-thai.json');
const deck=merge(json('language-os/study-decks.json').decks.find(d=>d.key==='zh'),json('language-os/hsk-cards.json')).cards.map(c=>({hz:c[1],py:c[7][1],en:thai[c[1]],mid:c[4]}));

test('the bank has every HSK 4, 5 and 6 word of the 2026 syllabus once',()=>{
 const n={};for(const r of rows)n[r[0]]=(n[r[0]]||0)+1;
 assert.deepEqual(n,{4:972,5:1547,6:1684});
 assert.equal(new Set(rows.map(r=>r[1])).size,rows.length);
});

test('a word with a flashcard has no second copy; every other word is complete',()=>{
 const have=new Set(deck.map(w=>w.hz));
 for(const r of rows){
  assert.equal(r.length,have.has(r[1])?2:5,r[1]);
  if(r.length===2)continue;
  assert.match(r[2],/^[a-zāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜ ]+$/,r[1]);
  assert.match(r[3],/[\u0E00-\u0E7F]/,r[1]);assert.match(r[4],/[A-Za-z]/,r[1]);
  const han=[...r[1]],syl=r[2].split(' ').length;
  assert.ok(syl===han.length||(/儿$/.test(r[1])&&syl===han.length-1),r[1]+' '+r[2]);
 }
});

test('bank words use the flashcard when there is one, and are marked when there is none',()=>{
 const all=bankWords(rows,deck);
 assert.equal(all.length,rows.length);
 const by=new Map(all.map(x=>[x.w.hz,x.w]));
 assert.equal(by.get('安排').mid,'hsk-安排');assert.ok(!by.get('安排').bank);
 const secret=by.get('秘密');assert.ok(secret.bank);
 assert.deepEqual(deckMatches('mimi',[secret]),[secret]);assert.deepEqual(deckMatches('ความลับ',[secret]),[secret]);
});

test('readings that the source list had wrong stay right',()=>{
 const py=Object.fromEntries(rows.map(r=>[r[1],r[2]]));
 for(const [w,p] of Object.entries({落:'luò',圈:'quān',散:'sàn',尽:'jìn',下载:'xià zài',策略:'cè lüè',地道:'dì dao',倒车:'dào chē'}))assert.equal(py[w],p,w);
});

test('a bank word never gets a review schedule, and the bank is not loaded at the start',()=>{
 const g=read('language-os/wordnest-zh-games.js'),rec=g.slice(g.indexOf(' function record('),g.indexOf(' function store('));
 assert.ok(rec.indexOf('if(w.bank)return;')>0&&rec.indexOf('if(w.bank)return;')<rec.indexOf('uReadSrs'));
 const d=read('language-os/wordnest-zh-dict.js');
 assert.equal(d.split('bank-zh.json?v=').length,2);
 assert.match(d,/const SOURCE='Sources: .*complete-hsk-vocabulary.*CC-CEDICT.*CC BY-SA 4\.0/);assert.equal(d.split("+SOURCE+").length,3);          // the level list and the search results
 assert.doesNotMatch(read('language-os/index.html')+read('sw.js'),/bank-zh/);
});
