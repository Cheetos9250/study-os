'use strict';
/* Language OS content added 24 Dec 2026: 12 stories, 12 grammar pages, 60 English words */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {tokens}=require('../language-os/wordnest-read.js'),{merge}=require('../language-os/wordnest-hsk.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..','language-os',f),'utf8'),J=f=>JSON.parse(read(f)),HAN=/\p{Script=Han}/u;
const html=read('index.html'),rows=html.match(/const RAW = `\r?\n([\s\S]*?)\r?\n`/)[1].split(/\r?\n/).map(l=>l.split('|'));
const py=new Map(merge(J('study-decks.json').decks.find(d=>d.key==='zh'),J('hsk-cards.json')).cards.map(c=>[c[1],c[7][1]]));
const stories=J('stories.json'),topics=J('grammar.json');

/* ids are base-<line number>: a line put in between would move the owner's progress to another word */
const FIRST='apple bicycle umbrella luggage recipe headphones calendar sunrise bakery passport ingredient neighborhood routine groceries appointment journey opportunity conversation improve challenge assignment lecture deadline scholarship research presentation syllabus campus library seminar attendance revision internship certificate transcript semester collaborate analyze priority budget revenue expense profit invoice investment audit asset liability equity transaction savings balance forecast interest market contract inventory depreciation receivable'.split(' ');
test('the first 59 English words keep their place, new words come after them',()=>{
 assert.deepEqual(rows.slice(0,59).map(r=>r[0]),FIRST);assert.ok(rows.length>=119);
});
test('every English word: six fields, a known topic, its own word and meaning, once in its example',()=>{
 const cats=[...html.match(/const CATEGORIES = \[([\s\S]*?)\n\];/)[1].matchAll(/id:'(\w+)'/g)].map(m=>m[1]);
 for(const r of rows){assert.equal(r.length,6,r[0]);assert.ok(cats.includes(r[4]),r[0]);assert.equal((r[2].match(new RegExp('\\b'+r[0]+'\\b','gi'))||[]).length,1,r[2]);}
 for(const i of [0,1])assert.equal(new Set(rows.map(r=>r[i])).size,rows.length);
 const fresh=rows.slice(59).map(r=>r[3]);assert.equal(new Set(fresh).size,fresh.length);
 for(const e of fresh)assert.ok(!rows.slice(0,59).some(r=>r[3]===e),e);
});
test('a new built-in word steps aside for a word the owner already has',()=>{
 const src=html.match(/const allWords=[^\n]*/)[0],all=data=>new Function('BASE_WORDS','data',src+';return allWords();')(rows.map((r,i)=>({id:'base-'+(i+1),en:r[0]})),data);
 const ids=all({custom:[{id:'c1',en:'Hotel'}],notion:[{id:'n1',en:'ferry'},{id:'n2',en:'apple'}]}).filter(w=>/^(hotel|ferry|apple)$/i.test(w.en)).map(w=>w.id);
 assert.deepEqual(ids.sort(),['base-1','c1','n1']);assert.equal(all({}).length,rows.length);
 /* the owner's word came later: the studied built-in word and its progress stay */
 const id='base-'+(rows.findIndex(r=>r[0]==='ferry')+1);
 assert.deepEqual(all({notion:[{id:'n1',en:'ferry'}],progress:{[id]:{seen:true}}}).filter(w=>w.en==='ferry').map(w=>w.id),[id]);
});
test('particles and words with two readings have the right pinyin in stories and grammar',()=>{
 const want={得:'de',着:'zhe',了:'le',还:'hái',长:'cháng',都:'dōu',教:'jiāo',喂:'wéi',把:'bǎ',吗:'ma',觉得:'jué de',睡觉:'shuì jiào'};
 for(const l of [...stories.flatMap(s=>s.lines.map(x=>x[0])),...topics.flatMap(t=>[...t.examples.map(x=>x[0]),t.mistake[2],...t.quiz.map(q=>q[1])])])
  for(const t of tokens(l,py)){if(want[t.hz])assert.equal(t.py,want[t.hz],l);if(HAN.test(t.hz))assert.doesNotMatch(t.py,/\//,l);}
});
test('another word order in a story uses exactly the characters of its line',()=>{
 const han=s=>[...s].filter(c=>HAN.test(c)).sort().join('');let n=0;
 for(const [zh,,alt] of stories.flatMap(s=>s.lines))for(const a of alt||[]){n++;assert.equal(han(a),han(tokens(zh,py).map(t=>t.hz).join('')),a);}
 assert.ok(n>=9);
});
test('stories and grammar cover HSK 1 to 3, and no two topics share a key word',()=>{
 for(const lv of [1,2,3]){assert.ok(stories.filter(s=>s.level===lv).length>=6);assert.ok(topics.some(t=>t.level===lv));}
 const keys=topics.flatMap(t=>t.keys);assert.equal(new Set(keys).size,keys.length);
});
