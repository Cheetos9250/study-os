"use strict";
// HSK 1-3 follow the 2026 list: 300 / 200 / 500 words per level (a few of them already sit in the book lessons)
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const rows=JSON.parse(read('language-os/hsk-cards.json'));
const lessons=new Set(JSON.parse(read('language-os/study-decks.json')).decks.find(d=>d.key==='zh').cards.map(c=>c[1]));
test('levels 1-3 hold the 2026 counts (words already in the lessons make up the difference)',()=>{
 const n=l=>rows.filter(r=>r[0]===l).length;
 assert.ok(n(1)<=300&&n(1)>=290,'HSK 1 '+n(1));assert.ok(n(2)<=200&&n(2)>=190,'HSK 2 '+n(2));assert.ok(n(3)<=500&&n(3)>=480,'HSK 3 '+n(3));
 assert.ok(n(4)>1000,'More words');
});
test('spot checks of 2026 levels and the eight words added',()=>{
 const lv=new Map(rows.map(r=>[r[1],r[0]]));
 assert.equal(lv.get('苹果'),1);assert.equal(lv.get('冰激凌'),3);
 for(const w of ['没事','哪个','那个','这个','电子书','红绿灯','检票'])assert.ok(lv.has(w),w);
 assert.ok(!lessons.has('冰激凌'));
});
test('the path puts More words (in no HSK list) last and names it',()=>{
 const p=read('language-os/wordnest-path.js');
 assert.match(p,/\[1234\]/);assert.match(p,/lv<7\?lv:9/);assert.match(p,/More words/);
});
