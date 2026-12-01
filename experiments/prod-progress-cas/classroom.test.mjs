// Classroom push (owner, 1 Dec 2026): Apps Script replaces the list with a push token; the site reads it with the sync key.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import entry,{ProductionProgressDO} from './worker.mjs';
const ORIGIN='https://cheetos9250.github.io',KEY='FAKE_PROD_KEY_TEST_ONLY_0123456789',PUSH='FAKE_PUSH_TOKEN_TEST_ONLY_012345',HOST='https://vocabloom-progress-cas-prod.kasidit09022550.workers.dev';
function fixture(extra={}){
 const objects=new Map();
 const env={PROGRESS_CAS_ENABLED:'true',PROGRESS_WRITES_ENABLED:'true',PROGRESS_MIGRATION_VERIFIED:'true',PROGRESS_SYNC_KEY:KEY,CLASSROOM_PUSH_TOKEN:PUSH,...extra,
  PROD_PROGRESS_DO:{idFromName:s=>s,get(id){if(!objects.has(id)){const d=new Map();
   objects.set(id,new ProductionProgressDO({storage:{kv:{get:k=>structuredClone(d.get(k)),put:(k,v)=>{d.set(k,structuredClone(v));}}}}));}return objects.get(id);}}};
 const req=(method,path,{headers={},body,origin=ORIGIN}={})=>entry.fetch(new Request(HOST+path,{method,headers:{...(origin?{Origin:origin}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)}),env);
 return {req,objects};
}
const T=[{id:'c1_w1',title:'Fake essay',course:'Fake course',due:'2026-12-05T23:59:00+07:00',url:'https://classroom.google.com/c/x/a/y',done:false},{id:'c1_w2',title:'Fake quiz',course:'Fake course',due:null,url:'',done:true}];
test('push needs the push token; the sync key cannot push',async()=>{
 const f=fixture();
 assert.equal((await f.req('POST','/classroom',{origin:null,body:{tasks:T}})).status,401);
 assert.equal((await f.req('POST','/classroom',{origin:null,headers:{Authorization:'Bearer '+KEY},body:{tasks:T}})).status,401);
 const r=await f.req('POST','/classroom',{origin:null,headers:{Authorization:'Bearer '+PUSH},body:{tasks:T}});
 assert.equal(r.status,200);assert.deepEqual(await r.json(),{ok:true,count:2,open:1});
});
test('read needs the sync key and returns the list',async()=>{
 const f=fixture();
 await f.req('POST','/classroom',{origin:null,headers:{Authorization:'Bearer '+PUSH},body:{tasks:T}});
 assert.equal((await f.req('GET','/classroom')).status,401);
 const j=await (await f.req('GET','/classroom',{headers:{'X-Sync-Key':KEY}})).json();
 assert.equal(j.tasks.length,2);assert.equal(j.tasks[0].title,'Fake essay');assert.ok(j.at>0);
});
test('bad lists are refused and never touch progress records',async()=>{
 const f=fixture();const P={origin:null,headers:{Authorization:'Bearer '+PUSH}};
 for(const tasks of [null,'x',[{id:'bad id',title:'t'}],[{id:'a',title:''}],[{id:'a',title:'t',url:'https://evil.example/'}],[{id:'a',title:'t',due:'tomorrow'}]])
  assert.equal((await f.req('POST','/classroom',{...P,body:{tasks}})).status,400,JSON.stringify(tasks));
 assert.deepEqual([...f.objects.keys()].filter(k=>!k.endsWith(':classroom')),[]);
});
test('no push token configured = 503',async()=>{
 const f=fixture({CLASSROOM_PUSH_TOKEN:''});
 assert.equal((await f.req('POST','/classroom',{origin:null,headers:{Authorization:'Bearer x'},body:{tasks:[]}})).status,503);
});
