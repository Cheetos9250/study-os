'use strict';
/* owner, 25 Dec 2026: every picture must match its word, real photos instead of emoji */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),html=read('language-os/index.html');
const {pictures,near}=require('../language-os/wordnest-emoji.js'),{merge}=require('../language-os/wordnest-hsk.js');
const deck=merge(JSON.parse(read('language-os/study-decks.json')).decks.find(d=>d.key==='zh'),JSON.parse(read('language-os/hsk-cards.json'))).cards;

test('Chinese pictures are photos, or a drawing of a digit, an arrow or a colour',()=>{
 const drawn=Object.keys(pictures).filter(k=>!pictures[k].startsWith('p:')).join('');
 assert.equal(drawn,'零一二三四五六七八九十上下左右红色绿色蓝色黄色白色黑色');
 for(const hz of '我 你 他 她 是 很 好 不 的 要 有 没有 什么 这 那 叫 谢谢'.split(' '))assert.ok(!pictures[hz],hz+' cannot be shown in a picture');
 const words=new Set(deck.map(c=>c[1]));for(const hz in pictures)assert.ok(words.has(hz),hz+' is a word of the deck');
});
test('words that share a photo or could be taken for it are never set against each other',()=>{
 assert.ok(near('水','杯子')&&near('杯子','水'));assert.ok(!near('水','茶'));
 assert.match(read('language-os/wordnest-zh-games.js'),/near\(w\.hz,x\.hz\)\|\|pick\.some\(p=>near\(p,x\.hz\)\)/);
 const src=/const NEAR=`([^`]+)`/.exec(html)[1],all=new Set(/const RAW = `([^`]+)`/.exec(html)[1].trim().split('\n').map(l=>l.split('|')[0]));
 for(const w of src.split(/\s+/))assert.ok(all.has(w),w);
 assert.match(html,/!near\(w\.en,x\.en\)/);
});
test('an English word that no photo can show has no picture, and the picture game leaves it out',()=>{
 const photos=new Set(/const PHOTOS=new Set\('([^']+)'/.exec(html)[1].split(' '));
 for(const w of ['opportunity','liability','equity','challenge','priority','routine'])assert.ok(!photos.has(w),w);
 for(const w of photos)assert.ok(new RegExp('^'+w+'\\|','m').test(html),w+' is a word of the list');
 assert.match(html,/if\(mode==='picture'\)pool=pool\.filter\(hasPicture\)/);
});
test('想 and 要 do not both say "to want"',()=>{
 const m=hz=>deck.find(c=>c[1]===hz)[5].split(';')[0];
 assert.equal(m('想'),'to think, would like to');assert.equal(m('要'),'to want');
});
test('Dark Reader leaves Language OS alone: it has its own dark colours',()=>assert.match(html,/<meta name="darkreader-lock">/));
test('a blank in a sentence is as tall as the tile that fills it',()=>assert.match(read('language-os/wordnest-duo.css'),/\.zg-slot\{[^}]*height:33px;margin-bottom:19px;box-sizing:border-box/));
