/* Language OS Chinese: a word passes only after it was remembered three days in a row (owner, 2 Jan 2027), and the panda's rank counts passed words.
   No new data: the day is kept in the schedule's own "ivl" (1 = first day, 2 = second day, 3 or more = passed), so words learned before keep their place.
   - right on a new or forgotten word: day 1, asked again tomorrow
   - right the next day: day 2, asked again tomorrow; right once more: passed, then the gaps grow as before
   - a day left out before the word has passed: back to day 1. Wrong at any time: the word comes back and starts again from day 1
   Also loaded by subjects/zh.html, which rates the same cards. */
'use strict';
(function(){
 const DAY=86400000,PASS=3;
 /* base(entry, rating) is the schedule of every other subject; start(time) = midnight of that day */
 function schedule(input,rating,base,start,now=Date.now()){
  const was=Object.assign({},input);delete was.rl;          // rl: the old shortcut that brought a forgotten word back at half its gap
  const s=base(input?was:undefined,rating);delete s.rl;
  if(rating===1||was.st!=='rev'&&rating===2)return s;       // wrong, or "hard" on a word not remembered yet: again in some minutes
  const on=was.st==='rev'?Number(was.ivl)||0:0;
  if(on>=PASS)return s;
  if(on&&now<Number(was.due)){s.st='rev';s.ivl=on;s.due=was.due;return s;}   // right again on the same day is not a new day
  const late=on>0&&start(now)>start(Number(was.due)||0);
  s.st='rev';s.ivl=late?1:on+1;s.due=start(now)+(s.ivl<PASS?1:s.ivl)*DAY;
  return s;
 }
 /* Words on day 1 or 2 that must be answered today go first: a day late they start again, while a passed word loses nothing by waiting.
    The rest keep their order. entry(x) = the schedule of x */
 function order(list,entry,start,now=Date.now()){
  const today=x=>{const v=entry(x);return !!v&&v.st==='rev'&&Number(v.ivl)<PASS&&Number(v.due)<=now&&start(Number(v.due))===start(now);};
  return list.filter(today).concat(list.filter(x=>!today(x)));
 }
 const passed=v=>!!v&&v.st==='rev'&&Number(v.ivl)>=PASS;
 /* 0 = not remembered yet, 1 and 2 = days in a row, 3 = passed */
 const dayOf=v=>!v||v.st!=='rev'?0:Math.min(PASS,Number(v.ivl)||0);
 /* the ranks of the old imperial examinations: [words passed, name, pinyin, Thai]. HSK 1 and 2 together are about 500 words, HSK 1-3 about 1,000 */
 const RANKS=[[0,'学徒','xuétú','ศิษย์ฝึกหัด'],[50,'书生','shūshēng','นักอ่าน'],[150,'秀才','xiùcai','ผ่านสอบระดับอำเภอ'],[300,'举人','jǔrén','ผ่านสอบระดับมณฑล'],[500,'进士','jìnshì','ผ่านสอบหน้าพระที่นั่ง'],[1000,'翰林','hànlín','ราชบัณฑิต'],[2000,'状元','zhuàngyuan','จอหงวน ที่หนึ่งของแผ่นดิน']]
  .map(([from,hz,py,th],i)=>({n:i+1,from,hz,py,th}));
 function rank(words){
  const i=RANKS.reduce((a,r,k)=>words>=r.from?k:a,0),next=RANKS[i+1]||null;
  return {...RANKS[i],next,left:next?next.from-words:0,part:next?(words-RANKS[i].from)/(next.from-RANKS[i].from):1};
 }
 const api={PASS,schedule,order,passed,dayOf,RANKS,rank};
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 window.WordNestZhDays=api;
 if(!window.WORDNEST||WORDNEST.lang!=='zh'||typeof uSchedule!=='function')return;
 const base=uSchedule;
 uSchedule=(input,rating)=>schedule(input,rating,base,uStartDay);
 const baseQueue=uQueue;
 uQueue=function(d,src){const q=src?baseQueue(d,src):baseQueue(d),s=uReadSrs(d).s;return {...q,items:order(q.items,x=>s[x.mid],uStartDay)};};
})();
