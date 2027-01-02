'use strict';
// A second pull (tab shown again, cloud progress applied) must redraw even when the course files did not change,
// so saved answers and due counts stay current (Codex review on #680).
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../scripts/study-today.js');

test('a later pull with unchanged course data still redraws',async()=>{
 const data={};for(const c of T.COURSES)data[c.key]={cats:[],cards:[],quiz:[]};
 const originalFetch=global.fetch;let fetched=0;
 global.fetch=async()=>{fetched++;throw new Error('should not fetch');};
 try{
  let updates=0;
  const failed=await T.loadLive(data,{saved:false,refresh:false,onUpdate:()=>{updates++;}});
  assert.deepEqual(failed,[]);
  assert.equal(fetched,0,'no download when data is already loaded');
  assert.equal(updates,1,'the page is told to redraw');
 }finally{global.fetch=originalFetch;}
});

test('the first pull still skips a second redraw when nothing changed',async()=>{
 const c=T.COURSES[0],data={[c.key]:{cats:[['c1','Chapter 1']],cards:[],quiz:[]}};
 const originalFetch=global.fetch,originalCaches=global.caches;
 global.caches=undefined;
 global.fetch=async()=>({ok:true,text:async()=>'const D = '+JSON.stringify(data[c.key])+';\n'});
 try{
  let updates=0,saved=0;
  await T.loadLive(data,{courses:[c],saved:true,refresh:true,onSaved:()=>{saved++;},onUpdate:()=>{updates++;}});
  assert.equal(saved,1);
  assert.equal(updates,0);
 }finally{global.fetch=originalFetch;global.caches=originalCaches;}
});
