'use strict';
/* the daily plan over a whole term, and pages that load only the live subjects (made-up dates) */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const T=require('../scripts/study-today.js');
const R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const at=iso=>T.dateStart(iso)+10*3600000; // 10:00 Bangkok
const ch=n=>'c'+n,ids=n=>Array.from({length:n},(_,i)=>ch(i+1));
const sum=(n,over={})=>({reviewNow:0,per:Object.fromEntries(ids(n).map(id=>[id,{id,label:'Chapter '+id.slice(1),cards:5,seen:0,due:0,fresh:5,quiz:10,answered:0,correct:0,...over}]))});
const S={iacc:sum(5),bmath:sum(5)};
const ex=(id,course,date,cats)=>({id,course,title:id,date,cats,confirmed:true});
const plan=(exams,day,settings)=>T.buildPlan(exams,S,settings||T.loadSettings(null),at(day)).tasks;
const kinds=(ts,id)=>ts.filter(t=>t.examId===id).map(t=>t.kind);

test('an exam of a subject without content does not silence the plan',()=>{
 const e=[ex('thai','other','2030-03-02',[]),ex('acc-mid','iacc','2030-03-06',ids(5))];
 for(const d of ['2030-02-10','2030-02-27','2030-03-01','2030-03-03'])assert.ok(kinds(plan(e,d),'acc-mid').includes('chapter'),d);
});
test('two exams on back-to-back days both stay; a later one waits',()=>{
 const e=[ex('a','iacc','2030-03-06',ids(5)),ex('b','bmath','2030-03-07',ids(5))];
 for(const d of ['2030-03-03','2030-03-04','2030-03-05']){const t=plan(e,d);assert.ok(kinds(t,'a').length,d);assert.deepEqual(kinds(t,'b'),['chapter'],d);}
 e[1].date='2030-03-12';
 assert.deepEqual(kinds(plan(e,'2030-03-04'),'b'),[]);
});
test('far from the exam: about one chapter a week, not one a day',()=>{
 const e=[ex('a','iacc','2030-03-06',ids(5))];
 assert.deepEqual(plan(e,'2030-01-10'),[]);
 const t=plan(e,'2030-02-01');assert.equal(t.length,1);assert.equal(t[0].kind,'chapter');
 const near=plan(e,'2030-02-25');assert.equal(near[0].kind,'chapter');
});
test('an exam with no chapters asks for them once, and Choose opens that exam in Calendar',()=>{
 const e=[ex('mid','bmath','2030-03-07',[]),ex('fin','bmath','2030-05-01',[])];
 assert.deepEqual(plan(e,'2030-01-10'),[],'not months ahead: the scope is not known yet');
 const t=plan(e,'2030-02-01');assert.deepEqual(t.map(x=>[x.kind,x.examId]),[['scope','mid']]);
 assert.deepEqual(kinds(plan(e,'2030-03-05'),'mid'),['final']);
 assert.match(R('index.html'),/t\.kind==='scope'\)acts='<a class="main" href="pages\/calendar\.html\?exam='\+encodeURIComponent\(t\.examId\)/);
 assert.match(R('pages/calendar.html'),/URLSearchParams\(location\.search\)\.get\('exam'\)[;,](const )?d=id&&openExam\(id\)/);
});
test('every chapter ticked early: the final review waits for the last week',()=>{
 const e=[ex('a','iacc','2030-03-06',ids(5))],st=T.loadSettings(null);st.done={a:Object.fromEntries(ids(5).map(id=>[id,'2030-02-01']))};
 assert.deepEqual(plan(e,'2030-02-10',st),[]);
 assert.deepEqual(kinds(plan(e,'2030-02-27',st),'a'),['final']);
});
test('loadLive downloads the live subjects only, once each, and reports what failed',async()=>{
 const past=c=>ex(c+' final',c,'2020-01-01',[]),got=[];
 const old={ls:globalThis.localStorage,f:globalThis.fetch};
 const def=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify({exams:['acc','eco','math'].map(past),seenDefaults:T.DEFAULT_EXAMS.map(d=>d.id)})}});
 let down=true;
 globalThis.fetch=async u=>{got.push(u);if(down&&u.includes('bmath'))return {ok:false,status:503};return {ok:true,text:async()=>R(u.split('?')[0])};};
 try{
  const data={};
  assert.deepEqual(await T.loadLive(data),['bmath']);
  assert.deepEqual(got.sort(),T.COURSES.filter(c=>c.term==='Year 1 · Term 2'&&!c.wait).map(c=>c.data+'?v='+c.v).sort());
  down=false;got.length=0;
  assert.deepEqual(await T.loadLive(data),[]);
  assert.deepEqual(got,['data/courses/bmath.js?v=8'],'only what is still missing');
  assert.deepEqual(Object.keys(data).sort(),T.COURSES.filter(c=>c.term==='Year 1 · Term 2'&&!c.wait).map(c=>c.key).sort());
 }finally{if(def)Object.defineProperty(globalThis,'localStorage',def);else delete globalThis.localStorage;globalThis.fetch=old.f;}
});
test('Home, Flashcards and Practice use it on open, on return and after a sync',()=>{
 for(const f of ['index.html','study/flashcards.html','study/practice.html']){const s=R(f);
  assert.match(s,/T\.loadLive\(data,\{saved:initial,refresh:initial|T\.loadLive\(data,\{\n saved:initial,refresh:initial/,f);assert.match(s,/if\(!document\.hidden\)pull\(\);/,f);assert.match(s,/studycloud:applied',(pull\)|[^\n]*pull\(\);\}\))/,f);
  assert.doesNotMatch(s,/T\.COURSES\.map\(c=>fetch/,f);}
});
