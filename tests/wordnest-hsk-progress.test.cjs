/* HSK card ids contain Chinese characters ("hsk-学习"): their progress must survive backup, restore and cloud merge. */
const test=require('node:test'),assert=require('node:assert/strict');
const backup=require('../scripts/study-progress-backup.js');
const recovery=require('../scripts/study-progress-restore.js');
const cloud=require('../scripts/study-cloud.js');
const ORIGIN='https://cheetos9250.github.io',KEY='zh-vocab-v1-srs';
const SRS={s:{'hsk-学习':{due:5,ts:2},'zr-1':{due:7,ts:1}},m:{day:1,newDone:2},lim:20};

test('backup then restore keeps HSK progress byte for byte',()=>{
 const raw=JSON.stringify(SRS),db=new Map();
 const snapshot=backup.createSnapshot({getItem:k=>k===KEY?raw:null},ORIGIN,new Date('2026-12-10T00:00:00Z'));
 recovery.restoreMissing({getItem:k=>db.has(k)?db.get(k):null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)},snapshot,ORIGIN);
 assert.equal(db.get(KEY),raw);
});

test('cloud merge keeps HSK ids from either device',()=>{
 const merged=cloud.mergeCourse({study:{},srs:SRS},{study:{},srs:{s:{'hsk-爱':{due:9,ts:3}},m:{day:1,newDone:1}}});
 assert.deepEqual(Object.keys(merged.srs.s).sort(),['hsk-学习','hsk-爱','zr-1'].sort());
});
