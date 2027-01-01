import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import entry,{ProductionProgressDO} from './worker.mjs';

const KEY='FAKE_PROD_KEY_TEST_ONLY_0123456789';
const HOST='https://'+readFileSync(new URL('./worker.mjs',import.meta.url),'utf8').match(/const PROD_HOST='([^']+)'/)[1];
function fixture(){
 const objects=new Map(),data=new Map();
 const env={PROGRESS_CAS_ENABLED:'true',PROGRESS_WRITES_ENABLED:'true',PROGRESS_MIGRATION_VERIFIED:'true',PROGRESS_SYNC_KEY:KEY,
  PROD_PROGRESS_DO:{idFromName:s=>s,get(id){if(!objects.has(id)){const d=new Map();data.set(id,d);
   objects.set(id,new ProductionProgressDO({storage:{kv:{get:k=>structuredClone(d.get(k)),put:(k,v)=>{d.set(k,structuredClone(v));}}}}));}return objects.get(id);}}};
 const req=(method,path,{headers={},body,origin=null}={})=>entry.fetch(new Request(HOST+path,{method,
  headers:{...(origin?{Origin:origin}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)}),env);
 return {req,data};
}
const realNow=Date.now;
test.afterEach(()=>{Date.now=realNow;});

test('a saved key exchanges for a 12-hour session, which can be renewed once',async()=>{
 const f=fixture();
 assert.equal((await f.req('POST','/pair/session')).status,401,'the exchange needs an existing credential');
 assert.equal((await f.req('POST','/pair/session',{headers:{'X-Sync-Key':'wrong'}})).status,401);
 const first=await f.req('POST','/pair/session',{headers:{'X-Sync-Key':KEY}});
 assert.equal(first.status,200);
 const a=await first.json();
 assert.match(a.token,/^pst_[a-f0-9]{64}$/);
 assert.ok(a.expires>Date.now()+11*3600000&&a.expires<=Date.now()+12*3600000+1000);
 const renewed=await f.req('POST','/pair/session',{headers:{'X-Sync-Key':a.token}});
 assert.equal(renewed.status,200);
 const b=await renewed.json();
 assert.notEqual(b.token,a.token);
 assert.ok(b.expires>Date.now()+11*3600000&&b.expires<=Date.now()+12*3600000+1000);
 assert.equal((await f.req('GET','/progress/acc',{headers:{'X-Sync-Key':a.token}})).status,401,'renewal invalidates the previous session');
 assert.equal((await f.req('GET','/progress/acc',{headers:{'X-Sync-Key':b.token}})).status,200);
 const saved=JSON.stringify([...f.data.get('vocabloom:production-progress:v1:pairing')]);
 assert.ok(!saved.includes(a.token)&&!saved.includes(b.token),'only token hashes are persisted');
});

test('an expired session cannot renew, while the key can start another session',async()=>{
 const f=fixture(),start=Date.now();
 const first=await (await f.req('POST','/pair/session',{headers:{'X-Sync-Key':KEY}})).json();
 Date.now=()=>start+12*3600000+1000;
 assert.equal((await f.req('POST','/pair/session',{headers:{'X-Sync-Key':first.token}})).status,401);
 Date.now=realNow;
 const next=await f.req('POST','/pair/session',{headers:{'X-Sync-Key':KEY}});
 assert.equal(next.status,200);
 assert.notEqual((await next.json()).token,first.token);
});
