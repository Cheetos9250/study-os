/* Language OS Chinese: HSK 1–3 words (language-os/hsk-cards.json, rows [level, characters, pinyin, Thai (not used), English, topic guess (optional)])
   added to the Chinese deck as chapters "HSK 1"–"HSK 3", so flashcards, games and the dictionary use them.
   Only words the lesson chapters do not already have. Meanings show as "Thai · English": the Thai comes from zh-thai.json ({characters: Thai}, AI-made).
   Card ids are "hsk-<characters>": never change them,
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
 function addThai(deck,thai){
  if(deck.thai||!thai)return deck;
  deck.thai=true;
  for(const c of deck.cards){
   const t=thai[c[1]];if(!t)continue;
   const line=s=>String(s).replace('\n',()=>'\n'+t+'\n');
   c[2]=line(c[2]);c[6]=line(c[6]);c[5]=t+' · '+c[5];
  }
  return deck;
 }
 if(typeof module==='object'&&module.exports){module.exports={merge,addThai};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh')return;
 let rows=null,thai=null;
 const baseDeck=uDeck;
 uDeck=function(key){
  const d=baseDeck(key);
  return d&&d.key==='zh'&&rows?addThai(merge(d,rows),thai):d;
 };
 const get=url=>fetch(url).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();});
 const th=get('./zh-thai.json?v=1').catch(()=>null);   // no Thai: the English still shows
 get('./hsk-cards.json?v=5')
  .then(async j=>{thai=await th;rows=j;if(window.WordNestTopics)for(const r of j)if(r[5])WordNestTopics.hint(r[1],r[5]);render();})
  .catch(()=>toast('Could not load the HSK words'));
})();
