import {test} from 'node:test';
import assert from 'node:assert/strict';
import entry,{ProductionProgressDO} from './worker.mjs';
const ORIGIN='https://cheetos9250.github.io',KEY='FAKE_PROD_KEY_TEST_ONLY_0123456789';
const HOST='https://vocabloom-progress-cas-prod.kasidit09022550.workers.dev';
function fixture(){
 const objects=new Map();
 const env={PROGRESS_CAS_ENABLED:'true',PROGRESS_WRITES_ENABLED:'true',PROGRESS_MIGRATION_VERIFIED:'true',PROGRESS_SYNC_KEY:KEY,
  PROD_PROGRESS_DO:{idFromName:s=>s,get(id){if(!objects.has(id)){const d=new Map();objects.set(id,new ProductionProgressDO({storage:{kv:{get:k=>d.get(k),put:(k,v)=>d.set(k,structuredClone(v))}}}));}return objects.get(id);}}};
 return (method,path,{headers={},body}={})=>entry.fetch(new Request(HOST+path,{method,headers:{Origin:ORIGIN,'X-Sync-Key':KEY,...(method==='PUT'?{'Content-Type':'application/json'}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)}),env);
}

test('scratch subject: Pencil strokes with their own schema and the larger limit',async()=>{
 const req=fixture();
 const g=await req('GET','/progress/scratch');assert.equal(g.status,200);assert.deepEqual(await g.json(),{scratch:{}});
 const v={scratch:{'acc:q1':[[2,0,0,10,10]],'eco:q2':[[2,1,1,5,5,9,9]]}};
 assert.equal((await req('PUT','/progress/scratch',{headers:{'If-Match':'"0"'},body:v})).status,200);
 assert.equal((await req('PUT','/progress/scratch',{headers:{'If-Match':'"0"'},body:v})).status,409,'stale revision');
 assert.deepEqual(await (await req('GET','/progress/scratch')).json(),v);
 assert.equal((await req('PUT','/progress/scratch',{headers:{'If-Match':'"1"'},body:{...v,other:{}}})).status,400,'no other keys');
 assert.equal((await req('PUT','/progress/scratch',{headers:{'If-Match':'"1"'},body:{scratch:[]}})).status,400,'scratch is a record');
 assert.equal((await req('PUT','/progress/scratch',{headers:{'If-Match':'"1"'},body:{scratch:{big:'x'.repeat(1_950_000)}}})).status,413,'over the limit');
 assert.equal((await req('PUT','/progress/scratch',{headers:{'If-Match':'"1"'},body:{scratch:{big:'x'.repeat(1_200_000)}}})).status,200,'1.2 MB fits');
 assert.equal((await req('PUT','/progress/acc',{headers:{'If-Match':'"0"'},body:{scratch:{}}})).status,400,'course keeps its schema');
});
