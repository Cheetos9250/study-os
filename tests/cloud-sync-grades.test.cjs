'use strict';
/* Grades sync merges per course, per item and per field (2 Jan 2027). Made-up data only; the Worker is a fake in memory. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../scripts/study-cloud.js'),G=require('../scripts/study-grades.js');
const copy=v=>JSON.parse(JSON.stringify(v));
const item=(id,o={})=>({id,name:'Item '+id,weight:20,max:100,got:null,...o});
const course=(id,items,o={})=>({id,name:'Course '+id,credits:3,items,scale:copy(G.DEFAULT_SCALE),...o});
const doc=(...courses)=>({courses});
const edit=(d,fn)=>{const x=copy(d);fn(x.courses[0],x);return x;};
const merge=(b,l,r)=>{const before=JSON.stringify([b,l,r]),m=C.mergeGrades(b,l,r);assert.equal(JSON.stringify([b,l,r]),before,'inputs are not changed');return m;};
const BASE=doc(course('c1',[item('a'),item('b')],{grade:'B'}));

test('scores for two items of one course, typed on two devices, both stay',()=>{
 const A=edit(BASE,c=>{c.items[0].got=70;}),B=edit(BASE,c=>{c.items[1].got=85;});
 for(const [l,r] of [[A,B],[B,A]])assert.deepEqual(merge(BASE,l,r).courses[0].items.map(x=>x.got),[70,85]);
});

test('different fields of the same item and of the same course all stay',()=>{
 const A=edit(BASE,c=>{c.items[0].got=7;c.items[0].name='Quiz';c.credits=2;}),B=edit(BASE,c=>{c.items[0].max=10;c.items[0].weight=15;c.name='Renamed';c.grade='A';});
 for(const [l,r] of [[A,B],[B,A]]){const c=merge(BASE,l,r).courses[0];
  assert.deepEqual(c.items[0],{id:'a',name:'Quiz',weight:15,max:10,got:7});assert.deepEqual([c.name,c.credits,c.grade],['Renamed',2,'A']);}
});

test('the same field changed on both: the syncing device wins, a cleared score too',()=>{
 const A=edit(BASE,c=>{c.items[0].got=70;c.name='A name';c.grade='A';}),B=edit(BASE,c=>{c.items[0].got=71;c.name='B name';c.grade='C';});
 let c=merge(BASE,A,B).courses[0];assert.deepEqual([c.items[0].got,c.name,c.grade],[70,'A name','A']);
 c=merge(BASE,B,A).courses[0];assert.deepEqual([c.items[0].got,c.name,c.grade],[71,'B name','C']);
 const scored=edit(BASE,x=>{x.items[0].got=50;});
 assert.equal(merge(scored,edit(scored,x=>{x.items[0].got=null;}),A).courses[0].items[0].got,null);
 assert.equal(merge(scored,edit(scored,x=>{x.items[0].got=null;}),scored).courses[0].items[0].got,null,'cleared on one side only');
});

test('items and courses added on both devices all stay, in a steady order',()=>{
 const A=edit(BASE,(c,d)=>{c.items.push(item('9'));d.courses.push(course('7',[]));}),B=edit(BASE,(c,d)=>{c.items.push(item('5'));d.courses.push(course('3',[]));});
 const m=merge(BASE,A,B);
 assert.deepEqual(m.courses[0].items.map(x=>x.id),['a','b','5','9']);assert.deepEqual(m.courses.map(x=>x.id),['c1','3','7']);
});

test('deleted items, courses and official grades go when the other device did not edit them; an edit keeps them',()=>{
 const noItem=edit(BASE,c=>{c.items.shift();}),noGrade=edit(BASE,c=>{delete c.grade;}),other=edit(BASE,c=>{c.items[1].got=60;}),edited=edit(BASE,c=>{c.items[0].got=60;c.grade='A';});
 for(const flip of [false,true]){const mg=(l,r)=>flip?merge(BASE,r,l):merge(BASE,l,r);
  let c=mg(noItem,other).courses[0];assert.deepEqual(c.items.map(x=>[x.id,x.got]),[['b',60]]);
  assert.ok(!('grade' in mg(noGrade,other).courses[0]));
  assert.deepEqual(mg(noItem,edited).courses[0].items.map(x=>x.id).sort(),['a','b']);assert.equal(mg(noGrade,edited).courses[0].grade,'A');
  assert.deepEqual(mg(doc(),BASE).courses,[]);assert.deepEqual(mg(doc(),edited).courses,edited.courses);}
});

test('first sync (no base): items of both devices stay, a blank score never hides a filled one, this device wins a clash',()=>{
 const l=doc(course('c1',[item('a',{got:1}),item('b'),item('x')])),r=doc(course('c1',[item('a',{got:2}),item('b',{got:3}),item('y')],{grade:'A'}));
 const c=merge(null,l,r).courses[0];
 assert.deepEqual(c.items.map(x=>[x.id,x.got]),[['a',1],['b',3],['y',null],['x',null]]);assert.equal(c.grade,'A');
});

test('old data: the page tidying numbers, blanks and ids is not an edit, and nothing without an id is lost',()=>{
 const old={courses:[{name:'Old',credits:'3',scale:copy(G.DEFAULT_SCALE),items:[{name:'Q1',weight:'20'},{name:'Q2',weight:'30',max:'50',got:''},{name:'Q3',weight:'50',got:'12,5'}]}]};
 assert.deepEqual(merge(old,old,old),old,'kept exactly as stored');
 const A=G.load(JSON.stringify(old)),B=G.load(JSON.stringify(old));
 A.courses[0].items[0].got=10;                                     // A: page saved, one score
 const raw=copy(old);raw.courses[0].items[1].weight='35';raw.courses[0].items[1].got=40;
 for(const [l,r] of [[A,raw],[raw,A]]){const c=merge(old,l,r).courses[0];
  assert.deepEqual(c.items.map(x=>[x.name,Number(x.weight),x.got]),[['Q1',20,10],['Q2',35,40],['Q3',50,c.items[2].got]]);assert.equal(G.load(JSON.stringify({courses:[c]})).courses[0].items[2].got,12.5);}
 B.courses[0].items.splice(1,1);
 assert.deepEqual(merge(old,B,old).courses[0].items.map(x=>x.name),['Q1','Q3'],'deleted here, only tidied there');
 assert.deepEqual(merge(old,doc(),B).courses.length,1);assert.deepEqual(merge(old,doc(),G.load(JSON.stringify(old))).courses,[]);
 const twin=doc(course('c',[item('a',{name:'one'}),item('a',{name:'two'})]));assert.deepEqual(merge(twin,twin,twin),twin,'a repeated id keeps both rows');
});

test('merging again without edits changes nothing, also for random edits on two devices',()=>{
 let seed=7;const rnd=n=>(seed=(seed*1103515245+12345)%2147483648)%n;
 let n=100;const change=d=>{const x=copy(d);for(let i=0;i<4;i++){const c=x.courses[rnd(x.courses.length)];if(!c)break;const it=c.items[rnd(c.items.length||1)];
  [()=>{if(it)it.got=rnd(100);},()=>{if(it)it.weight=rnd(100);},()=>c.items.push(item(String(n++))),()=>{if(it)c.items.splice(c.items.indexOf(it),1);},()=>{c.grade='ABCD'[rnd(4)];},()=>{delete c.grade;}][rnd(6)]();}return x;};
 let base=doc(course('c1',[item('a'),item('b')]),course('c2',[item('a')]));
 for(let i=0;i<80;i++){const a=change(base),b=change(base),cloud=merge(base,a,base),m=merge(base,b,cloud);
  assert.equal(JSON.stringify(merge(m,m,m)),JSON.stringify(m));
  const a2=merge(cloud,cloud,m);assert.equal(JSON.stringify(a2),JSON.stringify(m),'the first device ends with the same data');base=m;}
});

/* the real syncAll() of two browsers against a compare-and-set server in memory */
function server(){const docs={};return {docs,puts:0,fetch(url,o={}){
 const res=(status,body,rev)=>({status,ok:status>=200&&status<300,headers:{get:h=>h==='X-Sync-Revision'?rev:null},json:async()=>copy(body)});
 if(/config\.json$/.test(url))return Promise.resolve(res(200,{progress_api:'https://fake.invalid'}));
 const id=(/^https:\/\/fake\.invalid\/progress\/(\w+)$/.exec(url)||[])[1];
 if(id!=='home')return Promise.resolve(res(id==='today'?200:404,{today:{}},'"0"'));
 const d=docs.home||(docs.home={rev:0,body:{home:{},grades:{}}});
 if(o.method!=='PUT')return Promise.resolve(res(200,d.body,'"'+d.rev+'"'));
 if(o.headers['If-Match']!=='"'+d.rev+'"')return Promise.resolve(res(412,{}));
 this.puts++;d.rev++;d.body=JSON.parse(o.body);return Promise.resolve(res(200,{}));}};}
function device(srv){
 const m=new Map([['study-sync-progress-key-v1',JSON.stringify({endpoint:'https://fake.invalid',key:'FAKE_TEST_KEY'})],['study-sync-auto-v1','0']]);
 const localStorage={getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>{m.set(k,String(v));},removeItem:k=>{m.delete(k);}};
 const window={STUDY_CLOUD_POPUP_ONLY:true,StudyToday:{COURSES:[],LANGS:[],loadSettings:()=>({exams:[],timetable:[],done:{},tasks:{}})},dispatchEvent(){},matchMedia:()=>({matches:false})};
 const document={hidden:true,addEventListener(){},getElementById:()=>null};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../scripts/study-cloud.js'),'utf8'),{window,document,localStorage,sessionStorage:localStorage,navigator:{webdriver:true},location:{hash:'',pathname:'/',search:''},
  fetch:(u,o)=>srv.fetch(u,o),TextEncoder,CustomEvent:class{},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0});
 return {m,get:()=>JSON.parse(m.get(G.KEY)),edit(fn){const st=G.load(m.get(G.KEY)||null);fn(st);m.set(G.KEY,JSON.stringify(st));},
  async sync(){const r=await window.StudyCloud.syncAll('test');assert.ok(Array.isArray(r),m.get('study-sync-last-v1'));return [...r];}};
}
test('two devices through the real sync: no score is lost on the cloud or on either device, and a quiet sync writes nothing',async()=>{
 const srv=server(),A=device(srv),B=device(srv);
 A.edit(st=>st.courses.push(...copy(BASE).courses));await A.sync();await B.sync();assert.deepEqual(B.get(),A.get());
 A.edit(st=>{st.courses[0].items[0].got=70;});B.edit(st=>{st.courses[0].items[1].got=85;});
 await A.sync();await B.sync();await A.sync();
 for(const d of [A.get(),B.get(),srv.docs.home.body.grades])assert.deepEqual(d.courses[0].items.map(x=>x.got),[70,85]);
 const puts=srv.puts,was=JSON.stringify([[...A.m].filter(([k])=>!/last/.test(k)),[...B.m].filter(([k])=>!/last/.test(k))]);
 assert.deepEqual([await A.sync(),await B.sync(),await A.sync()],[[],[],[]]);assert.equal(srv.puts,puts);
 assert.equal(JSON.stringify([[...A.m].filter(([k])=>!/last/.test(k)),[...B.m].filter(([k])=>!/last/.test(k))]),was);
 A.edit(st=>{st.courses[0].items.shift();delete st.courses[0].grade;});await A.sync();await B.sync();
 assert.deepEqual(B.get().courses[0].items.map(x=>x.id),['b']);assert.ok(!('grade' in B.get().courses[0]));
});
