'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {units,trail}=require('../language-os/wordnest-path.js');
const words=n=>Array.from({length:n},(_,i)=>({cat:'a',mid:'a'+i}));
const run=(n,seen,speak)=>trail(units(words(n),seen,{},5)[0].nodes,speak);
test('a topic path has a practice after every two lessons, then a review and speaking',()=>{
 assert.deepEqual(run(20,{},true).map(x=>x.kind),['lesson','lesson','practice','lesson','lesson','practice','review','speak']);
 assert.deepEqual(run(10,{},false).map(x=>x.kind),['lesson','lesson','practice'],'two lessons need no separate review');
 assert.equal(run(20,{},false)[2].words.length,10,'a practice covers the two lessons before it');
});
test('extra steps are passed once the next lesson is started or the topic is learned; nothing is stored',()=>{
 const seen=n=>Object.fromEntries(words(n).map(w=>[w.mid,1]));
 assert.equal(run(20,seen(10),false)[2].state,'open');
 assert.equal(run(20,seen(11),false)[2].state,'done');
 assert.ok(run(20,seen(20),true).every(x=>x.state==='done'));
});
