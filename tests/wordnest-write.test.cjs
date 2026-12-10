const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {file,hanOnly,pick}=require('../language-os/wordnest-write.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');

test('every character in the deck and HSK list has stroke data',()=>{
 const words=JSON.parse(read('language-os/study-decks.json')).decks.find(d=>d.key==='zh').cards.map(c=>c[1])
  .concat(JSON.parse(read('language-os/hsk-cards.json')).map(r=>r[1]));
 const missing=[...new Set(hanOnly(words.join('')))].filter(c=>!fs.existsSync(path.join(__dirname,'..','data/hanzi',file(c))));
 assert.deepEqual(missing,[]);
});

test('pick takes due words, then new, then the rest, and skips words without characters',()=>{
 const words=[{mid:'later',hz:'一'},{mid:'new',hz:'二'},{mid:'due',hz:'三'},{mid:'abc',hz:'abc'}];
 const srs={later:{due:200},due:{due:50},abc:{due:1}};
 assert.deepEqual(pick(words,srs,100,10).map(w=>w.mid),['due','new','later']);
 assert.equal(pick(words,srs,100,1).length,1);
});

test('the page loads writing practice and it adds no storage key',()=>{
 assert.match(read('language-os/index.html'),/<script src="\.\/wordnest-write\.js\?v=\d+"><\/script>/);
 assert.doesNotMatch(read('language-os/wordnest-write.js'),/localStorage|sessionStorage|indexedDB/);
});
