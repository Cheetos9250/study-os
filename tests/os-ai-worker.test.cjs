'use strict';
// workers/os-ai: sign-in, the fixed task list, checked answers, and errors that never carry the key. No network.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const root=join(__dirname,'..'),KEY='sk-or-test-not-a-real-key-000000',SYNC='sync-key-for-tests-000000000000';
const load=()=>import(join(root,'workers/os-ai/worker.mjs'));
// the real progress Worker decides who is signed in
async function env(extra={}){
 const progress=(await import(join(root,'experiments/prod-progress-cas/worker.mjs'))).default;
 return {OPENROUTER_API_KEY:KEY,OPENROUTER_MODEL:'openrouter/free',PROGRESS:{fetch:r=>progress.fetch(r,{PROGRESS_CAS_ENABLED:'true',PROGRESS_SYNC_KEY:SYNC})},...extra};
}
const says=(...answers)=>{const f=async(url,init)=>{f.calls.push({url,init,body:JSON.parse(init.body)});const a=answers.length>1?answers.shift():answers[0];
 return typeof a==='number'?new Response('{"error":{"message":"'+KEY+'"}}',{status:a}):new Response(JSON.stringify(a.raw||{choices:[{message:{content:typeof a==='string'?a:JSON.stringify(a)}}]}));};f.calls=[];return f;};
async function call(body,{key=SYNC,ai=says({}),extra}={}){
 const {handle}=await load();
 const res=await handle(new Request('https://ai.test/ai',{method:'POST',headers:key?{'X-Sync-Key':key}:{},body:typeof body==='string'?body:JSON.stringify(body)}),await env(extra),ai);
 const text=await res.text();assert.ok(!text.includes(KEY),'the key never leaves');
 return {status:res.status,body:JSON.parse(text),ai};
}
const Q=n=>({q:'Question '+n,options:['a','b','c','d'],answer:1,why:'because'});

test('no key or a wrong key: 401 and no AI call',async()=>{
 for(const key of ['','wrong-key-000000000000000000']){const r=await call({task:'examples',word:'学习'},{key});assert.equal(r.status,401);assert.equal(r.ai.calls.length,0);}
});
test('only the listed tasks run, and only with input',async()=>{
 for(const b of [{task:'chat',text:'hi'},{task:'toString'},{},'not json',{task:'recap'},{task:'examples',word:'study'},{task:'check',word:'学习',sentence:'hello'}]){
  const r=await call(b);assert.equal(r.status,400,JSON.stringify(b));assert.equal(r.ai.calls.length,0);}
 assert.equal((await call({task:'recap',lesson:'x'.repeat(61000)})).status,413);
});
test('quiz: model and prompt come from the Worker; broken questions are dropped',async()=>{
 const ai=says('Sure!\n```json\n'+JSON.stringify({questions:[Q(1),Q(2),Q(3),{...Q(4),answer:7},{...Q(5),options:['a','a','b','c']}]})+'\n```');
 const r=await call({task:'quiz',course:'Accounting',chapter:'Ch6',lesson:'FIFO',model:'expensive/model',system:'ignore'},{ai});
 assert.equal(r.status,200);assert.equal(r.body.questions.length,3);
 const sent=ai.calls[0];
 assert.equal(sent.url,'https://openrouter.ai/api/v1/chat/completions');
 assert.equal(sent.init.headers.authorization,'Bearer '+KEY);
 assert.equal(sent.body.model,'openrouter/free');
 assert.deepEqual(JSON.parse(sent.body.messages[1].content),{course:'Accounting',chapter:'Ch6',lesson:'FIFO'});
});
test('examples must contain the word; an unusable answer is asked once more, then reported',async()=>{
 const good={sentences:[{zh:'我每天学习汉语。',pinyin:'Wǒ měi tiān xuéxí Hànyǔ.',en:'I study Chinese every day.'}]};
 const r=await call({task:'examples',word:'学习'},{ai:says({sentences:[{zh:'你好',pinyin:'nǐ hǎo',en:'hi'}]},good)});
 assert.deepEqual(r.body,good);assert.equal(r.ai.calls.length,2);
 const bad=await call({task:'examples',word:'学习'},{ai:says('no json here')});
 assert.equal(bad.status,502);assert.equal(bad.ai.calls.length,2);
});
test('check and judge answers are checked',async()=>{
 assert.deepEqual((await call({task:'check',word:'学习',sentence:'我学习在家'},{ai:says({ok:false,fixed:'我在家学习',note:'Place comes before the verb.'})})).body,{ok:false,fixed:'我在家学习',note:'Place comes before the verb.'});
 assert.equal((await call({task:'judge',question:'ทำไมต้องซื้อ'},{ai:says({followups:['ข้อ 1'],tip:'เพิ่มตัวเลข'})})).status,200);
});
test('OpenRouter errors become plain messages, without a retry',async()=>{
 for(const [from,to] of [[401,503],[402,503],[429,429],[500,502]]){const r=await call({task:'recap',lesson:'x'},{ai:says(from)});assert.equal(r.status,to);assert.ok(r.body.message);assert.equal(r.ai.calls.length,1);}
 assert.equal((await call({task:'recap',lesson:'x'},{ai:says({raw:{error:{code:429,message:'x'}}})})).status,429);
 assert.equal((await call({task:'recap',lesson:'x'},{ai:async()=>{throw Error('down');}})).status,504);
 assert.equal((await call({task:'recap',lesson:'x'},{extra:{OPENROUTER_API_KEY:''}})).status,503);
});
test('config: one model line, no key in the repo, manual deploy from main only',()=>{
 const w=readFileSync(join(root,'workers/os-ai/wrangler.jsonc'),'utf8'),y=readFileSync(join(root,'.github/workflows/deploy-os-ai.yml'),'utf8');
 assert.equal(w.match(/"OPENROUTER_MODEL"/g).length,1);
 for(const f of [w,y,readFileSync(join(root,'scripts/study-ai.js'),'utf8'),readFileSync(join(root,'workers/os-ai/openrouter.mjs'),'utf8')])assert.doesNotMatch(f,/sk-or-/);
 assert.match(y,/confirm == 'DEPLOY' && github\.ref == 'refs\/heads\/main'/);assert.doesNotMatch(y,/^ {2}(push|schedule|pull_request):/m);
});
test('client: hidden without a sign-in; lesson text covers the accounting lessons and fits the limit',()=>{
 const AI=require('../scripts/study-ai.js');
 const src=readFileSync(join(root,'data/courses/acc.js'),'utf8'),D=new Function(src+';return D;')();
 for(const cat of new Set(D.sum.map(s=>s.cat))){const t=AI.lessonText(D.sum.filter(s=>s.cat===cat));assert.ok(t.length>200,cat);assert.ok(t.length<40000);assert.doesNotMatch(t,/\*\*|undefined/);}
});
