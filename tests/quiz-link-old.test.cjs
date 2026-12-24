'use strict';
/* A ?q= link opens its own question even when it is an old question (answered right), which the normal deck hides (25 Dec 2026). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../scripts/study-course-engine.js'),'utf8');
const body=src.slice(src.indexOf('function buildDeck('),src.indexOf('/* Cram Mode (?tab=prac&cram=1)'));
function deck(qJump,old,extra){
 const ctx={window:{},store:{ans:{}},QS:[0,1,2,3,4].map(id=>({id,cat:'c'+(id%2+1)})),qJump,typeOk:()=>true,setsOn:()=>false,isOldQ:q=>old.includes(q.id),showOld:false,reviewOnly:false,
  missedOnly:false,unansOnly:false,shuffleOn:false,qcats:new Set(),qtopic:'',qguide:'',qset:'auto',topicOf:()=>'',guideOf:()=>'',dueSet:new Set(),deck:[],qpos:0,Set,String,Math,...extra};
 vm.createContext(ctx);vm.runInContext(body+';buildDeck();',ctx);return [ctx.deck.map(x=>x.id),ctx.deck[ctx.qpos]&&ctx.deck[ctx.qpos].id];
}
test('a link to an old question opens it, in its usual place; the other old questions stay hidden',()=>{
 assert.deepEqual(deck('2',[0,2]),[[1,2,3,4],2]);
 assert.deepEqual(deck('4',[4]),[[0,1,2,3,4],4]);
 assert.deepEqual(deck('0',[0,1,2,3,4]),[[0],0]);
});
test('without a link, or with an unknown id, nothing is added',()=>{
 assert.deepEqual(deck(null,[0,2]),[[1,3,4],1]);
 assert.deepEqual(deck('999',[0]),[[1,2,3,4],1]);
});
