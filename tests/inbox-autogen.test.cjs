/* Automatic daily questions (owner, 1 Dec 2026): Apps Script asks Gemini, checks with the inbox parser, saves to the Drive folder. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const INBOX=fs.readFileSync(path.join(__dirname,'../workers/inbox/study-os-inbox.gs'),'utf8');
const AUTO=fs.readFileSync(path.join(__dirname,'../workers/inbox/study-os-autogen.gs'),'utf8');
const PROMPT=fs.readFileSync(path.join(__dirname,'../docs/gemini-question-prompt.md'),'utf8');
function md(subject,chapter,qs){return 'Subject: '+subject+'\nChapter: '+chapter+'\n'+qs.map((q,i)=>'\n---\nQuestion: '+q+'\nA) a\nB) b\nC) c\nD) d\nAnswer: '+'ABCD'[i%4]+'\nExplanation: because.\n').join('');}
function world(opts){
  opts=opts||{};const list=[],triggers=[],calls=[],log=[];
  const props=Object.assign({GEMINI_API_KEY:'k-test'},opts.props||{});
  const mk=(name,text)=>{const f={name,text,t:Date.now()+list.length};f.getName=()=>f.name;f.getLastUpdated=()=>new Date(f.t);f.getMimeType=()=>'text/plain';
    f.getBlob=()=>({getDataAsString:()=>f.text});f.setContent=s=>{f.text=s;};return f;};
  (opts.files||[]).forEach(x=>list.push(mk(x[0],x[1])));
  const iter=a=>{let i=0;return{hasNext:()=>i<a.length,next:()=>a[i++]};};
  const folder={getFiles:()=>iter(list.slice()),getFilesByName:n=>iter(list.filter(f=>f.name===n)),createFile:(n,s)=>{const f=mk(n,s);list.push(f);return f;},getUrl:()=>'u'};
  const reply=opts.reply||((prompt)=>{const s=/my (.+?) course, chapter "(.+?)"/.exec(prompt);return '```markdown\n'+md(s[1],s[2],Array.from({length:8},(_,i)=>s[2]+' question '+i+' '+calls.length+'?'))+'```';});
  const ctx={DriveApp:{getFoldersByName:()=>({hasNext:()=>true,next:()=>folder}),createFolder:()=>folder},
    MimeType:{GOOGLE_DOCS:'docs',PLAIN_TEXT:'text/plain'},DocumentApp:{},Logger:{log:m=>log.push(m)},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]==null?null:props[k],setProperty:(k,v)=>{props[k]=v;}})},
    Utilities:{formatDate:()=>'2026-12-01',sleep:()=>{}},Session:{getScriptTimeZone:()=>'Asia/Bangkok'},
    UrlFetchApp:{fetch:(url,o)=>{const prompt=JSON.parse(o.payload).contents[0].parts[0].text;calls.push({url,o,prompt});
      const r=reply(prompt,calls.length);if(typeof r==='number')return{getResponseCode:()=>r,getContentText:()=>'{}'};
      return{getResponseCode:()=>200,getContentText:()=>JSON.stringify({candidates:[{content:{parts:[{text:r}]}}]})};}},
    ScriptApp:{getProjectTriggers:()=>triggers,deleteTrigger:t=>triggers.splice(triggers.indexOf(t),1),
      newTrigger:fn=>({timeBased:()=>({everyMinutes:m=>({create:()=>triggers.push({getHandlerFunction:()=>fn,m})}),
        everyDays:d=>({atHour:h=>({create:()=>triggers.push({getHandlerFunction:()=>fn,d,h})})})})})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({s,setMimeType:()=>({s})})},JSON,Date,Object,String,Number,Math,Array,parseInt,Error};
  vm.createContext(ctx);vm.runInContext(INBOX,ctx);vm.runInContext(AUTO,ctx);
  return {ctx,list,triggers,calls,props,log};
}
test('the embedded prompt is the same text as docs/gemini-question-prompt.md',()=>{
  const w=world();assert.equal(w.ctx.AUTOGEN_PROMPT,PROMPT);
});
test('every built-in chapter is one the inbox parser accepts',()=>{
  const w=world();
  for(const e of w.ctx.AUTOGEN_ALL){const [s,c]=e.split('/');assert.ok(w.ctx.subjectName(s),e);assert.ok(PROMPT.includes(c),'chapter in the prompt list: '+c);}
});
test('a daily run saves one parsed file per chapter, rotates on, rebuilds the cache, and sends the key only in the header',()=>{
  const w=world();const out=w.ctx.autogenNow();
  const files=w.list.filter(f=>f.name.endsWith('.md'));
  assert.deepEqual(files.map(f=>f.name),['Intermediate Accounting-2026-12-01-01-assets.md','Intermediate Accounting-2026-12-01-02-cash.md','Intermediate Accounting-2026-12-01-03-accounts-receivable.md']);
  assert.ok(!files[0].text.includes('```'),'code fence removed');
  assert.equal(w.ctx.parse(files[0].text,{}).rows.length,8);
  assert.equal(w.props.AUTOGEN_NEXT,'3');assert.ok(w.list.some(f=>f.name==='_inbox-cache.json'));
  assert.equal(w.calls[0].o.headers['x-goog-api-key'],'k-test');assert.ok(!w.calls[0].url.includes('k-test'));
  assert.ok(w.calls[0].prompt.includes('Make 50 new'));assert.equal(out.length,3);
  w.ctx.autogenNow();assert.equal(w.props.AUTOGEN_NEXT,'6');
});
test('running twice on the same day does not duplicate a file or call Gemini again for it',()=>{
  const w=world({props:{AUTOGEN_CHAPTERS:'Accounting/06 Inventory',AUTOGEN_PER_DAY:'1'}});
  w.ctx.autogenNow();w.ctx.autogenNow();
  assert.equal(w.list.filter(f=>f.name.endsWith('.md')).length,1);assert.equal(w.calls.length,1);
});
test('earlier questions of the chapter are listed so Gemini avoids them',()=>{
  const w=world({props:{AUTOGEN_CHAPTERS:'Economics/Macro · GDP',AUTOGEN_PER_DAY:'1'},files:[['Economics-2026-11-30-macro-gdp.md',md('Economics','Macro · GDP',['What does GDP measure?'])]]});
  w.ctx.autogenNow();assert.match(w.calls[0].prompt,/Do not repeat[\s\S]*What does GDP measure\?/);
});
test('a bad answer is not saved; a busy Gemini is retried once; one failing chapter does not stop the others',()=>{
  let w=world({props:{AUTOGEN_PER_DAY:'1'},reply:()=>'Sorry, I cannot help.'});
  assert.match(w.ctx.autogenNow()[0],/skipped, only 0/);assert.equal(w.list.length,0);
  w=world({props:{AUTOGEN_PER_DAY:'1',AUTOGEN_CHAPTERS:'Accounting/08 Cash'},reply:(p,n)=>n===1?503:md('Accounting','08 Cash',['a?','b?','c?','d?','e?'])});
  assert.match(w.ctx.autogenNow()[0],/saved 5/);assert.equal(w.calls.length,2);
  w=world({props:{AUTOGEN_PER_DAY:'2',AUTOGEN_CHAPTERS:'Accounting/05 Merchandising|Accounting/06 Inventory'},reply:(p,n)=>n===1?400:md('Accounting','06 Inventory',['a?','b?','c?','d?','e?'])});
  const out=w.ctx.autogenNow();assert.match(out[0],/HTTP 400/);assert.match(out[1],/saved 5/);
});
test('no key: autogenNow and setupAutogen stop with a clear message and make no trigger',()=>{
  const w=world({props:{GEMINI_API_KEY:null}});
  assert.throws(()=>w.ctx.autogenNow(),/GEMINI_API_KEY/);assert.throws(()=>w.ctx.setupAutogen(),/GEMINI_API_KEY/);assert.equal(w.triggers.length,0);
});
test('setupAutogen makes exactly one daily trigger and leaves the inbox refresh trigger alone; stopAutogen removes it',()=>{
  const w=world();w.ctx.setup();w.ctx.setupAutogen();w.ctx.setupAutogen();
  const a=w.triggers.filter(t=>t.getHandlerFunction()==='autogenNow');
  assert.equal(a.length,1);assert.equal(a[0].h,5);assert.equal(w.triggers.length,2);
  w.ctx.stopAutogen();assert.deepEqual(w.triggers.map(t=>t.getHandlerFunction()),['refresh']);
});
test('no secret is written in the script',()=>{
  assert.ok(!/AIza[0-9A-Za-z_-]{20,}/.test(AUTO));
});
