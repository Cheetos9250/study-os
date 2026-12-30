/* Clean lists (30 Dec 2026): card settings sit behind Options on every course page; the buttons are still there. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('every course page keeps its card settings inside Options',()=>{
 for(const c of ['acc','bmath','eco','eng','iacc','math','zh']){
  const m=/<details class="cardopts"><summary>Options<\/summary>([\s\S]*?)<\/details>/.exec(R('subjects/'+c+'.html'));assert.ok(m,c);
  for(const id of ['dirBtn','typBtn','limBtn','resetSrs'])assert.ok(m[1].includes('id="'+id+'"'),c+' '+id);
 }
});
