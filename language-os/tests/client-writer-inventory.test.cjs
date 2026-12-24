'use strict';
const __cs=require('../../tests/course-source.cjs');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync,readdirSync}=require('node:fs');
const {join}=require('node:path');

const ROOT=join(__dirname,'../..');
const SUBJECTS=['acc','eco','math','iacc','bmath','eng','zh'];
const read=path=>__cs.read(join(ROOT,path),'utf8');
function published(){
 return [
  ...readdirSync(ROOT).filter(x=>x.endsWith('.html')),
  ...['pages','study','subjects'].flatMap(d=>readdirSync(join(ROOT,d)).filter(x=>x.endsWith('.html')).map(x=>d+'/'+x)),
  ...readdirSync(join(ROOT,'language-os')).filter(x=>/\.html$|\.js$/.test(x))
   .map(x=>'language-os/'+x)
 ].sort();
}
function matches(source,pattern){return (source.match(pattern)||[]).length;}
// Conservatively detect known mutating HTTP requests and dynamic dispatchers.
// This is not an AST, network trace, or inventory of external writers.
function signatures(source){
 return {
  direct:matches(source,/\bmethod\s*:\s*['"](?:PUT|POST|PATCH|DELETE)['"]/g),
  conditional:matches(source,/\bmethod\s*===?\s*['"](?:PUT|POST|PATCH|DELETE)['"]/g)
 };
}
const authorized={
 ...Object.fromEntries(SUBJECTS.map(s=>['subjects/'+s+'.html',{direct:2,conditional:0}])),
 'language-os/unified-progress.js':{direct:1,conditional:0}
};
test('All published HTML/JS write-capable surfaces must be in explicit allowlist',()=>{
 const found=[];
 for(const path of published()){
  const actual=signatures(read(path));
  if(actual.direct||actual.conditional)found.push(path);
  if(path in authorized)
   assert.deepEqual(actual,authorized[path],path+' changed its mutating behavior; review inventory before merging');
  else
   assert.deepEqual(actual,{direct:0,conditional:0},
    'New or undeclared mutation-capable published client: '+path);
 }
 assert.deepEqual(found.sort(),Object.keys(authorized).sort());
});
test('Six actual learner progress writers stay scoped and legacy pages do not auto-sync',()=>{
 const unified=read('language-os/unified-progress.js');
 assert.match(unified,/api\+'\/progress\/'\+encodeURIComponent\(d\.key\)/);
 assert.match(unified,/const saved=await fetch\(url,\{method:'PUT',headers,body\}\)/);
 assert.match(unified,/if\(!manual&&!CLOUD\.enabled\)throw Error\(/);
 assert.match(unified,/if\(!key\)throw Error\(/);
 assert.match(unified,/cCloudStorageKey\(\)/);
 for(const subject of SUBJECTS){
  const path=subject+'.html',src=read(path);
  assert.match(src,/if\(!manual\|\|busy\) return;/,path);
  assert.match(src,/const base=await cfg\(\);/,path);
  assert.match(src,/base\+'\/progress\/'\+D\.key/,path);
  assert.match(src,/const p=await fetch\(url,\{method:'PUT',headers,body:JSON\.stringify\(joined\)\}\)/,path);
  assert.match(src,/if\(!window\.confirm\(/,path);
  assert.match(src,/progressKeyName/,path);
  assert.match(src,/Do not dispatch background GET\/PUT/,path);
 }
});
test('Notion Review Step is separate explicitly scoped write in exactly five pages',()=>{
 for(const subject of SUBJECTS){
  const src=read(subject+'.html');
  assert.equal(matches(src,/method:'POST'/g),1);
  assert.equal(matches(src,/method:'PUT'/g),1);
  assert.match(src,/reviewApi\+'\/review'/);
  assert.match(src,/headers:X\.reviewHdr\(\)/);
  assert.match(src,/window\.__xs\.reviewReady\(\)/);
  assert.doesNotMatch(src,/X\.api\(\)\+'\/review'/);
  assert.doesNotMatch(src,/X\.hdr\(\),body:JSON\.stringify\(\{page,pass\}\)/);
 }
 assert.equal(matches(read('language-os/unified-progress.js'),/method:'POST'/g),0);
});
test('Read-only tools and published landing pages retain zero mutating fetch signatures',()=>{
 for(const path of [
  'index.html','language-os/index.html',
  'language-os/study-integration.js'
 ]){
  assert.deepEqual(signatures(read(path)),{direct:0,conditional:0},path);
 }
 // Owner-approved cutover (16 Nov 2026): progress_api is the separate CAS Worker; api stays the original.
 assert.deepEqual(JSON.parse(read('data/config.json')),
  {api:'https://study-api.kasidit09022550.workers.dev',progress_api:'https://vocabloom-progress-cas-prod.kasidit09022550.workers.dev'});
});
