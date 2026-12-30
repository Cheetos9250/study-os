const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

test('?unans=1 starts on the unanswered filter and looks past the question sets',()=>{
  const s=read('scripts/study-course-engine.js');
  assert.match(s,/unansOnly=\/\[\?&\]unans=1\\b\/\.test\(location\.search\)/);
  assert.match(s,/const setsOn=\(\)=>[^\n]*&&!\(UNANS_LINK&&unansOnly\);/);
});

test('Practice links to what is left in a subject',()=>{
  assert.ok(read('study/practice.html').includes("&unans=1\">Unanswered '+(q-a)+'</a>'"));
});
