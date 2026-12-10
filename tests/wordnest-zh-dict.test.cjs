const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const D=require('../language-os/wordnest-zh-dict.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');

test('toneMarks turns numbered pinyin into accents',()=>{
 assert.equal(D.toneMarks('xue2 xi2'),'xué xí');
 assert.equal(D.toneMarks('ni3 hao3'),'nǐ hǎo');
 assert.equal(D.toneMarks('lu:4 you3 gou3 dui4'),'lǜ yǒu gǒu duì');
 assert.equal(D.toneMarks('Zhong1 guo2 de5'),'Zhōng guó de');
 assert.equal(D.toneMarks('3C san1 C'),'3C sān C');
});

test('every word sits in the shard the page will ask for',()=>{
 const entry=w=>JSON.parse(read('data/cedict/'+D.shard(w)+'.json'))[w];
 for(const w of ['学习','学','习','你好','图书馆'])assert.ok(entry(w),w);
 assert.match(entry('学习')[0][1],/to learn/);
});

test('deckMatches finds cards by characters, pinyin without tones, and meaning',()=>{
 const words=[{hz:'学习',py:'xué xí',th:'เรียน',en:'to study'},{hz:'书',py:'shū',th:'หนังสือ',en:'book'}];
 const hz=q=>D.deckMatches(q,words).map(w=>w.hz);
 assert.deepEqual(hz('学'),['学习']);
 assert.deepEqual(hz('xuexi'),['学习']);
 assert.deepEqual(hz('book'),['书']);
 assert.deepEqual(hz('หนังสือ'),['书']);
 assert.deepEqual(hz(''),[]);
});

test('the page loads the dictionary, and it stores nothing',()=>{
 assert.match(read('language-os/index.html'),/<script src="\.\/wordnest-zh-dict\.js\?v=\d+"><\/script>/);
 assert.doesNotMatch(read('language-os/wordnest-zh-dict.js'),/localStorage|sessionStorage|indexedDB/);
});
