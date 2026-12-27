/* Draws one lesson section of a course (data `sum` rows). Shared by the course engine and the read-only
   textbook page (subjects/textbook.html). Pure: text in, HTML out; no storage. */
(function(root,factory){
 'use strict';const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.StudyLesson=api;
})(typeof window!=='undefined'?window:null,function(root){
 'use strict';
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const rich=s=>{const h=esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');return root&&root.StudyMatrix?root.StudyMatrix(h):h;};
 /* a line "Dr Cash 500" or "   Cr Sales 500" (3 no-break spaces) = journal entry: the amount gets its own column */
 const ans=x=>rich(x).replace(/==(.+?)==/g,'<span class="ans">$1</span>')
  .replace(/(?:^|<br>)(\u00a0{3})?((?:Dr|Cr) [^<]+) ([\d,.]+)(?=<br>|$)/g,(m,cr,acct,amt)=>'<span class="jl'+(cr?' cr':'')+'"><span>'+acct+'</span> <span>'+amt+'</span></span>').replace(/(class="jl.*?<\/span><\/span>)<br>/g,'$1');
 /* s.tables = [{t:title, head:[…], rows:[[…]]}]: any number of columns; numbers line up on the right, a first cell in ** ** marks a total row */
 const num=x=>/^\(?[−–-]?[฿]?[\d,.]+[%x×]?\)?( ([FU]|Dr|Cr))?$|^[–—-]$/.test(String(x).replace(/\*\*|==/g,'').trim());
 const table=t=>(t.t?'<div class="sum-k">'+ans(t.t)+'</div>':'')+'<div class="tbl-wrap"><table class="lt"><tr>'+t.head.map((h,i)=>'<th'+(i&&t.rows.every(r=>!r[i]||num(r[i]))?' class="n"':'')+'>'+rich(h)+'</th>').join('')+'</tr>'
  +t.rows.map(r=>'<tr'+(/^\*\*/.test(r[0])?' class="tot"':'')+'>'+r.map((c,i)=>'<td'+(i&&num(c)?' class="n"':'')+'>'+ans(c)+'</td>').join('')+'</tr>').join('')+'</table></div>';
 /* note-style summary in cards (owner, 30 Nov 2026), same content as the study sheet Claude made:
    s.cards = [{t:title, items:[[kind,text]]}] with kind p (text), li (bullet), f (formula, monospace), note (small);
    s.ex = worked examples, a string (==answer== shows red) or [question, answer]. Older s.p / s.f still work. */
 function section(s,label){
  let h='<div class="sec"><h2><span class="chtag">'+esc(label)+'</span>'+esc(s.h)+'</h2>',cards=s.cards||[];
  if(!s.cards&&(s.p||s.f)) cards=(s.p?[{t:'Key idea',items:s.p.map(x=>['p',x])}]:[]).concat(s.f?[{t:'Formula',items:s.f.map(x=>['f',x])}]:[]);
  if(s.intro) h+='<div class="sum-intro">'+s.intro.map(x=>'<p>'+ans(x)+'</p>').join('')+'</div>';
  if(cards.length||s.ex){
   const card=c=>{let h='<div class="sum-card">'+(c.t?'<div class="sum-k">'+ans(c.t)+'</div>':''),ul='';
    (c.items||[]).forEach(([k,v])=>{ if(k==='li'){ul+='<li>'+ans(v)+'</li>';return;} if(ul){h+='<ul>'+ul+'</ul>';ul='';}
     h+=k==='f'?'<div class="sum-f">'+ans(v)+'</div>':k==='note'?'<p class="sum-note">'+ans(v)+'</p>':'<p>'+ans(v)+'</p>'; });
    return h+(ul?'<ul>'+ul+'</ul>':'')+'</div>';};
   const left=cards.map(card).join('');
   const right=(s.ex||[]).map(e=>Array.isArray(e)?'<div class="ex"><div>'+ans(e[0])+'</div>'+(e[1]?'<div class="ans">= '+ans(e[1])+'</div>':'')+'</div>':'<div class="ex">'+ans(e)+'</div>').join('');
   h+='<div class="sum-grid'+(left&&right?'':' one')+'">'+(left?'<div class="sum-l">'+left+'</div>':'')+(right?'<div class="sum-ex">'+right+'</div>':'')+'</div>';
  }
  h+=(s.tables||[]).map(table).join('');
  if(s.rows){ h+='<div class="tbl-wrap"><table>'+(s.head?'<tr><th>'+esc(s.head[0])+'</th><th>'+esc(s.head[1])+'</th></tr>':'')+s.rows.map(r=>'<tr><td>'+rich(r[0])+'</td><td>'+rich(r[1])+'</td></tr>').join('')+'</table></div>'; }
  if(s.link) h+='<p><a class="sum-link" href="'+esc(s.link[1])+'">'+esc(s.link[0])+' →</a></p>';
  if(s.tip) h+='<div class="tip">'+rich(s.tip)+'</div>';
  return h+'</div>';
 }
 return {section,ans,table};
});
