// Read-only Gemini MCP Worker (workers/gemini-mcp/worker.mjs): auth, MCP handshake, tools, and GET-only upstream calls.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const TOKEN='t'.repeat(40);
const study={ans:{0:0,1:0},ats:{0:Date.UTC(2026,10,22),1:Date.UTC(2026,10,23)}};
function env(calls){
 const prog={acc:{study},eco:{study:{}},math:{study:{}},iacc:{study:{}},bmath:{study:{}},today:{today:{timetable:[{day:1,start:'09:00',end:'12:00',name:'Accounting'}]}}};
 return {MCP_READ_TOKEN:TOKEN,PROGRESS_SYNC_KEY:'k'.repeat(30),
  PROGRESS:{fetch:async req=>{calls.push({method:req.method,url:req.url,key:req.headers.get('X-Sync-Key')});const s=req.url.split('/').pop();return new Response(JSON.stringify(prog[s]),{status:200});}},
  SITE_FETCH:async u=>{const f=u.replace(/^https:\/\/cheetos9250\.github\.io\/study-os\//,'');return new Response(fs.readFileSync(path.join(root,f),'utf8'),{status:200});}};
}
const post=(w,e,body,p='/mcp/'+TOKEN,h={})=>w.fetch(new Request('https://x.workers.dev'+p,{method:'POST',headers:{'Content-Type':'application/json',...h},body:JSON.stringify(body)}),e);
let W;test.before(async()=>{require('./bank-file.cjs').writeBank();W=(await import(require('url').pathToFileURL(path.join(root,'workers/gemini-mcp/worker.mjs')).href)).default;});
test('rejects a wrong or missing token and non-POST methods',async()=>{
 const e=env([]);
 assert.equal((await post(W,e,{jsonrpc:'2.0',id:1,method:'ping'},'/mcp/'+'x'.repeat(40))).status,401);
 assert.equal((await post(W,e,{jsonrpc:'2.0',id:1,method:'ping'},'/mcp')).status,401);
 assert.equal((await post(W,e,{jsonrpc:'2.0',id:1,method:'ping'},'/mcp',{Authorization:'Bearer '+TOKEN})).status,200);
 assert.equal((await W.fetch(new Request('https://x.workers.dev/mcp/'+TOKEN),e)).status,405);
 assert.equal((await post(W,{...e,MCP_READ_TOKEN:'short'},{jsonrpc:'2.0',id:1,method:'ping'},'/mcp/short')).status,503);
});
test('initialize, notifications and tools/list follow MCP',async()=>{
 const e=env([]);
 const init=await (await post(W,e,{jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'t',version:'1'}}})).json();
 assert.equal(init.result.serverInfo.name,'study-os');assert.ok(init.result.capabilities.tools);
 assert.equal((await post(W,e,{jsonrpc:'2.0',method:'notifications/initialized'})).status,202);
 const list=await (await post(W,e,{jsonrpc:'2.0',id:2,method:'tools/list'})).json();
 assert.deepEqual(list.result.tools.map(t=>t.name),['get_questions','get_overview','get_wrong_questions','get_schedule']);
 assert.ok(list.result.tools.every(t=>t.annotations.readOnlyHint));
 const bad=await (await post(W,e,{jsonrpc:'2.0',id:3,method:'nope'})).json();assert.equal(bad.error.code,-32601);
});
test('tools read live progress with GET only and the sync key never leaves the Worker',async()=>{
 const calls=[],e=env(calls);
 const ov=await (await post(W,e,{jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'get_overview',arguments:{wrong_per_course:5}}})).json();
 const text=ov.result.content[0].text;
 assert.match(text,/## Foundations of Accounting/);assert.match(text,/2 of \d+ practice questions answered, 50% right/);assert.match(text,/## Last practice/);
 assert.doesNotMatch(text,/What I want from you/);assert.ok(!text.includes(e.PROGRESS_SYNC_KEY));
 assert.ok(calls.length>0&&calls.every(c=>c.method==='GET'&&c.key===e.PROGRESS_SYNC_KEY));
 const wq=await (await post(W,e,{jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'get_wrong_questions',arguments:{course:'acc'}}})).json();
 assert.match(wq.result.content[0].text,/wrong questions \(1 of 1\)[\s\S]*Student answered: A · Correct: [B-H]/);
 const sc=await (await post(W,e,{jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'get_schedule',arguments:{date:'2026-11-23'}}})).json();
 assert.match(sc.result.content[0].text,/09:00–12:00 Accounting/);
 const bad=await (await post(W,e,{jsonrpc:'2.0',id:4,method:'tools/call',params:{name:'get_wrong_questions',arguments:{course:'zzz'}}})).json();
 assert.equal(bad.error.code,-32602);
});
test('worker source has no secrets and the deploy workflow is manual',()=>{
 const src=fs.readFileSync(path.join(root,'workers/gemini-mcp/worker.mjs'),'utf8');
 assert.doesNotMatch(src,/method:\s*'(PUT|POST|DELETE)'/);
 const wf=fs.readFileSync(path.join(root,'.github/workflows/deploy-gemini-mcp.yml'),'utf8');
 assert.match(wf,/workflow_dispatch/);assert.match(wf,/== 'DEPLOY'/);assert.doesNotMatch(wf,/\bpush:|pull_request:/);
});
test('GET /summary: Language OS and focus time from the synced documents; missing or broken ones never stop the page',async()=>{
 const now=Date.now(),day=n=>new Date(now+7*3600000-n*86400000).toISOString().slice(0,10),past=now-1000,next=now+5*86400000;
 const bank=JSON.parse(fs.readFileSync(require('./bank-file.cjs').dest,'utf8'));
 const own=bank.hsk[3].find(x=>x[0].startsWith('hsk-'))[0],book=Object.values(bank.hsk).flat().find(x=>!x[0].startsWith('hsk-'))[0];
 const level=[1,2,3].find(n=>bank.hsk[n].some(x=>x.includes(book)));
 const docs={zh:{srs:{s:{[own]:{st:'rev',ivl:30,due:next,last:3},[book]:{st:'rev',ivl:2,due:past,last:3},'hsk-未学':{last:0,due:past}}}},
  eng:{srs:{s:{'e-1':{due:past},'e-2':{due:next},'vb/v1/word/a':{value:{seen:true,mastered:true,due:day(-3)},ts:1},'vb/v1/word/b':{value:{seen:true,due:day(0)},ts:1},'vb/v1/word/c':{value:{favorite:true},ts:1},
   ['vb/v1/day/pc/'+day(0)]:{value:{answered:6,correct:5},ts:1},['vb/v1/day/ipad/'+day(0)]:{value:{answered:4,correct:4},ts:1},['vb/v1/day/pc/'+day(1)]:{value:{answered:10,correct:6},ts:1},['vb/v1/day/pc/'+day(9)]:{value:{answered:50,correct:50},ts:1},'vb/v1/links':{value:{},ts:1}}}},
  home:{home:{tasks:[],_hskplan:{exam:'2027-12-11'},_pomolog:{days:{[day(0)]:25,[day(2)]:50,[day(20)]:100},bySub:{[day(0)]:{zh:25},[day(2)]:{acc:50}}}}}};
 const get=async over=>{const e=env([]),base=e.PROGRESS.fetch;
  e.PROGRESS={fetch:async req=>{const k=req.url.split('/').pop();return k in over?over[k]===500?new Response('x',{status:500}):over[k]===404?new Response('{}',{status:404}):new Response(JSON.stringify(over[k]),{status:200}):base(req);}};
  const r=await W.fetch(new Request('https://x.workers.dev/summary',{headers:{Authorization:'Bearer '+TOKEN}}),e);assert.equal(r.status,200);return r.text();};
 const t=await get(docs);
 assert.match(t,/HSK test day in the HSK 3 plan: 2027-12-11 \(in -?\d+ days\)/);
 assert.match(t,new RegExp('HSK 3 words studied: '+(level===3?2:1)+' of '+bank.hsk[3].length));
 if(level!==3)assert.match(t,new RegExp('HSK '+level+' words studied: 1 of '));
 assert.match(t,/Chinese cards: 2 studied, 1 known well \(.*?\), 1 due now/);
 assert.match(t,/English words: 2 practised, 1 mastered, 1 due today or earlier; English flashcards due now: 1\n/);
 assert.match(t,/10 today, 20 in the last 7 days \(75% right\); streak 2 days; last practice /);
 assert.match(t,/Minutes: 25 today, 75 in the last 7 days, 175 in all\n- Last 7 days by subject: Foundations of Accounting 50, Chinese 25/);
 assert.match(t,/## Classes on /);
 const plan=await get({...docs,zh:404,eng:404});assert.match(plan,/plan: 2027-12-11/);assert.match(plan,/No synced language progress/);
 const none=await get({zh:404,eng:404,home:404});assert.match(none,/No synced language progress/);assert.match(none,/Minutes: 0 today/);
 const broken=await get({...docs,eng:500});assert.match(broken,/Could not read the language progress/);assert.match(broken,/## Foundations of Accounting/);assert.match(broken,/## Classes on /);
});
test('GET /summary returns Markdown with a Bearer token only',async()=>{
 const e=env([]),get=h=>W.fetch(new Request('https://x.workers.dev/summary?wrong=3',{headers:h}),e);
 assert.equal((await get({})).status,401);
 const r=await get({Authorization:'Bearer '+TOKEN});assert.equal(r.status,200);assert.match(r.headers.get('Content-Type'),/markdown/);
 const t=await r.text();assert.match(t,/## Foundations of Accounting/);assert.match(t,/## Classes on \d{4}-\d{2}-\d{2}/);
 assert.equal((t.match(/## Upcoming exams/g)||[]).length,1);
 assert.equal((await W.fetch(new Request('https://x.workers.dev/summary/'+TOKEN),e)).status,404,'no token in the summary URL');
});
