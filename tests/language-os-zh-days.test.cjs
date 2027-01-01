'use strict';
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const Z=require('../language-os/wordnest-zh-days.js');
const DAY=86400000,src=fs.readFileSync(path.join(__dirname,'../language-os/study-integration.js'),'utf8');
/* the real scheduler of the app, on a clock the test moves */
let clock=Date.parse('2027-01-02T05:00:00Z');
const box={Date:{now:()=>clock}};vm.createContext(box);
vm.runInContext(['uStartDay','uSchedule'].map(n=>src.split('\n').find(l=>l.startsWith('function '+n+'('))).join('\n'),box);
const rate=(s,r)=>Z.schedule(s,r,box.uSchedule,box.uStartDay,clock),next=n=>{clock+=n*DAY;};

test('a word passes on the third day in a row, not before',()=>{
 let s=rate(undefined,3);assert.equal(Z.dayOf(s),1);assert.ok(!Z.passed(s));assert.equal(s.due,box.uStartDay(clock)+DAY);
 next(1);s=rate(s,3);assert.equal(Z.dayOf(s),2);assert.ok(!Z.passed(s));assert.equal(s.due,box.uStartDay(clock)+DAY);
 next(1);s=rate(s,3);assert.ok(Z.passed(s));assert.equal(s.due,box.uStartDay(clock)+3*DAY);
 next(3);s=rate(s,3);assert.ok(s.ivl>3);
});
test('Easy is no shortcut, on a new word or on day 1',()=>{
 let s=rate(undefined,4);assert.equal(s.ivl,1);next(1);s=rate(s,4);assert.equal(s.ivl,2);assert.ok(!Z.passed(s));
});
test('right again on the same day is not a new day',()=>{
 let s=rate(undefined,3);const due=s.due;s=rate(s,3);s=rate(s,4);assert.equal(Z.dayOf(s),1);assert.equal(s.due,due);
});
test('a day left out starts again from day 1',()=>{
 let s=rate(undefined,3);next(1);s=rate(s,3);next(2);s=rate(s,3);assert.equal(Z.dayOf(s),1);
});
test('a forgotten word comes back today and needs three days again, also after a long gap',()=>{
 let s={st:'rev',step:1,ease:2.5,ivl:60,lapses:0,due:clock,last:3,rl:30};
 s=rate(s,1);assert.ok(!Z.passed(s));assert.equal(s.lapses,1);assert.ok(s.due-clock<=10*60000);assert.ok(!('rl' in s));
 s=rate(s,3);assert.equal(Z.dayOf(s),1);next(1);s=rate(s,3);next(1);s=rate(s,3);assert.ok(Z.passed(s));assert.equal(s.ivl,3);
});
test('words learned under the old rule: a long gap stays passed, an old 2-day gap answered on its day goes on',()=>{
 assert.ok(Z.passed({st:'rev',ivl:4}));
 const s=rate({st:'rev',step:1,ease:2.5,ivl:2,lapses:0,due:box.uStartDay(clock),last:3},3);assert.ok(Z.passed(s));
});
test('words on day 1 or 2 come before a big backlog, so a short review a day still lets words pass',()=>{
 const run=sorted=>{
  const s={};for(let i=0;i<144;i++)s['old'+i]={st:'rev',step:1,ease:2.5,ivl:5,lapses:0,due:clock-(200-i)*DAY,last:3};
  for(let day=0;day<14;day++){
   const due=Object.keys(s).filter(k=>s[k].due<=clock).sort((a,b)=>s[a].due-s[b].due);
   for(const k of (sorted?Z.order(due,x=>s[x],box.uStartDay,clock):due).slice(0,10))s[k]=rate(s[k],3);
   for(let i=0;i<5;i++)s['new'+day+'-'+i]=rate(undefined,3);
   next(1);
  }
  return Object.keys(s).filter(k=>k.startsWith('new')&&Z.passed(s[k])).length;
 };
 assert.equal(run(false),0);assert.equal(run(true),60);
 const late={st:'rev',ivl:1,due:clock-3*DAY},today={st:'rev',ivl:2,due:box.uStartDay(clock)},old={st:'rev',ivl:9,due:clock-9*DAY};
 assert.deepEqual(Z.order([old,late,today,undefined],x=>x,box.uStartDay,clock),[today,old,late,undefined]);
});
test('hard on a new word is not a remembered day',()=>{const s=rate(undefined,2);assert.equal(Z.dayOf(s),0);});
test('no new field in an entry: progress near the sync limit must not grow',()=>{
 const old=Object.keys(box.uSchedule(undefined,4)).sort();assert.deepEqual(Object.keys(rate(undefined,3)).sort(),old);
});
test('ranks go up with passed words only and end at the top',()=>{
 assert.deepEqual(Z.RANKS.map(r=>r.hz),['学徒','书生','秀才','举人','进士','翰林','状元']);
 assert.equal(Z.rank(0).hz,'学徒');assert.equal(Z.rank(49).left,1);assert.equal(Z.rank(50).hz,'书生');assert.equal(Z.rank(1999).hz,'翰林');
 const top=Z.rank(2300);assert.equal(top.hz,'状元');assert.equal(top.next,null);assert.equal(top.part,1);
 const cards=JSON.parse(fs.readFileSync(path.join(__dirname,'../language-os/hsk-cards.json'),'utf8')).length;assert.ok(Z.RANKS.at(-1).from<=cards,'the last rank can be reached with the cards there are');
});
test('the HSK 4-6 level list matches the word bank',()=>{
 const {build}=require('../scripts/build-zh-levels.cjs'),read=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'../language-os',f),'utf8'));
 const out=build(read('bank-zh.json'),read('hsk-cards.json')),want={};for(const n in out)for(const w of out[n])want[w]=+n;
 assert.deepEqual({...require('../language-os/wordnest-levels.js')},want);
});
