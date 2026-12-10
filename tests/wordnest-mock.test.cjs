const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {score,right,items}=require('../language-os/wordnest-mock.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const {sections}=JSON.parse(read('language-os/hsk3-mock.json'));

test('the paper has the HSK 3 section sizes and times, with a valid answer for every question',()=>{
 assert.deepEqual(sections.map(s=>[items(s).length,s.minutes]),[[30,23],[30,30],[10,20]]);
 for(const s of sections)for(const it of items(s)){
  if(it.o)assert.ok(it.a>=0&&it.a<it.o.length&&new Set(it.o).size===it.o.length,JSON.stringify(it));
  if(it.order)for(const a of [].concat(it.a))assert.deepEqual([...a].sort(),[...it.order.join('')].sort());
 }
});

test('only characters from the deck and HSK list are used',()=>{
 const known=new Set(JSON.parse(read('language-os/hsk-cards.json')).map(r=>r[1]).join('')
  +JSON.parse(read('language-os/study-decks.json')).decks.find(d=>d.key==='zh').cards.map(c=>c[1]).join(''));
 const unknown=[...JSON.stringify(sections)].filter(c=>/\p{Script=Han}/u.test(c)&&!known.has(c));
 assert.deepEqual([...new Set(unknown)],[]);
});

test('score: all right is 300 and passes, nothing answered is 0',()=>{
 const answers={};
 for(const s of sections)items(s).forEach((it,i)=>{
  if(it.o)answers[s.id+i]=it.a;
  else if(it.order){
   const want=[].concat(it.a)[0],used=[];let rest=want;
   while(rest){const k=it.order.findIndex((w,n)=>!used.includes(n)&&rest.startsWith(w));assert.ok(k>=0,want);used.push(k);rest=rest.slice(it.order[k].length);}
   answers[s.id+i]=used;
  }else answers[s.id+i]=it.a;
 });
 assert.deepEqual([score(sections,answers).total,score(sections,answers).pass],[300,true]);
 assert.deepEqual([score(sections,{}).total,score(sections,{}).pass],[0,false]);
 assert.equal(right({a:'水'},' 水。'),true);
});

test('the page loads the test and it stores nothing',()=>{
 assert.match(read('language-os/index.html'),/<script src="\.\/wordnest-mock\.js\?v=\d+"><\/script>/);
 assert.doesNotMatch(read('language-os/wordnest-mock.js'),/localStorage|sessionStorage|indexedDB/);
});
