import {test} from 'node:test';
import assert from 'node:assert/strict';
import entry,{ProductionProgressDO} from './worker.mjs';

const ORIGIN='https://cheetos9250.github.io',KEY='FAKE_PROD_KEY_TEST_ONLY_0123456789';
const HOST='https://vocabloom-progress-cas-prod.kasidit09022550.workers.dev';
function fixture(){
 const objects=new Map(),data=new Map();
 const env={PROGRESS_CAS_ENABLED:'true',PROGRESS_SYNC_KEY:KEY,
  PROD_PROGRESS_DO:{idFromName:s=>s,get(id){if(!objects.has(id)){const d=new Map();data.set(id,d);
   objects.set(id,new ProductionProgressDO({storage:{kv:{get:k=>structuredClone(d.get(k)),put:(k,v)=>{d.set(k,structuredClone(v));}}}}));}return objects.get(id);}}};
 const req=(method,path,{headers={},body,cf,ip='192.0.2.10',userAgent='Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'}={})=>{
  const request=new Request(HOST+path,{method,headers:{Origin:ORIGIN,'CF-Connecting-IP':ip,'User-Agent':userAgent,...headers},body:body===undefined?undefined:JSON.stringify(body)});
  if(cf)Object.defineProperty(request,'cf',{value:cf});
  return entry.fetch(request,env);
 };
 return {req,data};
}
const realNow=Date.now;
test.afterEach(()=>{Date.now=realNow;});

test('approval requires the matching code and pending returns request details',async()=>{
 const f=fixture(),requestedAt=realNow();
 Date.now=()=>requestedAt;
 const started=await f.req('POST','/pair/start',{cf:{country:'TH'}});
 assert.equal(started.status,201);
 const {code}=await started.json();
 const pending=await f.req('POST','/pair/pending',{headers:{'X-Sync-Key':KEY}});
 const request=(await pending.json()).pending[0];
 assert.equal(request.code,code);
 assert.deepEqual({device:request.device,country:request.country,requestedAt:request.requestedAt},
  {device:'iPad · Safari',country:'TH',requestedAt});

 const wrong=code==='000000'?'000001':'000000';
 assert.equal((await f.req('POST','/pair/approve',{headers:{'X-Sync-Key':KEY},body:{code:wrong}})).status,404);
 assert.equal((await f.req('POST','/pair/approve',{headers:{'X-Sync-Key':KEY},body:{code}})).status,200);
});

test('pairing starts are limited per client IP for ten minutes',async()=>{
 const f=fixture();
 for(let i=0;i<5;i++)assert.equal((await f.req('POST','/pair/start')).status,201);
 assert.equal((await f.req('POST','/pair/start')).status,429);
 assert.equal((await f.req('POST','/pair/start',{ip:'192.0.2.11'})).status,201,'another client has its own limit');
 Date.now=()=>realNow()+10*60_000;
 assert.equal((await f.req('POST','/pair/start')).status,201,'the window expires');
});
