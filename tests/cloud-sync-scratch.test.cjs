'use strict';
/* Apple Pencil drawings sync as their own 'scratch' subject (19 Dec 2026; needs the Worker with that subject, skipped on 404). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('client syncs studyos.scratch.v1 as subject scratch and skips it while the Worker answers 404',()=>{
 const s=read('scripts/study-cloud.js');
 assert.match(s,/list\.push\(\{ id: 'scratch' \}\)/);
 assert.match(s,/s\.id === 'home' \|\| s\.id === 'extra' \|\| s\.id === 'scratch'\)\) return false/);
 assert.match(s,/body = \{ scratch: sm \}/);assert.match(s,/ls\.get\(SCRATCHK\) !== sraw\) return 'retry'/);
});
test('the drawing page marks changes for sync, the Worker knows the subject, the key stays in backup',()=>{
 assert.match(read('scripts/study-scratch.js'),/StudyCloud\.dirty/);
 const w=read('experiments/prod-progress-cas/worker.mjs');
 assert.match(w,/SUBJECTS=\['acc','eco','math','eng','zh','iacc','bmath','today','home','extra','scratch'\]/);assert.match(w,/scratchValidator/);
 assert.ok(require('../scripts/study-progress-backup.js').keys.includes('studyos.scratch.v1'));
});
