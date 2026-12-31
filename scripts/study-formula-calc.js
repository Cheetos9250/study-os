/* Try-it calculator for the Formulas page: turns "ROA = Net Income ÷ Average Total Assets" into labelled inputs.
   No eval: a small parser. Returns null when the line is not a plain arithmetic formula. Reads and writes no data. */
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.StudyFormulaCalc=f();})(this,function(){
'use strict';
var OPS={'+':1,'-':1,'−':1,'–':1,'×':2,'*':2,'x':0,'÷':2,'/':2};
function parse(line){
 var i=String(line||'').indexOf('=');if(i<1)return null;
 var lhs=line.slice(0,i).trim(),rhs=line.slice(i+1).trim();
 if(!lhs||!rhs||/=/.test(rhs)||rhs.length>140)return null;
 var toks=[],buf='',prev='op';
 function flush(){var t=buf.trim();buf='';if(!t)return true;
  if(prev==='val')return false;/* two operands in a row, e.g. "Time (note)" */
  if(/^\d{1,3}(,\d{3})+(\.\d+)?%?$/.test(t))t=t.replace(/,/g,''); /* 1,000 is a thousand */
  toks.push(/^\d+([.,]\d+)?%?$/.test(t)?{n:parseFloat(t.replace(',','.'))/(/%$/.test(t)?100:1)}:{v:t});prev='val';return true;}
 /* a hyphen inside a word ("current-year prices") belongs to the name; a minus has a space beside it */
 for(var k=0;k<rhs.length;k++){var c=rhs[k];
  if(c==='('){if(!flush())return null;if(prev==='val')return null;toks.push('(');prev='op';}
  else if(c===')'){if(!flush())return null;toks.push(')');prev='val';}
  else if(c in OPS&&OPS[c]&&!(c==='-'&&/\S/.test(buf)&&rhs[k+1]!==' '&&rhs[k-1]!==' ')){if(!flush())return null;if(prev==='op'&&c!=='-'&&c!=='−')return null;toks.push(c);prev='op';}
  else buf+=c;}
 if(!flush()||prev==='op')return null;
 var vars=[];toks.forEach(function(t){if(t.v&&vars.indexOf(t.v)<0)vars.push(t.v);});
 if(vars.length<1||vars.length>5||vars.some(function(v){return v.length>50||/[=:;]/.test(v);})||!toks.some(function(t){return OPS[t]}))return null;
 return {label:lhs,vars:vars,toks:toks};
}
function evaluate(p,vals){
 var pos=0,t=p.toks;
 function val(){var x=t[pos++];if(x==='('){var r=expr();if(t[pos++]!==')')return NaN;return r;}
  if(x==='-'||x==='−')return -val();
  if(x&&x.n!==undefined)return x.n;if(x&&x.v)return vals[x.v];return NaN;}
 function term(){var r=val();while(t[pos]==='×'||t[pos]==='*'||t[pos]==='÷'||t[pos]==='/'){var o=t[pos++],b=val();r=(o==='×'||o==='*')?r*b:r/b;}return r;}
 function expr(){var r=term();while(t[pos]==='+'||t[pos]==='-'||t[pos]==='−'||t[pos]==='–'){var o=t[pos++],b=term();r=o==='+'?r+b:r-b;}return r;}
 var r=expr();return pos===t.length&&isFinite(r)?r:NaN;
}
return {parse:parse,evaluate:evaluate};
});
