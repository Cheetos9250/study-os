/* Test helper: course pages (subjects/acc|eco|math|iacc|bmath|eng|zh.html) load their data and the shared engine as separate files
   since 18 Nov 2026. readSource() returns a course page with those <script src> tags replaced by one inline
   <script> holding the same code, in load order, so source checks see what the browser runs. Other files are
   returned unchanged. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..');
const COURSE=/^(acc|eco|math|iacc|bmath|eng|zh)\.html$/;
const TAGS=/((?:<script src="data\/courses\/[^"]+"><\/script>\n)+)<script>(window\.StudyCourseOpts=[^\n]*)<\/script>\n((?:<script src="scripts\/(?:study-qsets|study-inbox|acc-topics)\.js[^"]*"><\/script>\n)*)<script src="scripts\/study-course-engine\.js[^"]*"><\/script>/;
const GATED=/<script>if\(window\.StudyCourseTab==='(?:sum|prac)'\)document\.write\('<script src="([^"]+)"><\\\/script>'\);<\/script>/g;
function file(rel){return fs.readFileSync(path.join(ROOT,rel),'utf8');}
function inline(html){
 return html.replace(GATED,(_,src)=>'<script src="'+src+'"></script>').replace(TAGS,(m,data,opts,extra)=>{
  const parts=[...data.matchAll(/src="([^"?]+)/g)].map(x=>file(x[1]));
  return (extra||'')+'<script>\nwindow.StudyCourseTab="prac";\n'+parts.join('\n')+opts+'\n'+file('scripts/study-course-engine.js')+'</script>';
 });
}
/* course pages live in subjects/ since 1 Dec 2026; an old root path still finds them */
function course(abs){
 const d=path.dirname(abs);
 return COURSE.test(path.basename(abs))&&(d===ROOT||d===path.join(ROOT,'subjects'))?path.join(ROOT,'subjects',path.basename(abs)):null;
}
function readSource(rel){
 const abs=path.isAbsolute(rel)?rel:path.join(ROOT,rel),c=course(abs);
 return c?inline(fs.readFileSync(c,'utf8')):fs.readFileSync(abs,'utf8');
}
module.exports={readSource,inline,ROOT};
/* drop-in for fs.readFileSync in source tests: course pages come back inlined, everything else is read as usual */
module.exports.read=function(p,enc){
 const c=course(path.resolve(String(p)));
 if(c)return inline(fs.readFileSync(c,'utf8'));
 return fs.readFileSync(p,enc);
};
/* data/courses/acc-extra.js: the extra accounting practice sets and the hidden near-duplicates */
module.exports.accExtra=function(){
 const vm=require('node:vm'),ctx={window:{}};
 vm.runInNewContext(file('data/courses/acc-extra.js'),ctx);
 const X=ctx.window.StudyCourseExtra,set=(pre,from)=>X.sets.find(s=>s.pre===pre&&s.from===from);
 return {X,set,ERR:set('err-',1),CH8:set('c8x-',1),BANKERR:set('err-b',1),BANKERR2:set('err-b',21),BRC:set('brc-',1)};
};
