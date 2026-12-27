'use strict';
/* 点 and 对 under a sentence mean what they mean there (owner, 27 Dec 2026: 对她好点 showed "right" and "o'clock") */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const game=fs.readFileSync(path.join(__dirname,'..','language-os/wordnest-zh-games.js'),'utf8');
const sense=new Function(game.slice(game.indexOf(' function sense('),game.indexOf(' const glossOf='))+';return sense;')();
const of=(line,word)=>{const toks=line.split(' ').map(hz=>({hz}));return sense({hz:toks.map(t=>t.hz).join(''),toks:toks.filter(t=>!/^[，。！？]$/.test(t.hz))},toks.filter(t=>!/^[，。！？]$/.test(t.hz)).findIndex(t=>t.hz===word));};

test('点',()=>{
 for(const l of ['对 她 好 点 。','快 一 点 ！','给 我 一 点 钱 。','你 有 点 胖 。'])assert.equal(of(l,'点'),'a little, a bit',l);
 for(const l of ['你 几 点 起床 ？','现在 九 点 了 。','现在 一 点 半 。','我 十 一 点 上床 。','让 我们 在 一 点 见面 。'])assert.equal(of(l,'点'),null,l);          // null: the card's "o'clock"
 for(const l of ['我们 点 了 中餐 。','还是 点 外卖 吧 。'])assert.equal(of(l,'点'),'to order (food)',l);
});

test('对',()=>{
 for(const l of ['对 她 好 点 。','我 对 英语 感兴趣 。','他 对 我 很 好 。'])assert.equal(of(l,'对'),'to, towards, for',l);
 for(const l of ['你 是 对 的 。','他 对 吗 ？','对 ， 我 没关系 。','这样 才 对 。','这 个 不 对 。'])assert.equal(of(l,'对'),null,l);          // null: the card's "right"
});
