const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const {bankWords,searchBank,pickSix}=require('../language-os/wordnest-dict.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),rows=JSON.parse(read('language-os/bank-en.json')),list=bankWords(rows);

test('the English bank has every level, each word once, and complete rows',()=>{
 const n={};for(const r of rows)n[r[0]]=(n[r[0]]||0)+1;
 assert.deepEqual(n,{A1:1062,A2:1242,B1:2140,B2:2416,C1:910,C2:866});
 assert.equal(new Set(list.map(w=>w.id)).size,rows.length);
 for(const r of rows){
  assert.equal(r.length,4,r[1]);
  assert.match(r[1],/^[A-Za-zé.' \/-]+[A-Za-zé.\d]*( player)?$/,r[1]);
  assert.match(r[3],/[\u0E00-\u0E7F]/,r[1]);assert.ok(r[3].length<=100,r[1]);          // 100 = the Add form's maxlength
 }
 for(const w of list)assert.match(w.pos,/^[a-z +,]+$/,w.en);
 assert.ok(!list.some(w=>/\b(n|v|adj|adv)\b/.test(w.pos)),'every part of speech has its full name');
});

test('search: the word first, then words that start with it, then the rest; other spellings and Thai too',()=>{
 assert.equal(searchBank('tax',list)[0].en,'tax');
 assert.equal(searchBank('colour',list)[0].en,'color');
 assert.ok(searchBank('ภาษี',list).some(w=>w.en==='tax'));
 assert.deepEqual(searchBank('  ',list),[]);assert.equal(searchBank('a',list).length,20);
 assert.ok(searchBank('sustain',list).slice(0,2).every(w=>w.en.startsWith('sustain')));
});

test('a matching round has six words and no two with the same Thai',()=>{
 for(let i=0;i<50;i++){const six=pickSix(list);assert.equal(six.length,6);assert.equal(new Set(six.map(w=>w.th)).size,6);}
 assert.equal(pickSix([{th:'ก'},{th:'ก'}]).length,1);
});

test('the bank stays out of the lessons, saves no schedule and loads only when needed',()=>{
 const html=read('language-os/index.html'),js=read('language-os/wordnest-dict.js');
 assert.match(html,/const getWord=id=>allWords\(\)\.find\(w=>w\.id===id\)\|\|bankWord\(id\);/);
 assert.match(js,/if\(!String\(id\)\.startsWith\('bank-'\)\)return baseRecord\(id,correct\);\s+if\(window\.WordNestSync\)WordNestSync\.count\(correct,null\);/);
 assert.equal(js.split('bank-en.json?v=').length,2);
 assert.doesNotMatch(html+read('sw.js'),/bank-en/);
 const source=new Function(js.match(/ const source=levels=>.*;/)[0]+'return source;')();          // the lists are named under a level and under search results
 assert.match(source(['B1','C2']),/Yukio Tono, Tokyo University of Foreign Studies; .*Octanove.*CC BY-SA 4\.0/);assert.doesNotMatch(source(['A1']),/Octanove/);assert.doesNotMatch(source(['C1']),/CEFR-J/);
 assert.equal(js.split('source(').length,3);
});
