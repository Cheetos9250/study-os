const test=require('node:test'),assert=require('node:assert'),fs=require('fs');
const R=f=>fs.readFileSync(require('path').join(__dirname,'..',f),'utf8');
test('course pages: tabs run Lessons, Flashcards, Practice, like the menu',()=>{
 for(const c of ['acc','eco','math','iacc','bmath','eng','zh'])
  assert.deepEqual([...R('subjects/'+c+'.html').matchAll(/role="tab"[^>]*data-tab="(\w+)"/g)].map(m=>m[1]),['sum','cards','prac'],c);
});
test('flashcards: the answer side repeats the question, and both sides show how many are left',()=>{
 const e=R('scripts/study-course-engine.js');
 assert.match(e,/class="back-q">'\+rich\(front\)/);
 assert.match(e,/class="left-n"/);
});
