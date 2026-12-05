// Gemini MCP Worker: whole-system read tools (repo code/docs/Workers/data, chapters, question search) and secret safety.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),CB=require('../scripts/build-code-bundle.cjs');
const TOKEN='t'.repeat(40);
const study={ans:{0:0},ats:{0:Date.UTC(2026,10,22)}};
let W,code;const raw=[];
function env(){
 const prog={acc:{study},eco:{study:{}},math:{study:{}},today:{today:{}}};
 return {MCP_READ_TOKEN:TOKEN,PROGRESS_SYNC_KEY:'k'.repeat(30),
  PROGRESS:{fetch:async req=>{const s=req.url.split('/').pop();return new Response(JSON.stringify(prog[s]),{status:200});}},
  SITE_FETCH:async u=>new Response(fs.readFileSync(path.join(root,u.replace(/^https:\/\/cheetos9250\.github\.io\/study-os\//,'')),'utf8')),
  RAW_FETCH:async u=>{raw.push(u);const p=decodeURIComponent(u.replace(/^https:\/\/raw\.githubusercontent\.com\/Cheetos9250\/study-os\/[^/]+\//,''));return new Response(fs.readFileSync(path.join(root,p),'utf8'));}};
}
const call=async(name,args)=>(await (await W.fetch(new Request('https://x.workers.dev/mcp/'+TOKEN,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),env())).json());
const text=r=>r.result.content[0].text;
test.before(async()=>{const b=require('./bank-file.cjs');b.writeCode();b.writeBank();code=JSON.parse(fs.readFileSync(b.codeDest,'utf8'));W=(await import(path.join(root,'workers/gemini-mcp/worker.mjs'))).default;});

test('bundle has code, docs, Workers and data but no secret files or design-tool folders',()=>{
 const ps=code.files.map(f=>f.p);
 for(const p of ['AGENTS.md','index.html','scripts/study-course-engine.js','workers/gemini-mcp/worker.mjs','experiments/prod-progress-cas/worker.mjs','.github/workflows/deploy-gemini-mcp.yml','data/courses/acc.js'])assert.ok(ps.includes(p),p);
 assert.ok(!ps.some(p=>/^(\.claude|\.impeccable|changelog\.d)\//.test(p)));
 assert.ok(!ps.some(p=>/(^|\/)(\.dev\.vars|\.env)/.test(p)||/\.(png|pdf|woff2?)$/.test(p)));
 assert.ok(code.files.filter(f=>f.text).every(f=>f.size<=CB.MAX_INLINE));
 assert.match(code.guide,/system map/);assert.match(code.guide,/workers\/gemini-mcp\/README\.md/);
});
test('secret-looking names are excluded and token-shaped text is redacted',()=>{
 for(const p of ['.dev.vars','workers/x/.dev.vars','.env','.env.local','a/key.pem','secrets.json'])assert.equal(CB.included(p),false,p);
 assert.equal(CB.included('scripts/study-cloud.js'),true);
 const r=CB.redact('a ghp_'+'x'.repeat(36)+' b AIza'+'y'.repeat(35)+' c sk-ant-'+'z'.repeat(30)+'\n-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----');
 assert.equal(r.n,4);assert.doesNotMatch(r.text,/ghp_x|AIzay|sk-ant-z|abc/);
});
test('system map, list, read with pages, search',async()=>{
 assert.match(text(await call('get_system_map',{})),/Cloudflare Workers[\s\S]*## Folders in this copy/);
 const ls=text(await call('list_files',{prefix:'workers/'}));assert.match(ls,/workers\/gemini-mcp\/worker\.mjs/);assert.doesNotMatch(ls,/scripts\//);
 const rd=text(await call('read_file',{path:'./workers/gemini-mcp/wrangler.jsonc'}));assert.match(rd,/^# workers\/gemini-mcp\/wrangler\.jsonc — lines 1–\d+ of \d+/);assert.match(rd,/\n1  /);
 const p1=text(await call('read_file',{path:'scripts/study-course-engine.js',max_lines:10}));assert.match(p1,/lines 1–10 of/);assert.match(p1,/start_line 11/);
 assert.match(text(await call('read_file',{path:'scripts/study-course-engine.js',start_line:11,max_lines:5})),/lines 11–15/);
 const sc=text(await call('search_code',{query:'MCP_READ_TOKEN',prefix:'workers/'}));assert.match(sc,/workers\/gemini-mcp\/worker\.mjs:\d+/);
 assert.match(text(await call('search_code',{query:'zzqqxx-no-such-text'})),/No matches/);
});
test('large files are read from GitHub at the build commit; unknown paths are refused',async()=>{
 const big=code.files.find(f=>!f.text&&f.p.startsWith('data/'));assert.ok(big,'a large data file');
 raw.length=0;const t=text(await call('read_file',{path:big.p,max_lines:3}));
 assert.match(t,new RegExp('lines 1–'));assert.equal(raw.length,1);assert.ok(raw[0].includes('/'+code.sha+'/'));
 const no=await call('read_file',{path:'.dev.vars'});assert.equal(no.error.code,-32602);
 const up=await call('read_file',{path:'../../etc/passwd'});assert.equal(up.error.code,-32602);
});
test('list_chapters and search_questions read the bank with the student result',async()=>{
 const ch=text(await call('list_chapters',{course:'acc'}));assert.match(ch,/^# Accounting \(acc\): \d+ questions/);assert.match(ch,/1 answered, (0|100)% right/);
 const all=text(await call('list_chapters',{}));assert.match(all,/# Economics \(eco\)/);
 const sq=text(await call('search_questions',{query:'inventory',course:'acc',limit:3}));assert.match(sq,/"inventory": 3 of \d+ questions/);assert.match(sq,/Correct: [A-H]/);
 assert.equal((await call('search_questions',{query:'x',course:'acc'})).error.code,-32602);
});
test('deploy workflow builds the code bundle and the tools stay read-only',()=>{
 const wf=fs.readFileSync(path.join(root,'.github/workflows/deploy-gemini-mcp.yml'),'utf8');
 assert.match(wf,/build-code-bundle\.cjs workers\/gemini-mcp\/code\.json/);assert.match(wf,/gemini-mcp-code\.test\.cjs/);
 const src=fs.readFileSync(path.join(root,'workers/gemini-mcp/code-tools.mjs'),'utf8');
 assert.doesNotMatch(src,/method:\s*'(PUT|POST|DELETE|PATCH)'/);assert.doesNotMatch(src,/env\.|PROGRESS_SYNC_KEY|MCP_READ_TOKEN/);
 assert.match(fs.readFileSync(path.join(root,'.gitignore'),'utf8'),/workers\/gemini-mcp\/code\.json/);
});
test('the Google Doc summary tells the Gemini app where the questions and code Docs are',async()=>{
 const r=await W.fetch(new Request('https://x.workers.dev/summary',{headers:{Authorization:'Bearer '+TOKEN}}),env());
 const t=await r.text();assert.equal(r.status,200);
 assert.match(t,/## More Study OS files[\s\S]*tab Questions = every practice question \(\d+\)[\s\S]*Study OS code – index/);
});
