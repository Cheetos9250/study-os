// Language OS and reading time for get_overview / GET /summary (the "Study OS live" Doc). Read-only, counts only.
// Language OS answers and words travel inside the English flashcard schedule as "vb/v1/…" entries (language-os/wordnest-sync.js);
// the Pomodoro history and the HSK test date travel inside the home document (scripts/study-cloud.js).
import T from '../../scripts/study-today.js';
import W from '../../scripts/study-wordnest.js';
import H from '../../language-os/wordnest-hsk.js';
import P from '../../language-os/wordnest-plan.js';
import HSK from '../../language-os/hsk-cards.json' with {type:'json'};

const DAY=86400000,VB='vb/v1/',obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const NAMES=Object.fromEntries([...T.COURSES,...T.LANGS].map(c=>[c.key,c.name]));
const lastWeek=now=>Array.from({length:7},(_,i)=>T.dayKey(now-i*DAY));
const perDay=(days,map,unit)=>{const on=days.filter(d=>map[d]>0);return on.reduce((n,d)=>n+map[d],0)+unit+(on.length?' ('+on.map(d=>d+': '+map[d]).join(', ')+')':'');};
const cards=doc=>obj(obj(obj(doc).srs).s);

/** Language OS answers per day, all devices added up like cApplyShadows in language-os/unified-progress.js. */
function answerDays(s){
 const days={};
 for(const [k,e] of Object.entries(s)){
  if(!k.startsWith(VB+'day/'))continue;
  const d=k.split('/').pop(),v=obj(obj(e).value),o=days[d]||(days[d]={answered:0,correct:0});
  o.answered+=Number(v.answered)||0;o.correct+=Number(v.correct)||0;
 }
 return days;
}

/** eng, zh, home: progress documents, or null when one could not be read (a document that was never synced is an empty one); D: parsed data/courses/zh.js, or null. */
export function languageMarkdown({eng,zh,home,D},now){
 const out=['','## Language OS (English and Chinese)',''],week=lastWeek(now);
 if(!eng)out.push('- Answers and English words: not available.');
 else if(!Object.keys(cards(eng)).some(k=>k.startsWith(VB)))out.push('- Answers and English words: nothing synced yet.');
 else{
  const s=cards(eng),days=answerDays(s),w=W.daily({days},eng.srs,null,now),per=W.perDay({days}),last=Object.keys(per).sort().pop();
  const right=week.reduce((n,d)=>n+(per[d]?days[d].correct:0),0),all=week.reduce((n,d)=>n+(per[d]||0),0);
  out.push('- Answers today: '+w.done+' (both languages together)','- Answers in the last 7 days: '+perDay(week,per,'')+(all?', '+Math.round(right/all*100)+'% right':''),
   '- Streak: '+w.streak+' days','- Last day with answers: '+(last||'never'),
   '- English: '+Object.entries(s).filter(([k,e])=>k.startsWith(VB+'word/')&&obj(obj(e).value).seen).length+' words practised, '+w.dueEn+' flashcards due');
 }
 if(!zh||!D)out.push('- Chinese and HSK 3 words: not available.');
 else if(!Object.keys(cards(zh)).length)out.push('- Chinese and HSK 3 words: nothing synced yet.');
 else{
  // last:0 = saved from a story but not studied yet (wordnest-zh-games.js)
  const seen=Object.fromEntries(Object.entries(cards(zh)).filter(([,v])=>v&&v.last!==0));
  const words=H.merge(D,HSK).cards.map(x=>({hz:String(x[1]),mid:x[4]})),c=P.count(HSK,words,seen,[3]);
  out.push('- Chinese: '+words.filter(w=>seen[w.mid]).length+' words studied, '+W.daily(null,null,zh.srs,now).dueZh+' flashcards due','- HSK 3 words studied: '+c.done+' of '+c.of);
 }
 const exam=obj(obj(obj(home).home)._hskplan).exam,left=T.daysUntil(exam,now);
 out.push('- HSK 3 test date: '+(!home?'not available.':Number.isFinite(left)?exam+(left>0?' (in '+left+' days)':left===0?' (today)':' (passed)'):'none chosen.'));
 out.push('','## Reading time (finished 25-minute Pomodoros only)','');
 const log=obj(obj(home).home)._pomolog;
 if(!log)out.push('- Not available.');
 else{
  const days=Object.fromEntries(Object.entries(obj(log.days)).filter(([,n])=>Number(n)>0).map(([d,n])=>[d,Number(n)])),sub={};
  week.forEach(d=>Object.entries(obj(obj(log.bySub)[d])).forEach(([k,n])=>{k=NAMES[k]||'other';sub[k]=(sub[k]||0)+(Number(n)||0);}));
  const none=week.reduce((n,d)=>n+(days[d]||0),0)-Object.values(sub).reduce((a,b)=>a+b,0);
  const by=Object.entries(sub).filter(([,n])=>n>0).map(([k,n])=>k+' '+n);
  out.push('- Today: '+(days[T.dayKey(now)]||0)+' minutes','- Last 7 days: '+perDay(week,days,' minutes'));
  if(by.length)out.push('- By subject, last 7 days: '+by.concat(none>0?['no subject chosen '+none]:[]).join(', ')+' minutes');
 }
 return out.join('\n')+'\n';
}

/** deps: {progress(env,key), courseData(env,courseObj)} from worker.mjs. A read that fails is shown as "not available", never as 0, and bad data never breaks the page. */
export async function languageSection(env,now,deps){
 const get=k=>deps.progress(env,k).catch(()=>null);
 const [eng,zh,home,D]=await Promise.all([get('eng'),get('zh'),get('home'),deps.courseData(env,T.LANGS.find(c=>c.key==='zh')).catch(()=>null)]);
 try{return languageMarkdown({eng,zh,home,D},now);}catch{return '\n## Language OS and reading time\n\n- Not available.\n';}
}
