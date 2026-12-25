/* Lesson sections as slides (owner, 25 Dec 2026: the accounting textbook as easy slides with pictures).
   split(): course data `sum` rows of one chapter in, a list of slides out; every card, example, table and row is on
   exactly one slide. html(): one slide as HTML, drawn by scripts/study-lesson.js. Pure: no storage.
   Pictures: assets/pics/<name>.webp (Fluent Emoji 3D, MIT, see assets/pics/LICENSE.md).
   s.pic = labelled pictures and the signs between them [["coin","Cash"],">",["package","Inventory"]]; c.pic = picture of a card. */
(function(root,factory){
 'use strict';const api=factory(typeof require==='function'?require('./study-lesson.js'):root.StudyLesson);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.StudySlides=api;
})(typeof window!=='undefined'?window:null,function(Lesson){
 'use strict';
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
 const len=c=>c.items.reduce((n,i)=>n+i[1].length+(i[0]==='li'?25:0),0),lines=e=>e.split('\n').length;
 const two=(list,ok)=>{const out=[];list.forEach(x=>{const last=out[out.length-1];if(last&&last.length===1&&ok(last[0],x))last.push(x);else out.push([x]);});return out;};
 function split(sections){
  const out=[];
  sections.forEach((s,sec)=>{
   const add=o=>out.push(Object.assign({sec,h:s.h},o));
   if(s.pic)add({pic:s.pic});
   two(s.cards||[],(a,b)=>len(a)+len(b)<=230).forEach(cards=>add({cards}));
   if(s.rows)add({rows:s.rows,head:s.head});
   two(s.ex||[],(a,b)=>a.length+b.length<=220&&lines(a)+lines(b)<=7).forEach(ex=>add({ex}));
   (s.tables||[]).forEach(t=>add({tables:[t]}));
   if(s.tip)out[out.length-1].tip=s.tip;
  });
  return out;
 }
 const img=n=>'<img src="assets/pics/'+n+'.webp" alt="" width="104" height="104">',SIGN={'>':'→','<':'←','|':''};
 const picture=p=>'<div class="sl-pic">'+p.map(x=>typeof x==='string'?'<span class="sl-op'+(x==='|'?' gap':/[<>]/.test(x)?' arrow':'')+'">'+(x in SIGN?SIGN[x]:esc(x))+'</span>':'<figure>'+img(x[0])+'<figcaption>'+esc(x[1])+'</figcaption></figure>').join('')+'</div>';
 function html(s,label){
  let h=Lesson.section(s,label);
  if(s.pic)h=h.replace(/<\/div>$/,()=>picture(s.pic)+'</div>');
  let i=0;if(s.cards)h=h.replace(/<div class="sum-card">/g,m=>{const c=s.cards[i++];return c&&c.pic?'<div class="sum-card has-pic">'+img(c.pic):m;});
  return h;
 }
 return {split,html};
});
