/* The code copy must finish although one run cannot write every Doc (no full copy from 10 to 23 Dec 2026). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const root=path.join(__dirname,'..'),src=fs.readFileSync(path.join(root,'workers/gemini-mcp/study-os-doc.gs'),'utf8');

function run(){
  const files=cp.execSync('git ls-files',{cwd:root}).toString().trim().split('\n');
  const props={},docs={},triggers=[],state={clock:0,writes:[],extra:''};
  class Clock extends Date{static now(){return state.clock;}}
  const res=text=>({getResponseCode:()=>200,getContentText:()=>text});
  const trigger=name=>({getHandlerFunction:()=>name});
  const ctx={Date:Clock,
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v;},deleteProperty:k=>{delete props[k];}})},
    UrlFetchApp:{fetch:()=>res(JSON.stringify({sha:'sha1'+state.extra,tree:files.map(p=>({type:'blob',path:p}))})),
      fetchAll:reqs=>reqs.map(r=>res(fs.readFileSync(path.join(root,decodeURIComponent(r.url.split('/main/')[1])),'utf8')))},
    DocumentApp:{create:n=>{const id='d'+Object.keys(docs).length;docs[id]={name:n,text:''};return {getId:()=>id};},
      openById:id=>({getBody:()=>({setText:t=>{docs[id].text=t;state.writes.push(docs[id].name);state.clock+=60000;}}),saveAndClose:()=>{},getUrl:()=>'u'})},
    DriveApp:{getFilesByName:()=>({hasNext:()=>false}),createFolder:()=>({getId:()=>'F',getUrl:()=>'fu',isTrashed:()=>false}),getFolderById:()=>({getId:()=>'F',getUrl:()=>'fu',isTrashed:()=>false}),
      getFileById:()=>({setTrashed:()=>{},getParents:()=>({hasNext:()=>false}),moveTo:()=>{}})},
    ScriptApp:{getProjectTriggers:()=>triggers.slice(),deleteTrigger:t=>{triggers.splice(triggers.indexOf(t),1);},
      newTrigger:name=>({timeBased:()=>({after:()=>({create:()=>{triggers.push(trigger(name));}})})})},
    Utilities:{formatDate:()=>'2026-12-23 04:00'},Logger:{log:()=>{}}};
  vm.createContext(ctx);vm.runInContext(src,ctx);
  return {ctx,props,docs,triggers,state};
}

test('a copy too long for one run goes on by itself and writes each Doc once',()=>{
  const r=run();r.ctx.refreshCode();
  assert.equal(r.props.CODE_SHA,undefined,'not marked done');
  assert.deepEqual(r.triggers.map(t=>t.getHandlerFunction()),['resumeCode']);
  let runs=1;while(r.triggers.length){r.state.clock=0;r.ctx.resumeCode();assert.ok(++runs<20,'finishes');}
  assert.match(r.props.CODE_SHA,/^sha1:/);
  assert.equal(new Set(r.state.writes).size,r.state.writes.length,'no Doc written twice');
  assert.ok(r.state.writes.includes('Study OS code – index'));
});

test('after a repo change only changed Docs are written',()=>{
  const r=run();r.ctx.refreshCode();while(r.triggers.length){r.state.clock=0;r.ctx.resumeCode();}
  r.state.writes.length=0;r.state.extra='x';r.state.clock=0;r.ctx.refreshCode();
  assert.deepEqual(r.state.writes,['Study OS code – index']);
});

test('the 15-minute refresh starts the copy once a day without the 04:00 trigger, until stopCode',()=>{
  const r=run(),kick=()=>r.ctx.keepCodeCopy(r.ctx.PropertiesService.getScriptProperties());
  kick();assert.equal(r.triggers.length,0,'nothing before the copy was ever set up');
  r.props.CODE_DOCS='{}';kick();kick();
  assert.deepEqual(r.triggers.map(t=>t.getHandlerFunction()),['resumeCode']);
  r.triggers.length=0;kick();assert.equal(r.triggers.length,0,'once a day');
  r.ctx.stopCode();delete r.props.CODE_KICK;kick();assert.equal(r.triggers.length,0,'off');
});
