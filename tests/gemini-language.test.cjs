// Language OS and reading time in the overview (workers/gemini-mcp/language.mjs).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),TOKEN='t'.repeat(40),NOW=Date.UTC(2027,0,1,5);          // 1 Jan 2027, 12:00 in Bangkok
const T=require('../scripts/study-today.js'),rows=require('../language-os/hsk-cards.json');
const zhDeck=()=>T.parseCourseData(fs.readFileSync(path.join(root,'data/courses/zh.js'),'utf8'));
const day=(answered,correct)=>({kind:'day',value:{answered,correct,ids:[]},ts:1});
const srs=s=>({study:{ans:{},ats:{}},srs:{s,m:{day:0,newDone:0}}});
let L,W;test.before(async()=>{require('./bank-file.cjs').writeBank();const load=f=>import(require('url').pathToFileURL(path.join(root,'workers/gemini-mcp',f)).href);L=await load('language.mjs');W=(await load('worker.mjs')).default;});

test('adds up devices, counts only studied words, and finds an HSK 3 word kept under its lesson card',()=>{
 const book=zhDeck().cards.find(c=>rows.some(r=>r[0]===3&&r[1]===c[1])),own=rows.find(r=>r[0]===3&&!zhDeck().cards.some(c=>c[1]===r[1]));
 assert.ok(book&&own);
 const md=L.languageMarkdown({D:zhDeck(),
  eng:srs({'vb/v1/day/a/2027-01-01':day(10,8),'vb/v1/day/b/2027-01-01':day(5,2),'vb/v1/day/a/2026-12-31':day(5,5),'vb/v1/studyday/a/2027-01-01':day(99,99),
   'vb/v1/word/w1':{value:{seen:true},ts:1},'vb/v1/word/w2':{value:{favorite:true},ts:1},e1:{due:1,ts:1,last:3},e2:{due:NOW+1e9,ts:1,last:3}}),
  zh:srs({[book[4]]:{due:1,ts:1,last:3},['hsk-'+own[1]]:{due:NOW+1e9,ts:1,last:3},'hsk-爱':{due:NOW+1e9,ts:1,last:0},'hsk-gone':{due:NOW+1e9,ts:1,last:3}}),
  home:{home:{_hskplan:{exam:'2027-03-14'},_pomolog:{days:{'2027-01-01':50,'2026-12-30':25,'2026-11-01':500},bySub:{'2027-01-01':{acc:25,'private key':5}},logs:{'2027-01-01':[{t:1,n:'private note'}]}}},grades:{}}},NOW);
 assert.match(md,/Answers today: 15 \(both/);assert.match(md,/last 7 days: 20 \(2027-01-01: 15, 2026-12-31: 5\), 75% right/);assert.match(md,/Streak: 2 days/);
 assert.match(md,/English: 1 words practised, 1 flashcards due/);assert.match(md,/Chinese: 2 words studied, 1 flashcards due/);
 assert.match(md,/HSK 3 words studied: 2 of 487/);assert.match(md,/HSK 3 test date: 2027-03-14 \(in 72 days\)/);
 assert.match(md,/Today: 50 minutes/);assert.match(md,/Last 7 days: 75 minutes \(2027-01-01: 50, 2026-12-30: 25\)/);
 assert.match(md,/By subject, last 7 days: Foundations of Accounting 25, other 5, no subject chosen 45 minutes/);assert.doesNotMatch(md,/private/);
});
test('what cannot be read or was never synced says so instead of 0',()=>{
 const none=L.languageMarkdown({eng:null,zh:null,home:null,D:null},NOW);
 assert.equal((none.match(/not available/gi)||[]).length,4);assert.doesNotMatch(none,/\b0\b/);
 const empty=L.languageMarkdown({eng:srs({}),zh:srs({}),home:{home:{_pomolog:{days:{}}},grades:{}},D:null},NOW);
 assert.match(empty,/Answers and English words: nothing synced yet/);assert.match(empty,/Chinese and HSK 3 words: not available/);assert.match(empty,/test date: none chosen/);assert.match(empty,/Today: 0 minutes/);
});
test('GET /summary has the section once, before the classes, and survives a failing language document',async()=>{
 const env=(bad,eng={})=>({MCP_READ_TOKEN:TOKEN,PROGRESS_SYNC_KEY:'k'.repeat(30),
  PROGRESS:{fetch:async r=>{const s=r.url.split('/').pop();assert.equal(r.method,'GET');if(bad&&['eng','zh','home'].includes(s))return new Response('x',{status:500});
   return Response.json(s==='today'?{today:{}}:s==='home'?{home:{_pomolog:{days:{}}},grades:{}}:srs(s==='eng'?eng:{}));}},
  SITE_FETCH:async u=>new Response(fs.readFileSync(path.join(root,u.replace(/^https:\/\/cheetos9250\.github\.io\/study-os\//,'')),'utf8'))});
 const get=e=>W.fetch(new Request('https://x/summary',{headers:{Authorization:'Bearer '+TOKEN}}),e);
 const ok=await (await get(env())).text();
 assert.equal(ok.split('## Language OS').length,2);assert.match(ok,/HSK 3 words: nothing synced yet/);
 assert.ok(ok.indexOf('## Last practice')<ok.indexOf('## Language OS')&&ok.indexOf('## Reading time')<ok.indexOf('## Classes on'));
 const r=await get(env(true));assert.equal(r.status,200);assert.match(await r.text(),/Answers and English words: not available/);
 const odd=await get(env(false,{'vb/v1/day/a/2027-01-01':day({toString:0},0)}));assert.equal(odd.status,200);assert.match(await odd.text(),/## Language OS and reading time\n\n- Not available/);
});
