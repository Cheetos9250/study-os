const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','language-os/index.html'),'utf8');

test('Language OS: Forward does not come back to a mic that says it is listening',()=>{
  const pop=src.match(/window\.addEventListener\('popstate',(e=>\{[\s\S]*?\})\);\ndocument/)[1];
  const state={answer:null,heard:'Listening… say the word now'},seen=[];
  const run=new Function('WordNestZhGames','seen',`let inGame=true,left=null;const window={WordNestZhGames},ui={page:'zhgames'},isZh=()=>true,quitButton=()=>null,page=()=>{},history={back(){}},render=()=>seen.push(WordNestZhGames.state.heard);return ${pop};`)({state},seen);
  run({state:null});run({state:{game:1}});
  assert.deepEqual(seen,['']);
});

test('Language OS: clearing or replacing the data drops the game Forward would bring back',()=>{
  assert.match(src,/with this file\?'\)\)return;left=null;/);
  assert.match(src,/WordNestZhGames\.clear\(\)\)\{left=null;/);
  assert.match(src,/data=structuredClone\(EMPTY_DATA\);left=null;/);
});
