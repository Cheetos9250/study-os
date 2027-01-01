'use strict';
/* Term 2 courses (24 Dec 2026): Intermediate Accounting 1 (iacc) and Foundation Mathematics for Business (bmath). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const T=require('../scripts/study-today.js'),B=require('../scripts/study-progress-backup.js');
const NEW=T.COURSES.filter(c=>c.term==='Year 1 · Term 2');
test('both courses are listed with their own keys',()=>{
 assert.deepEqual(NEW.map(c=>[c.key,c.full,c.name]),[['iacc','IACC','Intermediate Accounting 1'],['bmath','BMATH','Foundation Mathematics for Business']]);
 for(const c of NEW){for(const k of ['study-'+c.key,c.mark+'-srs',c.mark+'-typ']){assert.ok(B.keys.includes(k),k);assert.doesNotMatch(B.labelForKey(k),/undefined|Unknown/);}
  assert.match(read('pages/progress-restore.html'),new RegExp(c.key+':"[^"]+"'));assert.match(read('pages/progress-restore.html'),new RegExp('"'+c.mark+'":"'));}
});
test('content is complete: every chapter has a summary, cards and 10+ questions, all well formed',()=>{
 for(const c of NEW){const D=T.parseCourseData(read(c.data)),ids=new Set(D.cats.map(x=>x[0])),seen=new Set();
  assert.equal(D.key,c.key);assert.equal(D.markKey,c.mark);assert.equal(D.title,c.name);
  for(const id of ids){assert.ok(D.sum.some(s=>s.cat===id),id);assert.ok(D.cards.filter(x=>x[0]===id).length>=5,id);assert.ok(D.quiz.filter(q=>q[0]===id).length>=10,c.key+id);}
  D.quiz.forEach((q,i)=>{assert.ok(ids.has(q[0]));assert.equal(new Set(q[2]).size,4,'options '+i);assert.ok(q[2][q[3]]!==undefined&&q[4],'answer '+i);assert.ok(!seen.has(q[1]),q[1]);seen.add(q[1]);});
  assert.equal(new Set(D.cards.map(x=>x[4])).size,D.cards.length);
  D.sum.forEach(s=>(s.rows||[]).forEach(r=>assert.equal(r.length,2,s.h+': the page shows two columns')));}
});
test('sync: a Worker without the new courses is skipped, the other subjects still sync',async()=>{
 const store=new Map([['study-iacc','{"ans":{"0":0},"ats":{"0":5}}']]),hit=[],put=[];
 const ls={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 store.set('study-sync-progress-key-v1',JSON.stringify({endpoint:'https://p.example',key:'k'.repeat(30)}));
 const fetchMock=async(u,o)=>{u=String(u);if(/config\.json/.test(u))return new Response(JSON.stringify({progress_api:'https://p.example'}));
  if(u.endsWith('/pair/session'))return new Response(JSON.stringify({token:'pst_'+'a'.repeat(64),expires:Date.now()+12*3600000}));
  const id=u.split('/').pop();if(o&&o.method==='PUT'){put.push(id);return new Response('{}',{status:200,headers:{'X-Sync-Revision':'"1"'}});}
  hit.push(id);return id==='iacc'||id==='bmath'?new Response('{}',{status:404}):new Response('{}',{status:200,headers:{'X-Sync-Revision':'"0"'}});};
 const win={localStorage:ls,StudyToday:T,location:{href:'https://x.example/',origin:'https://x.example',pathname:'/',search:'',hash:''},addEventListener(){},dispatchEvent(){},CustomEvent:class{},fetch:fetchMock};
 const ctx={window:win,location:win.location,navigator:{},localStorage:ls,fetch:fetchMock,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,TextEncoder,URL,console,Response,CustomEvent:class{},
  document:{hidden:false,readyState:'complete',addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null}};
 ctx.globalThis=win;vm.runInNewContext(read('scripts/study-cloud.js'),ctx);
 await win.StudyCloud.syncAll('test');
 assert.ok(hit.includes('iacc')&&hit.includes('bmath'));assert.ok(hit.includes('extra'),'the loop reached the last subject: '+hit);
 assert.ok(!put.includes('iacc'));assert.equal(store.get('study-iacc'),'{"ans":{"0":0},"ats":{"0":5}}');
});
test('grades and classes by name reach the right course',()=>{
 const f=/function courseKey\(name\)\{.*\}/.exec(read('pages/grades.html'))[0],key=new Function(f+';return courseKey;')();
 assert.deepEqual(['Intermediate Accounting 1','Foundation Mathematics for Business','Foundations of Accounting','Mathematics for Life'].map(key),['iacc','bmath','acc','math']);
});
test('an exam link gives an exam saved as Other its subject and chapters, without a second copy',()=>{
 const src=/function importExams\(text\)\{[^]*?(?=\nif\(\/\^#exams=)/.exec(read('pages/calendar.html'))[0],line={textContent:''};
 const settings={exams:[{id:'a',title:'Sample midterm',date:'2027-02-10',course:'other',cats:[],confirmed:false}]};
 const run=new Function('T','settings','save','$',src+'\nreturn importExams;')(T,settings,()=>true,()=>line);
 const link='#exams='+Buffer.from(JSON.stringify([{title:'Sample midterm',date:'2027-02-10',course:'iacc',cats:['c1','c2']}])).toString('base64url');
 run(link);assert.deepEqual(settings.exams.map(e=>[e.id,e.course,e.cats]),[['a','iacc',['c1','c2']]]);assert.match(line.textContent,/Linked 1/);
 run(link);assert.equal(settings.exams.length,1);assert.match(line.textContent,/already/);
});
