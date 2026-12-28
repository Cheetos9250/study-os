/* Language OS Chinese: HSK 1–3 words (language-os/hsk-cards.json, rows [level, characters, pinyin, Thai (not used), English, topic guess (optional)])
   added to the Chinese deck as chapters "HSK 1"–"HSK 3", so flashcards, games and the dictionary use them.
   Only words the lesson chapters do not already have. Word meanings show in Thai only (owner, 12 Dec 2026), from zh-thai.json ({characters: Thai}, AI-made);
   the English stays unseen in slot 8, for telling same-meaning words apart and for dictionary search.
   Card ids are "hsk-<characters>": never change them,
   review progress (zh-vocab-v1-srs) hangs on them. */
'use strict';
(function(){
 function merge(deck,rows){
  if(deck.cards.some(c=>String(c[4]).startsWith('hsk-')))return deck;
  const have=new Set(deck.cards.map(c=>c[1]));
  for(const n of [1,2,3,4])deck.cats.push(['h'+n,n===4?'More words':'HSK '+n]);   // 4 = words of older HSK lists that the 2026 HSK 1-3 lists do not have
  deck.level={};          // HSK level of every word, also of book-lesson words: the path puts those in their level
  for(const [n,hz,py,,en] of rows){
   deck.level[hz]=n;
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
   const only=s=>String(s).split('\n')[0]+'\n'+t;          // the heading line, then Thai
   c[8]=c[5];c[2]=only(c[2]);c[6]=only(c[6]);c[5]=t;
  }
  return deck;
 }
 if(typeof module==='object'&&module.exports){module.exports={merge,addThai};return;}
 if(!window.WORDNEST||WORDNEST.lang!=='zh')return;
 let rows=null,thai=null;
 /* "nǎ r" on a card reads nǎr; done again when cards or Thai were added */
 function joinR(d){
  const now=d.cards.length+(d.thai?'t':'');if(d.joined===now)return d;
  const fix=x=>typeof x==='string'?WordNestPinyin.erhua(x):Array.isArray(x)?x.map(fix):x;
  d.joined=now;for(const c of d.cards)for(const i of [2,5,6,7,8])if(c[i])c[i]=fix(c[i]);
  return d;
 }
 const baseDeck=uDeck;
 uDeck=function(key){
  const d=baseDeck(key);if(!d||d.key!=='zh')return d;
  if(rows)addThai(merge(d,rows),thai);
  return joinR(d);
 };
 const get=url=>fetch(url).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();});
 const th=get('./zh-thai.json?v=3').catch(()=>null);   // no Thai: the English still shows
 get('./hsk-cards.json?v=10')
  .then(async j=>{thai=await th;rows=j;if(window.WordNestTopics)for(const r of j)if(r[5])WordNestTopics.hint(r[1],r[5]);render();})
  .catch(()=>toast('Could not load the HSK words'));
})();
