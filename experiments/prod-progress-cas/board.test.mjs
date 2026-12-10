import {test} from 'node:test';
import assert from 'node:assert/strict';
import entry,{ProductionProgressDO} from './worker.mjs';

const ORIGIN='https://cheetos9250.github.io';
const KEY='FAKE_PROD_KEY_TEST_ONLY_0123456789';
const HOST='https://vocabloom-progress-cas-prod.kasidit09022550.workers.dev';
function fixture(){
 const objects=new Map(),writes=[];
 const env={PROGRESS_CAS_ENABLED:'true',PROGRESS_SYNC_KEY:KEY,PROD_PROGRESS_DO:{idFromName:s=>s,get(id){
  if(!objects.has(id))objects.set(id,new ProductionProgressDO({storage:{kv:{get:()=>undefined,put:k=>writes.push(k)}}}));
  return objects.get(id);
 }}};
 const req=(method,path,body,key=KEY)=>entry.fetch(new Request(HOST+path,{method,headers:{Origin:ORIGIN,'X-Sync-Key':key,'Content-Type':'application/json'},
  body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body)}),env);
 return {req,writes,objects};
}

test('a stroke posted by the iPad is read by the computer, once',async()=>{
 const {req,writes,objects}=fixture();
 const empty=await (await req('GET','/board?after=0')).json();
 assert.deepEqual(empty.events,[]);
 assert.equal((await req('POST','/board',{p:[[0,0],[0.5,1]]})).status,200);
 assert.equal((await req('POST','/board',{next:true})).status,200);
 const all=await (await req('GET','/board?after=0')).json();
 assert.deepEqual(all.events,[{n:1,p:[[0,0],[0.5,1]]},{n:2,next:true}]);
 assert.equal(all.epoch,empty.epoch);
 assert.deepEqual((await (await req('GET','/board?after=1')).json()).events,[{n:2,next:true}]);
 assert.deepEqual(writes,[],'nothing is written to storage');
 assert.deepEqual([...objects.keys()],['vocabloom:production-progress:v1:board'],'progress objects are not touched');
});

test('the board needs the key, keeps only recent strokes and refuses bad input',async()=>{
 const {req}=fixture();
 assert.equal((await req('GET','/board?after=0',undefined,'wrong')).status,401);
 assert.equal((await req('POST','/board',{p:[[0,0],[1,1]]},'wrong')).status,401);
 assert.equal((await req('PUT','/board',{})).status,405);
 for(const bad of [{},{p:[[0,0]]},{p:[[0,0],[2,0]]},{p:[[0,0],['1',0]]},{p:Array(301).fill([0,0])},'nope'])
  assert.equal((await req('POST','/board',bad)).status,400,JSON.stringify(bad).slice(0,40));
 assert.equal((await req('POST','/board','x'.repeat(9000))).status,413);
 for(let i=0;i<45;i++)await req('POST','/board',{p:[[0,0],[1,1]]});
 const {events,seq}=await (await req('GET','/board?after=0')).json();
 assert.equal(events.length,40);assert.equal(seq,45);
});

test('a computer signed in with a session token can read the board, without a storage write per poll',async()=>{
 const stores=new Map();let writes=0;
 const env={PROGRESS_CAS_ENABLED:'true',PROGRESS_SYNC_KEY:KEY,PROD_PROGRESS_DO:{idFromName:s=>s,get(id){
  if(!stores.has(id)){const d=new Map();stores.set(id,new ProductionProgressDO({storage:{kv:{get:k=>structuredClone(d.get(k)),put:(k,v)=>{writes++;d.set(k,structuredClone(v));}}}}));}
  return stores.get(id);
 }}};
 const req=(method,path,headers={},body)=>entry.fetch(new Request(HOST+path,{method,headers:{Origin:ORIGIN,...headers},body:body&&JSON.stringify(body)}),env);
 const {code,poll}=await (await req('POST','/pair/start')).json();
 assert.equal((await req('POST','/pair/approve',{'X-Sync-Key':KEY},{code})).status,200);
 const {token}=await (await req('POST','/pair/poll',{'X-Pair-Poll':poll})).json();
 const before=writes;
 for(let i=0;i<3;i++)assert.equal((await req('GET','/board?after=0',{'X-Sync-Key':token})).status,200);
 assert.equal(writes,before);
});

test('the computer sets the guide character; it is kept apart from the strokes',async()=>{
 const {req,writes}=fixture();
 const read=async()=>(await req('GET','/board?after=0')).json();
 assert.equal((await read()).guide,'');
 assert.equal((await req('POST','/board',{guide:'国'})).status,200);
 assert.deepEqual([(await read()).guide,(await read()).events,(await read()).seq],['国',[],0]);
 assert.equal((await req('POST','/board',{guide:''})).status,200);
 assert.equal((await read()).guide,'');
 for(const bad of ['国家','a','<'])assert.equal((await req('POST','/board',{guide:bad})).status,400,bad);
 assert.deepEqual(writes,[]);
});

test('the next stroke number travels with the guide; nonsense becomes 0',async()=>{
 const {req}=fixture();
 for(const [sent,got] of [[3,3],[-1,0],['2',0],[500,0]]){
  await req('POST','/board',{guide:'话',at:sent});
  assert.equal((await (await req('GET','/board?after=0')).json()).at,got,String(sent));
 }
});
