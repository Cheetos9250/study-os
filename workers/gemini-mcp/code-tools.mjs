// Read-only tools that let Gemini see the whole Study OS system: the repo's code, docs, Workers, CI and data files.
// The files come from code.json, built at deploy by scripts/build-code-bundle.cjs (git-tracked files only, secrets left
// out and redacted). Large files are only listed there and are fetched from raw.githubusercontent.com at the same commit.
// Only paths in the bundle can be read, so nothing outside the public repo is reachable.
export const REPO='Cheetos9250/study-os';
const RO={readOnlyHint:true,openWorldHint:false};
const MAX_CHARS=60000;

export const CODE_TOOLS=[
 {name:'get_system_map',title:'System map',description:'How Study OS is built: front-end pages, shared scripts, data files, the Cloudflare Workers (back end), deploy workflows and where personal data lives. Includes the agents\' handoff guide and every Worker README. Call this before reading code.',
  inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:RO},
 {name:'list_files',title:'List repo files',description:'List files in the Study OS repo (code, docs, Workers, CI, course and question data) with sizes. Filter by folder prefix (e.g. "scripts/", "workers/", "data/acc-questions/") and/or a word in the path.',
  inputSchema:{type:'object',properties:{prefix:{type:'string'},query:{type:'string'},offset:{type:'integer',minimum:0}},additionalProperties:false},annotations:RO},
 {name:'read_file',title:'Read a repo file',description:'Read one file from the Study OS repo with line numbers. Long files come in pages: pass start_line (from the "More" hint) to continue.',
  inputSchema:{type:'object',properties:{path:{type:'string',description:'Path from list_files, e.g. scripts/study-course-engine.js'},start_line:{type:'integer',minimum:1},max_lines:{type:'integer',minimum:1,maximum:2000}},required:['path'],additionalProperties:false},annotations:RO},
 {name:'search_code',title:'Search repo files',description:'Find text in the Study OS repo (case-insensitive). Returns path:line and the matching line. Optional folder prefix. Very large data files are not searched (use read_file on them).',
  inputSchema:{type:'object',properties:{query:{type:'string',minLength:2},prefix:{type:'string'},limit:{type:'integer',minimum:1,maximum:100}},required:['query'],additionalProperties:false},annotations:RO}
];
export const CODE_TOOL_NAMES=CODE_TOOLS.map(t=>t.name);

const kb=n=>n<1024?n+' B':(n/1024).toFixed(n<10240?1:0)+' KB';
const normPath=p=>String(p||'').trim().replace(/^\.?\/+/,'').replace(/^study-os\//,'');

async function fileText(code,f,fetcher){
 if(typeof f.text==='string')return f.text;
 if(!code.sha)throw Error('this large file is not in the bundle and the build has no commit id');
 const url='https://raw.githubusercontent.com/'+REPO+'/'+code.sha+'/'+f.p.split('/').map(encodeURIComponent).join('/');
 const r=await fetcher(url,{cf:{cacheTtl:3600}});
 if(!r.ok)throw Error('GitHub answered HTTP '+r.status+' for '+f.p);
 return r.text();
}

export async function callCodeTool(code,name,args,{fetcher,badArg}){
 const files=(code&&code.files)||[];
 if(name==='get_system_map'){
  const dirs={};for(const f of files){const d=f.p.includes('/')?f.p.split('/')[0]+'/':'(root)';dirs[d]=(dirs[d]||0)+1;}
  return (code.guide||'')+'\n\n## Folders in this copy ('+files.length+' files, commit '+String(code.sha||'?').slice(0,7)+', built '+String(code.built||'').slice(0,10)+')\n\n'
   +Object.keys(dirs).sort().map(d=>'- '+d+' '+dirs[d]+' files').join('\n')+'\n';
 }
 if(name==='list_files'){
  const pre=normPath(args.prefix),q=String(args.query||'').toLowerCase().trim(),off=Math.max(0,Number(args.offset)||0),lim=300;
  const list=files.filter(f=>(!pre||f.p.startsWith(pre))&&(!q||f.p.toLowerCase().includes(q)));
  if(!list.length)return 'No files match'+(pre?' prefix "'+pre+'"':'')+(q?' "'+q+'"':'')+'.';
  const page=list.slice(off,off+lim);
  return '# Files '+(off+1)+'–'+(off+page.length)+' of '+list.length+'\n\n'+page.map(f=>'- '+f.p+' ('+kb(f.size)+')').join('\n')+(off+lim<list.length?'\n\nMore: call again with offset '+(off+lim)+'.':'')+'\n';
 }
 if(name==='read_file'){
  const p=normPath(args.path),f=files.find(x=>x.p===p);
  if(!f){const near=files.filter(x=>x.p.endsWith('/'+p.split('/').pop())||x.p===p.split('/').pop()).slice(0,5).map(x=>x.p);
   throw badArg('No file "'+p+'" in Study OS'+(near.length?'. Did you mean: '+near.join(', '):'. Use list_files.'));}
  const lines=(await fileText(code,f,fetcher)).split('\n');
  const start=Math.max(1,Number(args.start_line)||1),max=Math.max(1,Math.min(2000,Number(args.max_lines)||800));
  const out=[];let used=0,i=start-1;
  for(;i<lines.length&&i<start-1+max;i++){let l=lines[i];if(l.length>4000)l=l.slice(0,4000)+' …[line cut, '+l.length+' chars]';if(used+l.length>MAX_CHARS&&out.length)break;out.push((i+1)+'  '+l);used+=l.length+8;}
  if(!out.length)return f.p+' has '+lines.length+' lines; start_line '+start+' is past the end.';
  return '# '+f.p+' — lines '+start+'–'+i+' of '+lines.length+'\n\n'+out.join('\n')+(i<lines.length?'\n\nMore: call read_file again with start_line '+(i+1)+'.':'')+'\n';
 }
 if(name==='search_code'){
  const q=String(args.query||'').toLowerCase().trim();if(q.length<2)throw badArg('query needs at least 2 characters');
  const pre=normPath(args.prefix),lim=Math.max(1,Math.min(100,Number(args.limit)||40)),hits=[];let total=0;
  for(const f of files){if(pre&&!f.p.startsWith(pre))continue;if(typeof f.text!=='string')continue;
   const t=f.text;if(!t.toLowerCase().includes(q))continue;
   const ls=t.split('\n');for(let i=0;i<ls.length;i++)if(ls[i].toLowerCase().includes(q)){total++;
    if(hits.length<lim){let l=ls[i].trim();const k=l.toLowerCase().indexOf(q);if(l.length>240){const s=Math.max(0,k-100);l=(s?'…':'')+l.slice(s,s+240)+'…';}hits.push(f.p+':'+(i+1)+'  '+l);}}}
  if(!hits.length)return 'No matches for "'+args.query+'"'+(pre?' in '+pre:'')+'.';
  return '# "'+args.query+'": '+hits.length+' of '+total+' matches\n\n'+hits.join('\n')+(total>hits.length?'\n\nNarrow with prefix, or raise limit (max 100).':'')+'\n';
 }
 throw badArg('Unknown tool: '+name);
}
