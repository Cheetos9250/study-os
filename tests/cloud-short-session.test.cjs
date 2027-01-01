const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const source=fs.readFileSync(path.join(__dirname,'..','scripts','study-cloud.js'),'utf8');
const ENDPOINT='https://sync.test';
const OLD_KEY='legacy-test-key';
const TOKEN='pst_'+'a'.repeat(64);
const RENEWED='pst_'+'b'.repeat(64);
const progressKey='study-sync-progress-key-v1';
function response(status,value,revision){
 return {status,ok:status>=200&&status<300,json:async()=>value,
  headers:{get:name=>name==='X-Sync-Revision'?revision:null}};
}
function browser(saved,fetch){
 const values=new Map(Object.entries(saved||{})),writes=[];
 const localStorage={getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>{writes.push([k,v]);values.set(k,String(v));},removeItem:k=>values.delete(k)};
 const location={pathname:'index.html',search:'',hash:'',replace(){}};
 const document={hidden:true,addEventListener(){}};
 const window={STUDY_CLOUD_POPUP_ONLY:true,prompt:()=>'',dispatchEvent(){},
  location,StudyToday:{COURSES:[],LANGS:[],loadSettings:v=>JSON.parse(v||'{}')}};
 vm.runInNewContext(source,{window,document,localStorage,fetch,Date,location,TextEncoder,CustomEvent:function(){},setTimeout,clearTimeout,setInterval,clearInterval});
 return {window,values,writes};
}

test('an existing stored key migrates once and sync continues using only the short session',async()=>{
 const progress=JSON.stringify({exams:[{id:'local-progress'}]});
 const requests=[];
 const fetch=async(url,options={})=>{
  requests.push({url,headers:options.headers||{}});
  if(String(url).includes('data/config.json'))return response(200,{progress_api:ENDPOINT,api:''});
  if(url===ENDPOINT+'/pair/session')return response(200,{token:TOKEN,expires:Date.now()+12*3600000});
  if(url===ENDPOINT+'/progress/today'){
   if(options.method==='PUT')return response(200,{ok:true});
   return response(200,{today:{}},'"1"');
  }
  if(/\/progress\/(home|scratch|extra)$/.test(url))return response(404,{});
  throw Error('unexpected request '+url);
 };
 const b=browser({
  [progressKey]:JSON.stringify({endpoint:ENDPOINT,key:OLD_KEY}),
  'studyos.today.v1':progress,
  'study-acc':JSON.stringify({ans:{q1:1}})
 },fetch);
 const credentials=await b.window.StudyCloud.creds();
 assert.deepEqual(JSON.parse(JSON.stringify(credentials)),{api:ENDPOINT,key:TOKEN});
 const stored=JSON.parse(b.values.get(progressKey));
 assert.equal(stored.key,TOKEN);
 assert.ok(stored.exp>Date.now()&&stored.exp<=Date.now()+12*3600000+1000);
 await b.window.StudyCloud.syncAll('test');
 assert.deepEqual(JSON.parse(b.values.get('studyos.today.v1')).exams,[{id:'local-progress'}],'local study progress remains stored');
 assert.equal(b.values.get('study-acc'),JSON.stringify({ans:{q1:1}}));
 assert.ok(requests.some(r=>r.url===ENDPOINT+'/progress/today'&&r.headers['X-Sync-Key']===TOKEN));
 assert.ok(!requests.some(r=>r.url.includes('/progress/')&&r.headers['X-Sync-Key']===OLD_KEY));
 assert.ok(!b.writes.some(([k,v])=>k===progressKey&&v.includes(OLD_KEY)));
});

test('a session nearing expiry rotates, while an expired session asks for sign-in without touching progress',async()=>{
 const requests=[];
 const fetch=async(url,options={})=>{
  requests.push({url,headers:options.headers||{}});
  if(String(url).includes('data/config.json'))return response(200,{progress_api:ENDPOINT,api:''});
  if(url===ENDPOINT+'/pair/session')return response(200,{token:RENEWED,expires:Date.now()+12*3600000});
  throw Error('unexpected request '+url);
 };
 const b=browser({[progressKey]:JSON.stringify({endpoint:ENDPOINT,key:TOKEN,exp:Date.now()+5*60000}),
  'studyos.today.v1':'{"exams":[{"id":"keep"}]}'},fetch);
 const current=await b.window.StudyCloud.creds();
 assert.deepEqual(JSON.parse(JSON.stringify(current)),{api:ENDPOINT,key:RENEWED});
 assert.equal(JSON.parse(b.values.get(progressKey)).key,RENEWED);
 assert.ok(requests.some(r=>r.url===ENDPOINT+'/pair/session'&&r.headers['X-Sync-Key']===TOKEN));

 const expired=browser({[progressKey]:JSON.stringify({endpoint:ENDPOINT,key:TOKEN,exp:Date.now()-1}),
  'studyos.today.v1':'{"exams":[{"id":"keep"}]}'},fetch);
 assert.equal(await expired.window.StudyCloud.creds(),null);
 assert.equal(expired.values.has(progressKey),false);
 assert.equal(expired.values.get('studyos.today.v1'),'{"exams":[{"id":"keep"}]}');
});

test('an old credential rejected during migration is cleared without removing progress',async()=>{
 const progress='{"ans":{"saved":1}}';
 const fetch=async(url)=>{
  if(String(url).includes('data/config.json'))return response(200,{progress_api:ENDPOINT,api:''});
  if(url===ENDPOINT+'/pair/session')return response(401,{error:'Unauthorized'});
  throw Error('unexpected request '+url);
 };
 const b=browser({[progressKey]:JSON.stringify({endpoint:ENDPOINT,key:OLD_KEY}),
  'study-acc':progress},fetch);
 assert.equal(await b.window.StudyCloud.creds(),null);
 assert.equal(b.values.has(progressKey),false);
 assert.equal(b.values.get('study-acc'),progress);
});

test('a stale tab 401 does not remove a session renewed in another tab',async()=>{
 const requests=[];
 let b;
 const fetch=async(url,options={})=>{
  requests.push({url,headers:options.headers||{}});
  if(String(url).includes('data/config.json'))return response(200,{progress_api:ENDPOINT,api:''});
  if(url===ENDPOINT+'/progress/today'){
   b.values.set(progressKey,JSON.stringify({endpoint:ENDPOINT,key:RENEWED,exp:Date.now()+12*3600000}));
   return response(401,{error:'Unauthorized'});
  }
  throw Error('unexpected request '+url);
 };
 b=browser({[progressKey]:JSON.stringify({endpoint:ENDPOINT,key:TOKEN,exp:Date.now()+6*3600000})},fetch);
 assert.equal(await b.window.StudyCloud.syncAll('test'),null);
 assert.equal(JSON.parse(b.values.get(progressKey)).key,RENEWED);
 assert.equal(requests.find(r=>r.url===ENDPOINT+'/progress/today').headers['X-Sync-Key'],TOKEN);
});

test('manual key entry and pairing save only validated session tokens',()=>{
 assert.match(source,/function saveSession\(r\)/);
 assert.match(source,/exchangeSession\(k\)/);
 assert.match(source,/r\.status === 200 && saveSession\(r\)/);
 assert.doesNotMatch(source,/ls\.set\(PROGRESS_LSK,\s*J\(\{\s*endpoint:\s*api,\s*key:\s*k/);
});
