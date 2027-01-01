'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),out={};
for(const key of ['acc','eco','math','iacc','bmath','eng','zh']){
 const source=fs.readFileSync(path.join(root,'data/courses',key+'.js'),'utf8');
 const match=/^const D = (\{.*\});\s*$/m.exec(source);
 if(!match)throw Error('Course data not found: '+key);
 const D=JSON.parse(match[1]);
 if(!Array.isArray(D.cats)||!Array.isArray(D.cards)||!Array.isArray(D.quiz))throw Error('Course data incomplete: '+key);
 out[key]={cats:D.cats,cards:D.cards.map(c=>[c[0],null,null,null,c[4]]),quiz:D.quiz.map(q=>[q[0],null,null,q[3]])};
}
const file=path.join(root,'data/course-summaries.json'),contents=JSON.stringify(out)+'\n';
if(process.argv.includes('--check')){
 if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==contents){console.error('Course summaries are stale; run node scripts/build-study-course-summaries.cjs');process.exitCode=1;}
}else fs.writeFileSync(file,contents);
