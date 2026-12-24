'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {tokens}=require('../language-os/wordnest-read.js'),{forWord}=require('../language-os/wordnest-grammar.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),HAN=/\p{Script=Han}/u;
const topics=JSON.parse(read('language-os/grammar.json'));
const lookup=new Map(JSON.parse(read('language-os/hsk-cards.json')).map(r=>[r[1],r[2]]));
for(const c of JSON.parse(read('language-os/study-decks.json')).decks.find(d=>d.key==='zh').cards)lookup.set(c[1],c[7][1]);
const lines=t=>[...t.examples.map(x=>x[0]),t.mistake[1],t.mistake[2],...t.quiz.flatMap(q=>q.slice(1))];

test('every grammar topic is complete: pattern, 3 examples, a mistake, 5 questions',()=>{
 assert.equal(new Set(topics.map(t=>t.id)).size,topics.length);
 for(const t of topics){
  assert.ok(t.title&&t.en&&t.keys.length&&t.form.length>=3,t.id);
  assert.equal(t.examples.length,3,t.id);assert.equal(t.mistake.length,4,t.id);assert.equal(t.quiz.length,5,t.id);
  for(const [zh] of t.examples)assert.ok(t.keys.some(k=>zh.split(/[ :]/).includes(k)),t.id+': '+zh);
 }
});
test('every word has pinyin, and a line has the three words a question needs',()=>{
 for(const t of topics)for(const l of lines(t)){
  const han=tokens(l,lookup).filter(x=>HAN.test(x.hz));
  assert.deepEqual(han.filter(x=>!x.py).map(x=>x.hz),[],t.id+': '+l);assert.ok(han.length>=3,l);
 }
});
test('a question has three different answers and never repeats an example',()=>{
 for(const t of topics)for(const [en,...z] of t.quiz){
  assert.equal(z.length,3,en);assert.equal(new Set(z).size,3,en);
  assert.ok(!t.examples.some(x=>x[0]===z[0]),z[0]);
 }
});
test('a tapped word finds its topic, other words find none',()=>{
 assert.equal(forWord(topics,'虽然').id,'suiran');assert.equal(forWord(topics,'我'),undefined);assert.equal(forWord(null,'把'),undefined);
});
