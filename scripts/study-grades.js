/* Study OS grades: weighted course scores, letter grade, what is needed on the rest, and an estimated GPA.
   Pure functions; the page stores data under KEY in this browser only. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.StudyGrades=api;})(typeof self!=='undefined'?self:this,function(){
 'use strict';
 const KEY='studyos.grades.v1';
 const DEFAULT_SCALE=[[80,'A'],[75,'B+'],[70,'B'],[65,'C+'],[60,'C'],[55,'D+'],[50,'D'],[0,'F']];
 /* English for Communication 1 syllabus (Classroom, 2026): every cut is 0.5 below the round number */
 const EC1_SCALE=[[84.5,'A'],[79.5,'B+'],[74.5,'B'],[69.5,'C+'],[64.5,'C'],[59.5,'D+'],[54.5,'D'],[0,'F']];
 /* Using Spreadsheet Software for Accounting syllabus (1201118): every cut is 0.5 below the round number, D from 49.5 */
 const SHEET_SCALE=[[79.5,'A'],[74.5,'B+'],[69.5,'B'],[64.5,'C+'],[59.5,'C'],[54.5,'D+'],[49.5,'D'],[0,'F']];
 const sameScale=(a,b)=>a.length===b.length&&a.every((x,i)=>x[0]===b[i][0]&&x[1]===b[i][1]);
 /* Curved (group-based) courses have no fixed cut-offs: no letter, not counted in GPA (owner, 5 Dec 2026) */
 const isCurved=c=>/curved|math(ematics)? for life/i.test(String(c&&c.name||''));
 const POINTS={'A':4,'B+':3.5,'B':3,'C+':2.5,'C':2,'D+':1.5,'D':1,'F':0};
 const num=v=>{const n=Number(String(v==null?'':v).replace(',', '.'));return Number.isFinite(n)?n:null;};
 function normScale(s){if(!Array.isArray(s))return DEFAULT_SCALE.map(x=>[...x]);const out=s.filter(x=>Array.isArray(x)&&Number.isFinite(x[0])&&Object.prototype.hasOwnProperty.call(POINTS,x[1])).map(x=>[x[0],x[1]]).sort((a,b)=>b[0]-a[0]);return out.length?out:DEFAULT_SCALE.map(x=>[...x]);}
 function normItem(it,i){if(!it||typeof it!=='object')return null;const w=num(it.weight),mx=num(it.max),g=it.got==null||it.got===''?null:num(it.got);
  return {id:typeof it.id==='string'&&it.id?it.id.slice(0,40):'i'+i,name:String(it.name||'Item').slice(0,40),weight:w!=null&&w>=0&&w<=100?w:0,max:mx!=null&&mx>0?mx:100,got:g!=null&&g>=0?g:null};}
 /* Typed item numbers: {weight,got,max} to save, or {bad: field, msg}. Up to 150% of full marks is bonus (result() counts that much); more is a typing slip. */
 function checkItem(weight,got,max){const w=String(weight).trim()===''?null:num(weight),m=num(max),g=String(got).trim()===''?null:num(got);
  if(w==null||w<0||w>100)return {bad:'weight',msg:'Weight must be a number from 0 to 100.'};
  if(!(m>0))return {bad:'max',msg:'Out of must be a number above 0.'};
  if(String(got).trim()!==''&&!(g>=0&&g!=null))return {bad:'got',msg:'Score must be a number, 0 or more.'};
  if(g>m*1.5)return {bad:'got',msg:'Score '+g+' is too high for “Out of '+m+'”. Check both numbers.'};
  return {weight:w,got:g,max:m,msg:g>m?'Above full marks: counted as bonus.':''};}
 /* the grade the registrar published (owner, 24 Dec 2026): optional, replaces the letter worked out from the items */
 function officialGrade(v){const g=String(v==null?'':v).trim().toUpperCase();return g in POINTS||g==='S'||g==='U'?g:'';}
 /* a course from an import link is the saved one with the same id, else the same name ("(curved)" / "(0 credits)" endings ignored) */
 const nameKey=n=>String(n).replace(/\s*\([^)]*\)\s*$/,'').trim().toLowerCase();
 function findSame(courses,c){return courses.find(x=>x.id===c.id)||courses.find(x=>nameKey(x.name)===nameKey(c.name));}
 function normCourse(c,i){if(!c||typeof c!=='object')return null;const cr=num(c.credits);
  const g=officialGrade(c.grade);
  return {...(g?{grade:g}:{}),id:typeof c.id==='string'&&c.id?c.id.slice(0,40):'g'+i,name:String(c.name||'Course').slice(0,60),credits:/intensive english/i.test(String(c.name||''))?0:cr!=null&&cr>=0&&cr<=12?cr:3,/* 0 = non-credit course (e.g. Intensive English): shown, not in GPA */
   items:(Array.isArray(c.items)?c.items:[]).slice(0,40).map(normItem).filter(Boolean),scale:courseScale(c)};}
 function courseScale(c){const sc=normScale(c.scale),n=String(c.name||'');if(!sameScale(sc,DEFAULT_SCALE))return sc;
  return (/english for communication 1/i.test(n)?EC1_SCALE:/spreadsheet/i.test(n)?SHEET_SCALE:sc).map(x=>[...x]);}
 function load(raw){let o={};try{o=JSON.parse(raw||'{}')||{};}catch{o={};}return {courses:(Array.isArray(o.courses)?o.courses:[]).slice(0,30).map(normCourse).filter(Boolean)};}
 function letterFor(pct,scale){for(const [min,l] of normScale(scale))if(pct>=min)return l;return 'F';}
 function result(c){
  const weightTotal=c.items.reduce((n,x)=>n+x.weight,0);
  const done=c.items.filter(x=>x.got!=null),doneWeight=done.reduce((n,x)=>n+x.weight,0);
  const earned=done.reduce((n,x)=>n+x.weight*Math.min(x.got,x.max*1.5)/x.max,0);
  const remaining=Math.max(0,weightTotal-doneWeight);
  const scale=normScale(c.scale);
  // Letter = grade on the points earned so far (owner, 5 Dec 2026: no projection; open items count as 0).
  const pctSoFar=doneWeight?earned/doneWeight*100:null;
  const curved=isCurved(c);
  const noCredit=c.credits===0&&!curved;/* non-credit course: the registrar gives S / U, not a letter */
  const letter=c.grade?c.grade:curved||!done.length?'':noCredit?(pctSoFar>=50?'S':'U'):letterFor(earned,scale);
  const needs=curved||c.grade?[]:scale.filter(x=>x[1]!=='F').map(([min,l])=>({letter:l,need:remaining>0?(min-earned)/remaining*100:NaN}));
  return {weightTotal,doneWeight,earned,remaining,pctSoFar,letter,needs,curved,final:remaining===0&&done.length>0};
 }
 /* Score needed on the final for each letter. The final is the ungraded item named "final" (or the only ungraded item);
    other ungraded items are assumed at your rate so far. Returns null when there is no such item or no rate to assume. */
 function finalNeeds(c){
  if(isCurved(c)||c.grade)return null;
  const r=result(c),open=c.items.filter(x=>x.got==null&&x.weight>0);if(!open.length)return null;
  const fin=open.find(x=>/final/i.test(x.name))||(open.length===1?open[0]:null);if(!fin)return null;
  const others=open.filter(x=>x!==fin),rate=r.pctSoFar==null?null:r.pctSoFar/100;
  if(others.length&&rate==null)return null;
  const otherPts=others.reduce((n,x)=>n+x.weight*rate,0);
  return {item:fin,assumedPct:others.length?rate*100:null,needs:normScale(c.scale).filter(x=>x[1]!=='F').map(([min,l])=>{
   const pct=(min-r.earned-otherPts)/fin.weight*100;return {letter:l,pct,score:pct/100*fin.max};})};
 }
 function gpa(courses){let pts=0,credits=0;for(const c of courses){const r=result(c);if(!r.letter||!c.credits||!(r.letter in POINTS))continue;pts+=POINTS[r.letter]*c.credits;credits+=c.credits;}return {gpa:credits?pts/credits:0,credits};}
 return {KEY,DEFAULT_SCALE,EC1_SCALE,SHEET_SCALE,isCurved,POINTS,num,officialGrade,checkItem,findSame,load,result,gpa,letterFor,finalNeeds};
});
