/* HSK level (4, 5 or 6) of the "More words" cards, for the map of Language OS Chinese. Reads bank-zh.json (rows [level, characters] are words that have a card).
   node scripts/build-zh-levels.cjs → language-os/wordnest-levels.js. Words the HSK 4-6 lists do not have stay "More words". */
'use strict';
const fs=require('fs'),path=require('path'),dir=path.join(__dirname,'../language-os');
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
function build(bank,cards){
 const more=new Set(cards.filter(r=>r[0]===4).map(r=>r[1])),out={4:[],5:[],6:[]};
 for(const [level,hz] of bank)if(more.delete(hz))out[level].push(hz);
 return out;
}
if(require.main===module){
 const out=build(read('bank-zh.json'),read('hsk-cards.json'));
 fs.writeFileSync(path.join(dir,'wordnest-levels.js'),`/* Language OS Chinese: HSK 4, 5 and 6 words that have a card. Made by scripts/build-zh-levels.cjs: do not edit by hand. */
'use strict';
(function(){
 const LEVELS={
${[4,5,6].map(n=>`  ${n}:'${out[n].join(' ')}'`).join(',\n')}
 };
 const of={};for(const n in LEVELS)for(const w of LEVELS[n].split(' '))of[w]=+n;
 if(typeof module==='object'&&module.exports)module.exports=of;else window.WordNestLevels=of;
})();
`);
 console.log([4,5,6].map(n=>'HSK '+n+': '+out[n].length).join(', '));
}
module.exports={build};
