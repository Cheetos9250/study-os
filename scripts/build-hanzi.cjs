/* Copies stroke data for every character in the Chinese deck and the HSK list into data/hanzi/<codepoint hex>.json.
   Usage: node scripts/build-hanzi.cjs <path to the hanzi-writer-data npm package> */
'use strict';
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),src=process.argv[2];
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const words=read('language-os/study-decks.json').decks.find(d=>d.key==='zh').cards.map(c=>c[1]).concat(read('language-os/hsk-cards.json').map(r=>r[1]));
const chars=[...new Set(words.join('').match(/\p{Script=Han}/gu))];
const missing=[];
for(const c of chars){
 const from=path.join(src,c+'.json');
 if(fs.existsSync(from))fs.copyFileSync(from,path.join(root,'data/hanzi',c.codePointAt(0).toString(16)+'.json'));else missing.push(c);
}
console.log(chars.length-missing.length,'characters; no stroke data:',missing.join('')||'none');
