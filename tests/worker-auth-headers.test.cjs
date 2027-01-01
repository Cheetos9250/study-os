const test=require('node:test'),assert=require('node:assert/strict'),path=require('path');
const root=path.join(__dirname,'..'),TOKEN='t'.repeat(40);
let workers;
test.before(async()=>{
 require('./bank-file.cjs').writeBank();
 const ask=(await import(require('url').pathToFileURL(path.join(root,'workers/ask-gemini/worker.mjs')).href)).default;
 const mcp=(await import(require('url').pathToFileURL(path.join(root,'workers/gemini-mcp/worker.mjs')).href)).default;
 workers=[
  {name:'Ask Gemini',worker:ask,env:{CLAUDE_MCP_TOKEN:TOKEN,GEMINI_API_KEY:'test-key'}},
  {name:'Gemini MCP',worker:mcp,env:{MCP_READ_TOKEN:TOKEN,PROGRESS_SYNC_KEY:'k'.repeat(30)}}
 ];
});
const ping={jsonrpc:'2.0',id:1,method:'ping'};
const post=({worker,env},path_,headers={})=>worker.fetch(new Request('https://worker.test'+path_,{
 method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(ping)
}),env);

test('both Workers accept a ****** and reject an incorrect header',async()=>{
 for(const item of workers){
  assert.equal((await post(item,'/mcp',{Authorization:'Bearer '+TOKEN})).status,200,item.name+' accepts Bearer');
  assert.equal((await post(item,'/mcp',{Authorization:'Bearer '+'x'.repeat(40)})).status,401,item.name+' rejects wrong Bearer');
 }
});
test('the deprecated path token works by default and is rejected when disabled',async()=>{
 for(const item of workers){
  assert.equal((await post(item,'/mcp/'+TOKEN)).status,200,item.name+' keeps path auth by default');
  const disabled={...item,env:{...item.env,DISABLE_LEGACY_TOKEN_PATH:'true'}};
  assert.equal((await post(disabled,'/mcp/'+TOKEN)).status,401,item.name+' disables path auth');
  assert.equal((await post(disabled,'/mcp',{Authorization:'Bearer '+TOKEN})).status,200,item.name+' still accepts ****** disabled');
 }
});
