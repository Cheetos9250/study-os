const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {score,right,items}=require('../language-os/wordnest-mock.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const {sections}=JSON.parse(read('language-os/hsk3-mock.json'));

test('the paper has the HSK 3 section sizes and times, with a valid answer for every question',()=>{
 assert.deepEqual(sections.map(s=>[items(s).length,s.minutes]),[[30,23],[30,30],[10,20]]);
 for(const s of sections)for(const it of items(s)){
  const c=it.o||it.bank||it.pics;
  if(c)assert.ok(it.a>=0&&it.a<c.length&&new Set(c).size===c.length,JSON.stringify(it));
  else if(!it.word)assert.match(it.a,/^\p{Script=Han}$/u);
 }
});

test('only characters from the deck and HSK list are used',()=>{
 const known=new Set(JSON.parse(read('language-os/hsk-cards.json')).filter(r=>r[0]<=3).map(r=>r[1]).join('')
  +JSON.parse(read('language-os/study-decks.json')).decks.find(d=>d.key==='zh').cards.map(c=>c[1]).join(''));
 const unknown=[...JSON.stringify(sections)].filter(c=>/\p{Script=Han}/u.test(c)&&!known.has(c));
 assert.deepEqual([...new Set(unknown)],[]);
});

test('score: all right is 300 and passes, nothing answered is 0',()=>{
 const answers={},marks={};
 for(const s of sections)items(s).forEach((it,i)=>{answers[s.id+i]=it.word?it.model[0]:it.a;if(it.word)marks[s.id+i]=true;});
 assert.deepEqual([score(sections,answers,marks).total,score(sections,answers,marks).pass],[300,true]);
 assert.deepEqual([score(sections,{}).total,score(sections,{}).pass],[0,false]);
 assert.equal(right({a:'水'},' 水。'),true);
});

test('the page loads the test and it stores nothing',()=>{
 assert.match(read('language-os/index.html'),/<script src="\.\/wordnest-mock\.js\?v=\d+"><\/script>/);
 assert.doesNotMatch(read('language-os/wordnest-mock.js'),/localStorage|sessionStorage|indexedDB/);
});
