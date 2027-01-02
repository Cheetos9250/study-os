const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');

function worker({saved={},fetch:fetchRequest}={}){
 const entries=new Map(Object.entries(saved)),writes=[];
 const cache={
  async match(req){return entries.get(typeof req==='string'?req:req.url);},
  async put(req,res){entries.set(req.url,res);writes.push(res);}
 };
 let onFetch;
 const self={location:{href:'https://study.test/study-os/sw.js',origin:'https://study.test'},StudyPages:{MAP:{}},addEventListener(type,fn){if(type==='fetch')onFetch=fn;}};
 vm.runInNewContext(src,{self,caches:{open:async()=>cache},fetch:fetchRequest,URL,importScripts(){}});
 return {
  entries,writes,
  request(req){
   let response,waits=[];
   onFetch({request:req,respondWith(p){response=Promise.resolve(p);},waitUntil(p){waits.push(Promise.resolve(p));}});
   return {get response(){return response;},waits};
  }
 };
}
const request=(url='https://study.test/study-os/pages/hub.html',cache='default')=>({url,method:'GET',mode:'navigate',cache});
const response=(body)=>({body,ok:true,type:'basic',clone(){return this;}});

test('cached pages return before a slow fetch settles and refresh the cache afterward',async()=>{
 let finishFetch;
 const saved=response('saved'),fresh=response('fresh');
 const sw=worker({saved:{[request().url]:saved},fetch:()=>new Promise(resolve=>{finishFetch=()=>resolve(fresh);})});
 const event=sw.request(request());
 assert.equal(await event.response,saved);
 assert.equal(sw.writes.length,0);
 finishFetch();
 await Promise.all(event.waits);
 assert.deepEqual(sw.writes,[fresh]);
 assert.equal(sw.entries.get(request().url),fresh);
});

test('a cache miss waits for network, while reload ignores a saved response',async()=>{
 const fresh=response('fresh'),url=request().url;
 const first=worker({fetch:async()=>fresh});
 const miss=first.request(request());
 assert.equal(await miss.response,fresh);
 assert.equal(first.entries.get(url),fresh);

 let finishFetch;
 const saved=response('saved'),reloaded=response('reloaded');
 const reloadWorker=worker({saved:{[url]:saved},fetch:()=>new Promise(resolve=>{finishFetch=()=>resolve(reloaded);})});
 const reload=reloadWorker.request(request(url,'reload'));
 let settled=false;
 reload.response.then(()=>{settled=true;});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(settled,false);
 finishFetch();
 assert.equal(await reload.response,reloaded);
});

test('failed background revalidation leaves the cached response intact',async()=>{
 const saved=response('saved'),url=request().url;
 const sw=worker({saved:{[url]:saved},fetch:async()=>{throw new Error('offline');}});
 const event=sw.request(request());
 assert.equal(await event.response,saved);
 await Promise.all(event.waits);
 assert.equal(sw.entries.get(url),saved);
 assert.equal(sw.writes.length,0);
});

test('config, other origins and non-GET requests bypass the service worker cache',()=>{
 const sw=worker({fetch:async()=>response('network')});
 for(const req of [
  {...request('https://study.test/study-os/data/config.json'),mode:'cors'},
  {...request('https://other.test/study-os/pages/hub.html'),mode:'cors'},
  {...request(),method:'POST'}
 ])assert.equal(sw.request(req).response,undefined);
 assert.equal(sw.entries.size,0);
});
