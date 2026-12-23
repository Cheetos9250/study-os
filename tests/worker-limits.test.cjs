'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
require('./bank-file.cjs').writeBank();
const T='x'.repeat(40);
const load=f=>import(pathToFileURL(path.join(__dirname,'..',f)).href).then(m=>m.default);
const post=(w,env,body)=>w.fetch(new Request('https://w.test/mcp',{method:'POST',headers:{Authorization:'Bearer '+T},body}),env);
const ping=n=>JSON.stringify(Array.from({length:n},(_,i)=>({jsonrpc:'2.0',id:i,method:'ping'})));
for(const [name,env,max] of [
 ['ask-gemini',{CLAUDE_MCP_TOKEN:T,GEMINI_API_KEY:'k'},2400000],
 ['gemini-mcp',{MCP_READ_TOKEN:T,PROGRESS_SYNC_KEY:'k'},100000]]){
 test(name+' Worker limits batch size and body size',async()=>{
  const w=await load('workers/'+name+'/worker.mjs');
  assert.equal((await post(w,env,ping(10))).status,200);
  assert.equal((await post(w,env,ping(11))).status,400);
  assert.equal((await post(w,env,' '.repeat(max+1))).status,413);
 });
}
