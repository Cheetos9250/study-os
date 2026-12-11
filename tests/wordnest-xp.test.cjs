"use strict";
// XP and daily quests are worked out from the answers the app already keeps; nothing new is stored.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {xpOf,xpTotal,quests}=require('../language-os/wordnest-path.js');
const root=path.resolve(__dirname,'..');
test('a right answer is worth 2 XP and a wrong one 1 XP',()=>{
 assert.equal(xpOf({answered:10,correct:10}),20);assert.equal(xpOf({answered:10,correct:0}),10);assert.equal(xpOf({answered:4,correct:3}),7);
 assert.equal(xpOf(undefined),0);assert.equal(xpOf({answered:2,correct:5}),4);    // correct can never exceed answered
});
test('total XP adds every day',()=>{assert.equal(xpTotal({a:{answered:5,correct:5},b:{answered:5,correct:0}}),15);assert.equal(xpTotal(null),0);});
test('daily quests fill up and finish',()=>{
 const q=quests({answered:12,correct:10});
 assert.deepEqual(q.map(x=>x.done),[true,true,false]);assert.equal(q[2].n,12);assert.equal(quests({})[0].n,0);
});
test('XP and quests add no storage key',()=>{
 const code=fs.readFileSync(path.join(root,'language-os/wordnest-path.js'),'utf8');
 assert.doesNotMatch(code,/localStorage|sessionStorage|indexedDB/);
 assert.ok(fs.existsSync(path.join(root,'language-os/pics/26a1.svg')));
});
