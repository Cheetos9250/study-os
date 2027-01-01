'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const T=require('../scripts/study-today.js'),__cs=require('./course-source.cjs'),root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('cached summary catalogs retain every field used by progress summaries',()=>{
 const D={cats:[['c1','Chapter 1']],cards:[['c1','front','back','hint','card1']],quiz:[['c1','Q',['a','b'],1]]};
 const compact=T.catalog(D),srs=JSON.stringify({s:{card1:{st:'rev',due:1}}}),study=JSON.stringify({ans:{0:1}});
 assert.deepEqual(T.summarize(compact,srs,study,2),T.summarize(D,srs,study,2));
 assert.deepEqual(compact.cards,[['c1',null,null,null,'card1']]);
 assert.deepEqual(compact.quiz,[['c1',null,null,1]]);
});

test('course request versions match the course pages and refresh from saved metadata first',async()=>{
 const summaries=JSON.parse(read('data/course-summaries.json'));
 for(const c of T.COURSES.concat(T.LANGS)){
  const html=read(c.page);
  assert.ok(html.includes(c.data+'?v='+c.v),c.key+' cache version must match its course page');
  const D=T.parseCourseData(__cs.read(path.join(root,c.page),'utf8'));
  assert.deepEqual(summaries[c.key],T.catalog(D),c.key+' generated summary matches course source');
 }
 assert.equal(require('node:child_process').execFileSync(process.execPath,['scripts/build-study-course-summaries.cjs','--check'],{cwd:root}).toString(),'');
 assert.match(read('sw.js'),/'data\/course-summaries\.json\?v=1'/);
 for(const page of ['index.html','study/practice.html','study/flashcards.html']){
  assert.match(read(page),/saved:initial,refresh:initial/);
 }
 const originalFetch=global.fetch,originalCaches=global.caches,originalLocation=global.location,originalDocument=global.document;
 const c=T.COURSES[0],url='https://example.test/study-os/'+c.data+'?v='+c.v;
 const cached={cats:[['c1','Chapter 1']],cards:[['c1',null,null,null,'card1']],quiz:[['c1',null,null,1]]};
 const fresh={cats:cached.cats,cards:[...cached.cards,['c1','new','card','', 'card2']],quiz:cached.quiz};
 const events=[],stored=[];let failFetch=false;
 const cache={
  async match(request){events.push('cache');return request.url===url?new Response(JSON.stringify(cached)):undefined;},
  async put(request,response){stored.push([request.url,await response.json()]);}
 };
 global.location={href:'https://example.test/study-os/study/practice.html'};
 global.document={baseURI:'https://example.test/study-os/'};
 global.caches={open:async()=>cache};
 global.fetch=async(request,options)=>{
  events.push('fetch');assert.equal(request,c.data+'?v='+c.v);assert.equal(options.cache,'no-cache');
  if(failFetch)throw Error('offline');
  return new Response('const D = '+JSON.stringify(fresh)+';');
 };
 try{
  const data={};let updates=0;
  await T.loadLive(data,{courses:[c],saved:true,refresh:true,onSaved:()=>events.push('draw'),onUpdate:()=>updates++});
  assert.ok(events.indexOf('draw')<events.indexOf('fetch'),'cached data is drawn before full data is fetched');
  assert.equal(updates,1);
  assert.deepEqual(T.summarize(data[c.key],null,null,Date.now()).per.c1.cards,2);
  await new Promise(setImmediate);
  assert.deepEqual(stored,[[url,T.catalog(fresh)]]);
  failFetch=true;
  assert.deepEqual(await T.loadLive(data,{courses:[c],refresh:true}),[],'a failed background refresh keeps usable cached data');
  assert.equal(updates,1,'unchanged cached data does not trigger another redraw');
 }finally{
  global.fetch=originalFetch;
  if(originalCaches===undefined)delete global.caches;else global.caches=originalCaches;
  if(originalLocation===undefined)delete global.location;else global.location=originalLocation;
  if(originalDocument===undefined)delete global.document;else global.document=originalDocument;
 }
});

test('a cold visit draws the precomputed catalog before requesting full course data',async()=>{
 const originalFetch=global.fetch,originalCaches=global.caches,originalLocation=global.location,originalDocument=global.document;
 const c=T.COURSES[0],l=T.LANGS[0],events=[],cache={match:async()=>undefined,put:async()=>{}};
 global.location={href:'https://example.test/study-os/study/practice.html'};
 global.document={baseURI:'https://example.test/study-os/'};
 global.caches={open:async()=>cache};
 global.fetch=async(url)=>{
  events.push(url);
  if(url==='data/course-summaries.json?v=1')return new Response(read('data/course-summaries.json'));
  return new Response(read(url.split('?')[0]));
 };
 try{
  const data={},langData={};
  await Promise.all([
   T.loadLive(data,{courses:[c],saved:true,refresh:true,onSaved:()=>events.push('draw-courses')}),
   T.loadLive(langData,{courses:[l],saved:true,refresh:true,onSaved:()=>events.push('draw-languages')})
  ]);
  assert.equal(events.filter(x=>x==='data/course-summaries.json?v=1').length,1,'course and language summaries share one cold request');
  assert.ok(events.indexOf('data/course-summaries.json?v=1')<events.indexOf('draw-courses'));
  assert.ok(events.indexOf('data/course-summaries.json?v=1')<events.indexOf('draw-languages'));
  assert.ok(events.indexOf('draw-courses')<events.indexOf(c.data+'?v='+c.v));
  assert.ok(events.indexOf('draw-languages')<events.indexOf(l.data+'?v='+l.v));
  assert.equal(data[c.key].cards.length,T.parseCourseData(__cs.read(path.join(root,c.page),'utf8')).cards.length);
  assert.equal(langData[l.key].cards.length,T.parseCourseData(__cs.read(path.join(root,l.page),'utf8')).cards.length);
 }finally{
  global.fetch=originalFetch;
  if(originalCaches===undefined)delete global.caches;else global.caches=originalCaches;
  if(originalLocation===undefined)delete global.location;else global.location=originalLocation;
  if(originalDocument===undefined)delete global.document;else global.document=originalDocument;
 }
});

test('Today, Practice and Flashcards request cache-backed summaries before the background refresh',()=>{
 const home=read('index.html'),practice=read('study/practice.html'),cards=read('study/flashcards.html');
 assert.match(home,/onSaved:initial\?\(\)=>\{compute\(\);renderAll\(\);/);
 assert.match(practice,/onSaved:initial\?render:null/);
 assert.match(cards,/onSaved:initial\?render:null/);
 assert.match(cards,/courses:T\.LANGS,saved:initial,refresh:initial/);
});
