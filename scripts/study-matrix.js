/* Draws a matrix written as [[1, 2], [3, 4]] in question text as a real bracketed grid (25 Dec 2026).
   Takes HTML that is already escaped; anything else is returned unchanged. The data files keep the plain text. */
(function(root,factory){
 'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root&&root.document){root.StudyMatrix=api;const s=document.createElement('style');
  s.textContent='.mx{display:inline-grid;gap:.15em .8em;vertical-align:middle;margin:.2em .15em;padding:.15em .5em;text-align:center;line-height:1.25;white-space:nowrap;font-variant-numeric:tabular-nums;'
   +'background:linear-gradient(currentColor,currentColor) 0 0/.3em 1.5px,linear-gradient(currentColor,currentColor) 0 100%/.3em 1.5px,linear-gradient(currentColor,currentColor) 100% 0/.3em 1.5px,linear-gradient(currentColor,currentColor) 100% 100%/.3em 1.5px,linear-gradient(currentColor,currentColor) 0 0/1.5px 100%,linear-gradient(currentColor,currentColor) 100% 0/1.5px 100%;'
   +'background-repeat:no-repeat}';
  document.head.appendChild(s);}
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const RE=/\[\[([^[\]]+(?:\], \[[^[\]]+)*)\]\]/g,hid=t=>'<span hidden>'+t+'</span>';
 return function(html){return String(html).replace(RE,(all,body)=>{
  const rows=body.split('], [').map(r=>r.split(', ')),n=rows[0].length;
  if(rows.some(r=>r.length!==n))return all;
  /* the hidden separators keep copied and read-aloud text in order: "1, 2; 3, 4" */
  return '<span class="mx" role="img" aria-label="Matrix '+rows.map(r=>r.join(', ')).join('; ').replace(/<[^>]*>/g,'').replace(/"/g,'&quot;')+'" style="grid-template-columns:repeat('+n+',auto)">'
   +rows.map((r,i)=>r.map((c,j)=>'<span>'+c+(j<n-1?hid(', '):i<rows.length-1?hid('; '):'')+'</span>').join('')).join('')+'</span>';});};
});
