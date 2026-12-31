const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('index.html');
const block=html.slice(html.indexOf('const savedRaw='),html.indexOf('function localDate('));
const load=html.match(/function loadData\(\).*/)[0];

/* one tab: the real loadData/store/refreshData over a storage that all tabs share */
function tab(disk){
 const on={},events=[];
 const c={STORAGE_KEY:'k',EMPTY_DATA:{progress:{},days:{},custom:[],notion:[],notionMeta:null,settings:{}},structuredClone,
  localStorage:{getItem:k=>k in disk?disk[k]:null,setItem:(k,v)=>{disk[k]=v}},toast(){},
  addEventListener:(t,f)=>{(on[t]=on[t]||[]).push(f)},document:{visibilityState:'visible',addEventListener:(t,f)=>{(on[t]=on[t]||[]).push(f)}},
  CustomEvent:class{constructor(t,o){this.type=t;this.detail=o.detail}},dispatchEvent:e=>events.push(e)};
 vm.createContext(c);vm.runInContext(load+'\nlet data=loadData();\n'+block,c);
 return {events,fire:(t,e)=>(on[t]||[]).forEach(f=>f(e||{})),run:code=>vm.runInContext(code,c)};
}

test('a tab takes in what another tab saved before it saves again',()=>{
 const disk={},a=tab(disk),b=tab(disk);
 a.run("data.progress.one={seen:1};store()");
 b.fire('storage',{key:'k'});
 b.run("data.progress.two={seen:1};store()");
 assert.deepStrictEqual(Object.keys(JSON.parse(disk.k).progress),['one','two']);
});

test('something removed in one tab does not come back from the other',()=>{
 const disk={k:JSON.stringify({progress:{old:{favorite:true}},days:{},custom:[{id:'w',en:'w'}],settings:{}})},a=tab(disk),b=tab(disk);
 a.run("data.progress={};data.custom=[];store()");
 b.fire('focus'); // the storage event was missed
 b.run("data.progress.two={seen:1};store()");
 const saved=JSON.parse(disk.k);
 assert.deepStrictEqual([Object.keys(saved.progress),saved.custom],[['two'],[]]);
});

test('reading again never saves, and a broken or missing value keeps what is in memory',()=>{
 const disk={},b=tab(disk);
 b.run("data.progress.one={seen:1};store()");
 for(const bad of ['{broken','null','7']){disk.k=bad;b.fire('pageshow');assert.strictEqual(disk.k,bad);assert.strictEqual(b.run('Object.keys(data.progress).join()'),'one');}
 delete disk.k;b.fire('storage',{key:null});
 assert.strictEqual(b.run('Object.keys(data.progress).join()'),'one');
 assert.strictEqual(b.events.length,0);
});

test('the other writers read again first',()=>{
 const u=read('unified-progress.js');
 assert.match(u,/function cLocalRecord\(wordId,correct\)\{\s*cReloadLocal\(\);/);
 assert.match(u,/cReloadLocal\(\);[^\n]*\r?\n\s*const payload=/);
 assert.match(u,/function cStudyRecord\(correct\)\{\s*cReloadLocal\(\);/);
 assert.match(u,/function cApplyShadows[\s\S]{0,120}refreshData\(\);/);
 assert.match(read('wordnest-sync.js'),/e\.key===ENG\)\{refreshData\(\);persist\(\);/);
});
