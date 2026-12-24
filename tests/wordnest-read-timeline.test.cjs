'use strict';
/* Language OS, 24 Dec 2026: the Home timeline, Save word and the grammar pages */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'..','language-os'),read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const {chaptersOf,around,trail}=require('../language-os/wordnest-path.js');
const node=(state='open')=>({words:[],state,done:state==='done'?5:0,total:5});

test('Home shows one chapter at a time; the first words are four chapters of two lessons',()=>{
 const list=chaptersOf([{cat:'h1:start',name:'First',nodes:Array.from({length:8},()=>node())},{cat:'h1:food',name:'Food',nodes:[node(),node(),node()]}]);
 assert.deepEqual(list.map(b=>[b.key,b.from,b.nodes.length]),[['h1:start/0',0,2],['h1:start/2',2,2],['h1:start/4',4,2],['h1:start/6',6,2],['h1:food/0',0,3]]);
});
test('a long chapter folds the steps far from the current one and loses none',()=>{
 const items=trail(Array.from({length:12},(_,i)=>node(i<6?'done':'open')),true),[a,b,c]=around(items);
 assert.deepEqual([...a,...b,...c],items);assert.ok(a.length&&c.length);
 assert.ok(b.some(x=>x.kind==='lesson'&&x.state!=='done'));
 const done=trail([node('done'),node('done')],false);
 assert.deepEqual(around(done),[[],done,[]]);
});
test('a saved word is due now, not learned, and never beats a real answer in the sync merge',()=>{
 const js=read('wordnest-zh-games.js');
 assert.match(js,/const learned=v=>!!v&&v\.last!==0/);
 assert.match(js,/if\(!d\|\|inReview\(w\.hz\)\)return false/);
 assert.match(js,/ts:1,due:Date\.now\(\),last:0/);
 assert.match(read('wordnest-plus.js'),/statusZh\(g\.words\(\)\.map\(w=>w\.mid\),g\.seen\(\)\)/);
 assert.match(read('index.html'),/r\.onerror=u\.onfail/);
 for(const f of ['wordnest-path.js','wordnest-plan.js'])assert.match(read(f),/ZG\.seen\(\)|WordNestZhGames\.seen\(\)/,f);
});
test('the pages of Learn do not share an action name (the first script to answer would take the tap)',()=>{
 const own=f=>new Set([...read(f).matchAll(/a==='(z[a-z]*-[a-z]+)'/g)].map(m=>m[1])),mock=read('wordnest-mock.js'),names=own('wordnest-grammar.js');
 assert.ok(names.has('zgr-open'));
 for(const n of names)if(n!=='zg-menu')assert.ok(!mock.includes("'"+n+"'")&&!read('wordnest-read.js').includes("'"+n+"'"),n);
});
