'use strict';
/* mistakes seen in the owner's two screen recordings of 28 Dec 2026 */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const L=path.join(__dirname,'..','language-os'),read=f=>fs.readFileSync(path.join(L,f),'utf8'),J=f=>JSON.parse(read(f));
const {erhua,senses,normPy}=require('../language-os/wordnest-zh-games.js'),{merge}=require('../language-os/wordnest-hsk.js');
const game=read('wordnest-zh-games.js'),cards=merge(J('study-decks.json').decks.find(d=>d.key==='zh'),J('hsk-cards.json')).cards;
const cut=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b));

test('two right answers are never offered together: there / over there, how / how?',()=>{
 const share=(a,b)=>senses(a).some(x=>senses(b).includes(x));
 assert.ok(share('there','over there; yonder'));assert.ok(share('how; what kind','how?; how about?'));assert.ok(share("don't!; must not","don't; other"));
 for(const [a,b] of [['where','there'],['course','of course; certainly'],['hospital','to be in hospital'],['left side','right side'],['once','at once']])assert.ok(!share(a,b),a+' | '+b);
});

test('儿 is written with its syllable: nǎr, not nǎ r',()=>{
 for(const [a,b] of [['nǎ r','nǎr'],['yī xià r','yī xiàr'],['**wán r**\nto play','**wánr**\nto play'],['nǐ qù nǎ r) Where','nǐ qù nǎr) Where']])assert.equal(erhua(a),b);
 for(const s of ['shēng rì','suī rán','rè','ér zi','xīng qī rì','R & r2'])assert.equal(erhua(s),s);
 const odd=cards.filter(c=>/ r$/.test(erhua(c[7][1])));assert.deepEqual(odd,[]);
 for(const c of cards)assert.equal(normPy(erhua(c[7][1])),normPy(c[7][1]),c[1]);          // typing the pinyin is judged as before
});

test('the dictionary meaning is still found for a word with 儿',()=>{
 const pick=new Function('toneless','toneOf',cut(' function pickSense(',' function fillGloss(')+';return pickSense;')(...(({toneless,toneOf})=>[toneless,toneOf])(require('../language-os/wordnest-zh-games.js')));
 const list=[['wan2 r2','wrong'],['deng3 yi1 hui4 r5','to wait a while']];assert.equal(pick(list,'děng yī huìr'),'to wait a while');
});

test('speaking: 那 alone is not 那儿, 一下 is fine for 一下儿',async()=>{
 const {toneless}=require('../language-os/wordnest-zh-games.js');
 const said=new Function('toneless','cleanZh','shard',cut(' async function saidIt(',' function pickSense(')+';return saidIt;')(toneless,s=>s,async ch=>J('../data/cedict/'+ch.codePointAt(0)%64+'.json'));
 assert.equal(await said(['那'],{hz:'那儿',py:'nàr'}),false);assert.equal(await said(['那儿'],{hz:'那儿',py:'nàr'}),true);assert.equal(await said(['哪儿'],{hz:'那儿',py:'nàr'}),true);
 assert.equal(await said(['一下'],{hz:'一下儿',py:'yī xiàr'}),true);
});

test('好 before an adjective means "so"; 好多了 is still "good"',()=>{
 const sense=new Function(cut(' function sense(',' const glossOf=')+';return sense;')();
 const of=l=>{const toks=l.split(' ').filter(t=>!/^[！。]$/.test(t)).map(hz=>({hz}));return sense({hz:l.replace(/ /g,''),toks},toks.findIndex(t=>t.hz==='好'));};
 assert.equal(of('好 大 的 狗 ！'),'so, very');assert.equal(of('我 好 累 。'),'so, very');assert.equal(of('我 买 了 好 几 本 书 。'),'quite (a few)');
 for(const l of ['我 已经 好 多 了 。','我 很 好 。','他 是 好 人 。'])assert.equal(of(l),null,l);
});

test('lesson screen: the bar counts the mistakes still to come, Continue is always there, blanks get no second row',()=>{
 assert.match(game,/total=G\.items\.length\+\(G\.mix\?G\.wrong\.length:0\)/);assert.match(game,/done\/total\*100/);
 assert.match(game,/zg-cont" data-action="zg-next"'\+\(all\?'':' disabled'\)/);assert.match(game,/it\.dir!=='gap'&&!FILL\(it\.dir\)\?/);
});
