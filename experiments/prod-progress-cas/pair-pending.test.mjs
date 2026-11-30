// iPad popup: only the key holder can list codes still waiting; approved or expired codes disappear.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import entry,{ProductionProgressDO} from './worker.mjs';

const ORIGIN='https://cheetos9250.github.io',KEY='FAKE_PROD_KEY_TEST_ONLY_0123456789',HOST='https://vocabloom-progress-cas-prod.kasidit09022550.workers.dev';
function fixture(){
 const objects=new Map();
 const env={PROGRESS_CAS_ENABLED:'true',PROGRESS_WRITES_ENABLED:'true',PROGRESS_MIGRATION_VERIFIED:'true',PROGRESS_SYNC_KEY:KEY,
  PROD_PROGRESS_DO:{idFromName:s=>s,get(id){if(!objects.has(id)){const d=new Map();
   objects.set(id,new ProductionProgressDO({storage:{kv:{get:k=>structuredClone(d.get(k)),put:(k,v)=>{d.set(k,structuredClone(v));}}}}));}return objects.get(id);}}};
 const req=(method,path,{headers={},body}={})=>entry.fetch(new Request(HOST+path,{method,headers:{Origin:ORIGIN,...headers},body:body===undefined?undefined:JSON.stringify(body)}),env);
 return {req};
}
const realNow=Date.now;
test.afterEach(()=>{Date.now=realNow;});

test('pending lists waiting codes for the key holder only',async()=>{
 const f=fixture();
 const {code}=await (await f.req('POST','/pair/start')).json();
 assert.equal((await f.req('POST','/pair/pending')).status,401,'no key');
 assert.equal((await f.req('POST','/pair/pending',{headers:{'X-Sync-Key':'pst_'+'a'.repeat(64)}})).status,401,'unknown session');
 const r=await f.req('POST','/pair/pending',{headers:{'X-Sync-Key':KEY}});
 assert.equal(r.status,200);
 const j=await r.json();
 assert.deepEqual(j.pending.map(p=>p.code),[code]);
 assert.ok(!JSON.stringify(j).includes('pp_'),'poll tokens are never listed');
 await f.req('POST','/pair/approve',{headers:{'X-Sync-Key':KEY},body:{code}});
 assert.deepEqual((await (await f.req('POST','/pair/pending',{headers:{'X-Sync-Key':KEY}})).json()).pending,[],'approved code is gone');
 await f.req('POST','/pair/start');
 Date.now=()=>realNow()+6*60_000;
 assert.deepEqual((await (await f.req('POST','/pair/pending',{headers:{'X-Sync-Key':KEY}})).json()).pending,[],'expired code is gone');
});

test('a signed-in computer (session token) cannot list or approve',async()=>{
 const f=fixture();
 const s=await (await f.req('POST','/pair/start')).json();
 await f.req('POST','/pair/approve',{headers:{'X-Sync-Key':KEY},body:{code:s.code}});
 const {token}=await (await f.req('POST','/pair/poll',{headers:{'X-Pair-Poll':s.poll}})).json();
 assert.equal((await f.req('POST','/pair/pending',{headers:{'X-Sync-Key':token}})).status,403);
});
