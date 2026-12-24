'use strict';
/* 25 Dec 2026: the English shown for a Chinese card is the everyday meaning, not a surname, a place or a rare dictionary entry. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..','language-os',f),'utf8');
const rows=JSON.parse(read('hsk-cards.json')),by=new Map(rows.map(r=>[r[1],r]));
const NOTE=eval(read('wordnest-zh-games.js').match(/NOTE=(\/.*?\/i)/)[1]);          // the notes the games skip
const shown=r=>r[4].split(/;\s*/).find(x=>!NOTE.test(x))||r[4];

test('no card shows a surname, a variant, a place or a cross-reference as its meaning',()=>{
 const odd=/^(surname|(old |japanese |erhua )?variant|abbr|see |used in|CL:)|\b(taiwan|county|\w+ district|township|prefecture|croatia|dynasty|kangxi)\b/i;
 assert.deepEqual(rows.filter(r=>odd.test(shown(r))).map(r=>r[1]+': '+shown(r)),[]);
});
test('the words that were wrong show their everyday meaning',()=>{
 const want={成功:'to succeed',和平:'peace',克:'gram',钟:'clock',修:'to repair',成:'to become',黄:'yellow',汤:'soup',龙:'dragon',富:'rich',
  种:'kind',季节:'season',意思:'meaning',只要:'as long as',借:'to borrow',一起:'together'};
 for(const [w,m] of Object.entries(want))assert.equal(shown(by.get(w)),m,w);
 for(const [w,p] of Object.entries({结实:'jiē shi',所长:'suǒ zhǎng',本事:'běn shi',工夫:'gōng fu',生意:'shēng yi'}))assert.equal(by.get(w)[2],p,w);
 const thai=JSON.parse(read('zh-thai.json'));          // the Thai follows the reading on the card
 assert.match(thai['重'],/^หนัก/);assert.equal(thai['假'],'ปลอม');assert.equal(thai['所长'],'ผู้อำนวยการ (สถาบัน)');
});
test('their topic follows the right meaning too',()=>{
 const T=require('../language-os/wordnest-topics.js');for(const r of rows)if(r[5])T.hint(r[1],r[5]);
 for(const [w,t] of Object.entries({成功:'actions',红:'feelings',黑:'feelings',可乐:'food',结实:'feelings',导演:'people',和平:'other'}))assert.equal(T.of(w),t,w);
});
test('no card was lost and both readers of the file ask for the same version',()=>{
 assert.equal(rows.length,2299);assert.equal(by.size,2299);
 const v=['wordnest-hsk.js','wordnest-plan.js'].map(f=>read(f).match(/hsk-cards\.json\?v=(\d+)/)[1]);
 assert.equal(v[0],v[1]);assert.ok(+v[0]>=9);
});
