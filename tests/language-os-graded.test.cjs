'use strict';
/* The 61 graded stories of the Read page (language-os/graded, 24 Dec 2026) */
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),dir=path.join(root,'language-os','graded'),read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const {tokens,units,sameReading}=require('../language-os/wordnest-read.js'),{number,story}=require('../scripts/build-graded.cjs'),{DICT}=require('../scripts/build-tatoeba.cjs');
const index=JSON.parse(read('index.json')),HAN=/\p{Script=Han}/u;

test('the list has 61 stories, HSK 1 to 6, each with its own file',()=>{
 assert.equal(index.length,61);
 assert.deepEqual([...new Set(index.map(r=>r[1]))],[1,2,3,4,5,6]);
 assert.deepEqual(fs.readdirSync(dir).filter(f=>f!=='index.json'&&f!=='LICENSE.md').sort(),index.map(r=>r[0]+'.json').sort());
});

test('every word has pinyin and a meaning, every line an English translation',()=>{
 const bad=[];
 for(const [id,level,title,en] of index){const s=JSON.parse(read(id+'.json'));
  assert.deepEqual([s.level,s.title,s.en],[level,title,en]);
  for(const [words,english] of s.lines){
   assert.match(english,/[A-Za-z0-9]/);assert.ok(words.length);
   for(const w of words){
    if(typeof w==='string'){if(HAN.test(w))bad.push(w);continue;}
    if(!HAN.test(w[0])||!/^[A-Za-zÀ-ǜ̄́̌̀'’ -]+$/.test(w[1])||!w[2]&&!DICT.has(w[0]))bad.push(w.join(' '));
   }
  }}
 assert.deepEqual(bad,[]);
});

test('numbers are worked out',()=>{
 for(const [w,n] of [['二十四','24'],['两千五百','2,500'],['一九六二','1962'],['二〇一六年','the year 2016'],['七八百','700 or 800'],['第三十七','number 37'],['十五万','150,000'],['一亿','100,000,000'],['很多','']])assert.equal(number(w),n,w);
});

test('an unknown part of the book stops the build',()=>{
 assert.throws(()=>story('x',1,'{"type":"meta"}\n{"type":"table"}'),/unknown part/);
});

test('list lines work like text lines, and punctuation stays with its word',()=>{
 const t=tokens([['他','tā'],'：','“',['好','hǎo','good'],'！','”','3D',['打印','dǎyìn']],new Map());
 assert.deepEqual(t[3],{hz:'好',py:'hǎo',gl:'good'});
 assert.deepEqual(units(t).map(u=>u.map(x=>x.hz).join('')),['他：','“好！”','3D','打印']);
 assert.deepEqual(units(t).flat().map(x=>x.k),[0,1,2,3,4,5,6,7]);
});

test('a card explains a word only when it is read the same way',()=>{
 for(const [a,b,same] of [['shàng','shang',true],['chūlái','chūlai',true],['kōng','kòng',false],['hái','huán',false],['nǚ','nü',true],['nǚ','nu',false],['Běijīng','běi jīng',true]])assert.equal(sameReading(a,b),same,a+' '+b);
});

test('a graded story shows its source and licence',()=>{
 const js=fs.readFileSync(path.join(root,'language-os','wordnest-read.js'),'utf8');
 assert.match(js,/bilingual-zh-en-book/);assert.match(js,/licenses\/by\/4\.0/);assert.match(js,/s\.id\?CREDIT/);
});
