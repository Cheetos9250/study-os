const test=require('node:test'),assert=require('node:assert'),fs=require('fs');
test('flag button saved in study-<course> and restore checks it',()=>{
  const e=fs.readFileSync('scripts/study-course-engine.js','utf8');
  assert.match(e,/id=\\?"qflag/); assert.match(e,/store\.flag/);
  assert.match(fs.readFileSync('scripts/study-pro.js','utf8'),/k==='f'/);
  const r=fs.readFileSync('scripts/study-progress-restore.js','utf8');
  assert.match(r,/value\.flag !== undefined && !object\(value\.flag\)/);
});
