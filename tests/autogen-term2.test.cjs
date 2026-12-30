/* Automatic questions, ready for term 2 (25 Dec 2026): time limit, cut-off answers, one-press setup, plain-text math, way to the page. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),INBOX=read('workers/inbox/study-os-inbox.gs'),AUTO=read('workers/inbox/study-os-autogen.gs');
const md=(s,c,n)=>'Subject: '+s+'\nChapter: '+c+'\n'+Array.from({length:n},(_,i)=>'\n---\nQuestion: '+c+' number '+i+'?\nA) a\nB) b\nC) c\nD) d\nAnswer: '+'ABCD'[i%4]+'\nExplanation: because '+i+'.\n').join('');
/* reply(call number, prompt) → {s: seconds the call takes, code, error, text, finish} */
function world(reply,props){
 let now=Date.UTC(2026,11,25);const files=[],calls=[],log=[],triggers=[],iter=a=>{let i=0;return{hasNext:()=>i<a.length,next:()=>a[i++]};};
 class Clock extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
 props=Object.assign({GEMINI_API_KEY:'k-test'},props);
 const mk=(name,text)=>{const t=now,f={name,text,getName:()=>name,getLastUpdated:()=>new Date(t),getMimeType:()=>'text/plain',getBlob:()=>({getDataAsString:()=>f.text}),setContent:s=>{f.text=s;}};return f;};
 const dir={getFiles:()=>iter(files.slice()),getFilesByName:n=>iter(files.filter(f=>f.name===n)),createFile:(n,s)=>{const f=mk(n,s);files.push(f);return f;},getUrl:()=>'u'};
 const ctx={DriveApp:{getFoldersByName:()=>iter([dir])},MimeType:{GOOGLE_DOCS:'docs',PLAIN_TEXT:'text/plain'},Logger:{log:m=>log.push(m)},Date:Clock,
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v;}})},
  Utilities:{formatDate:()=>'2026-12-25',sleep:ms=>{now+=ms;}},Session:{getScriptTimeZone:()=>'Asia/Bangkok'},
  UrlFetchApp:{fetch:(url,o)=>{const m=/my (.+?) course, chapter "(.+?)"/.exec(JSON.parse(o.payload).contents[0].parts[0].text);calls.push({chapter:m[2],at:now,timeout:o.timeoutSeconds});
   const r=Object.assign({s:30,code:200,finish:'STOP'},reply&&reply(calls.length,m));
   if(r.s>o.timeoutSeconds){now+=o.timeoutSeconds*1000;throw Error('Timeout');}now+=r.s*1000;
   return{getResponseCode:()=>r.code,getContentText:()=>JSON.stringify(r.code===200?{candidates:[{finishReason:r.finish,content:{parts:[{text:r.text??md(m[1],m[2],8)}]}}]}:{error:{message:r.error||''}})};}},
  ScriptApp:{getProjectTriggers:()=>triggers.slice(),deleteTrigger:t=>triggers.splice(triggers.indexOf(t),1),newTrigger:fn=>({timeBased:()=>({everyDays:()=>({atHour:()=>({create:()=>triggers.push({getHandlerFunction:()=>fn})})})})})}};
 vm.createContext(ctx);vm.runInContext(INBOX,ctx);vm.runInContext(AUTO,ctx);const start=now;
 return{ctx,files,calls,log,props,triggers,seconds:()=>(now-start)/1000,md:()=>files.filter(f=>f.name.endsWith('.md'))};
}
test('the built-in list is every term 2 chapter once, and each day has both subjects',()=>{
 const all=world().ctx.AUTOGEN_ALL,want=[];
 for(const [k,s] of [['iacc','Intermediate Accounting'],['bmath','Business Math']])for(const c of new Function(read('data/courses/'+k+'.js')+';return D')().cats.filter(c=>/^c/.test(c[0])))want.push(s+'/'+c[1]);
 assert.deepEqual([...all].sort(),want.sort());
 for(let i=0;i<all.length;i+=3)assert.equal(new Set(all.slice(i,i+3).map(x=>x.split('/')[0])).size,2,'day '+(i/3+1));
});
test('slow answers: the run ends inside the 6 minutes Google allows and the next one goes on from there',()=>{
 const w=world(()=>({s:140}));w.ctx.autogenNow();
 assert.equal(w.calls.length,2);assert.ok(w.seconds()<330,w.seconds()+' s');assert.equal(w.props.AUTOGEN_NEXT,'2');assert.match(w.log.at(-1),/Out of time/);
 w.ctx.autogenNow();assert.equal(w.calls[2].chapter,'02 Logic');
});
test('an answer that never comes cannot use the whole run, and its chapter is not asked for every day',()=>{
 const w=world(()=>({s:9999}));w.ctx.autogenNow();
 assert.ok(w.seconds()<=320);assert.equal(w.props.AUTOGEN_NEXT,'1');assert.equal(w.md().length,0);
});
test('no second try when the time left is too short for one',()=>{
 const w=world(n=>n===3?{s:50,code:503}:{s:80});w.ctx.autogenNow();
 assert.equal(w.calls.length,4,'160 s used, then 50 s busy: 110 s left is enough');assert.ok(w.seconds()<=320);
 const v=world(n=>n===3?{s:70,code:503}:{s:80});v.ctx.autogenNow();assert.equal(v.calls.length,3);
});
test('a cut-off answer keeps the whole questions and drops the last one',()=>{
 const whole=md('Business Math','02 Logic',7),cut=whole+'\n---\nQuestion: Last?\nA) a\nB) b\nC) c\nD) d\nAnswer: A\nExplanation: this sentence stops in the mid';
 const w=world(()=>({text:cut,finish:'MAX_TOKENS'}),{AUTOGEN_CHAPTERS:'Business Math/02 Logic'});
 assert.match(w.ctx.autogenNow()[0],/saved 7 questions$/);assert.doesNotMatch(w.md()[0].text,/Last\?/);
 const e=world(()=>({text:'',finish:'MAX_TOKENS'}));assert.match(e.ctx.autogenNow()[0],/skipped, only 0/);
});
test('one press: setupAutogen starts the daily run and makes the first questions; it is the first function in the editor list',()=>{
 const w=world();w.ctx.setupAutogen();
 assert.deepEqual(w.triggers.map(t=>t.getHandlerFunction()),['autogenNow']);assert.equal(w.md().length,3);assert.match(w.log.at(-1),/^Done/);
 assert.equal(JSON.parse(w.files.find(f=>f.name==='_inbox-cache.json').text).rows.length,24);
 assert.equal([...AUTO.matchAll(/^function (\w+)\(/gm)].map(m=>m[1]).find(n=>!n.endsWith('_')),'setupAutogen');
});
test('a key Google refuses: the log gives the reason, never the key',()=>{
 const w=world(()=>({s:1,code:400,error:'API key not valid: k-test. Please pass a valid API key.'}),{GEMINI_API_KEY:' k-test\n'});w.ctx.setupAutogen();
 const t=w.log.join('\n');assert.match(t,/HTTP 400: API key not valid: \[key\]/);assert.doesNotMatch(t,/k-test/);assert.match(t,/No questions were saved/);
 assert.equal(w.props.AUTOGEN_NEXT,'0');
 const v=world(n=>n<=3?{s:1,code:401,error:'not active yet'}:{});v.ctx.setupAutogen();v.ctx.setupAutogen();
 assert.equal(v.calls[3].chapter,'01 Assets');assert.equal(v.md().length,3);assert.equal(v.props.AUTOGEN_NEXT,'3');assert.equal(v.triggers.length,1);
 const u=world(()=>({s:1,code:400,error:'Request payload is invalid'}));u.ctx.setupAutogen();assert.equal(u.props.AUTOGEN_NEXT,'3');
});
test('the prompt asks for math the site can show (no LaTeX) and search opens the page that keeps the address',()=>{
 const p=read('docs/gemini-question-prompt.md');assert.match(p,/Never use LaTeX/);assert.match(p,/\[\[1, 2\], \[3, 4\]\]/);
 const S=require('../scripts/study-search.js'),hit=S.search(S.buildIndex({courses:{}}),'daily questions')[0];
 assert.equal(hit.href,'pages/gemini.html#h4s');assert.match(read('pages/gemini.html'),/id="h4s">Daily questions/);
});
