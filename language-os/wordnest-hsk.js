/* Language OS Chinese: HSK 1–3 words (language-os/hsk-cards.json, rows [level, characters, pinyin, Thai (may be empty), English, topic guess (optional)]; only English is shown)
   added to the Chinese deck as chapters "HSK 1"–"HSK 3", so flashcards, games and the dictionary use them.
   Only words the lesson chapters do not already have. Card ids are "hsk-<characters>": never change them,
   review progress (zh-vocab-v1-srs) hangs on them. */
'use strict';
(function(){
 function merge(deck,rows){
  if(deck.cards.some(c=>String(c[4]).startsWith('hsk-')))return deck;
  const have=new Set(deck.cards.map(c=>c[1]));
  for(const n of [1,2,3,4])deck.cats.push(['h'+n,n===4?'More words':'HSK '+n]);   // 4 = words of older HSK lists that the 2026 HSK 1-3 lists do not have
  for(const [n,hz,py,,en] of rows){
   if(have.has(hz))continue;
   const short=en;
   deck.cards.push(['h'+n,hz,'**'+py+'**\n'+short,(n===4?'More words':'HSK '+n),'hsk-'+hz,short,'**'+hz+' · '+py+'**\n'+short,[hz,py,py]]);
  }
  return deck;
 }
 if(typeof module==='object'&&module.exports){module.exports={merge};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh')return;
 let rows=null;
 const baseDeck=uDeck;
 uDeck=function(key){
  const d=baseDeck(key);
  return d&&d.key==='zh'&&rows?merge(d,rows):d;
 };
 fetch('./hsk-cards.json?v=5').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();})
  .then(j=>{rows=j;if(window.WordNestTopics)for(const r of j)if(r[5])WordNestTopics.hint(r[1],r[5]);render();})
  .catch(()=>toast('Could not load the HSK words'));
})();
