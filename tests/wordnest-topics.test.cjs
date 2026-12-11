const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const T=require('../language-os/wordnest-topics.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const hsk=JSON.parse(read('language-os/hsk-cards.json'));for(const r of hsk)if(r[5])T.hint(r[1],r[5]);
const words=[...new Set(JSON.parse(read('language-os/study-decks.json')).decks.find(d=>d.key==='zh').cards.map(c=>c[1])
 .concat(JSON.parse(read('language-os/hsk-cards.json')).map(r=>r[1])))];

test('most words have a topic and every topic has words',()=>{
 const n={};for(const w of words)n[T.of(w)]=(n[T.of(w)]||0)+1;
 for(const [id] of T.list)assert.ok(n[id]>0,id);
 assert.ok(n.other<words.length/4,'other: '+n.other);
 assert.equal(T.of('米饭'),'food');assert.equal(T.of('妈妈'),'people');assert.equal(T.of('虽然'),'other');
});

test('the page loads topics before the games',()=>{
 const html=read('language-os/index.html');
 assert.ok(html.indexOf('wordnest-topics.js')>0&&html.indexOf('wordnest-topics.js')<html.indexOf('wordnest-zh-games.js'));
});
