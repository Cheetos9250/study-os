'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const B=require('../scripts/study-progress-backup.js'),R=require('../scripts/study-progress-restore.js');
const O='https://cheetos9250.github.io',empty={getItem:()=>null};
const snap=v=>{const m=new Map([['study-acc',JSON.stringify(v)]]);return B.createSnapshot({getItem:k=>m.has(k)?m.get(k):null},O,new Date('2026-12-12T00:00:00Z'));};

test('a backup made after a mock exam (no known list) restores',()=>{
  assert.deepEqual(R.plan(empty,snap({ans:{},ats:{}}),O).missing,['study-acc']);
});
test('a known value that is not a list is still refused',()=>{
  assert.throws(()=>R.plan(empty,snap({ans:{},known:'x'}),O),/quiz-history/);
  assert.throws(()=>R.plan(empty,snap({known:[]}),O),/quiz-history/);
});
