#!/usr/bin/env node
/* Code bundle for Gemini: the repo's own files (code, docs, Workers, CI, course and question data), so the read-only
   Gemini MCP Worker can list, read and search the whole system. Built at deploy, never committed.
   - Only files git tracks (`git ls-files`), so nothing local (.dev.vars, .env, keys) can get in.
   - Left out: images/fonts/PDFs, the design-tool folders (.claude/, .impeccable/), changelog fragments,
     and any name that looks like a secret file. Token-shaped text is replaced by [redacted] as a second guard.
   - Files over MAX_INLINE bytes are only listed; the Worker fetches them from raw.githubusercontent.com at the
     same commit when Gemini reads them (the repo is public).
   Usage: node scripts/build-code-bundle.cjs <out.json>   (the Gemini Worker deploy writes workers/gemini-mcp/code.json) */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ROOT=path.join(__dirname,'..');
const MAX_INLINE=120000;
const SKIP_DIR=/^(\.claude|\.impeccable|changelog\.d|node_modules)\//;
const BINARY=/\.(png|jpe?g|gif|webp|ico|svgz|pdf|woff2?|ttf|otf|eot|mp3|mp4|wav|zip|gz|bin|wasm)$/i;
const SECRET_NAME=/(^|\/)(\.dev\.vars|\.env)(\.|$)|\.(pem|key|p12|pfx|keystore)$|(^|\/)(credentials|secrets?)\.(json|ya?ml|txt)$/i;
const SECRET_TEXT=[
 /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
 /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g,
 /\bgithub_pat_[A-Za-z0-9_]{30,}\b/g,
 /\bsk-(?:ant-)?[A-Za-z0-9_-]{24,}\b/g,
 /\bAIza[0-9A-Za-z_-]{35}\b/g,
 /\bAKIA[0-9A-Z]{16}\b/g,
 /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g,
 /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/g
];
function redact(text){let n=0;for(const re of SECRET_TEXT)text=text.replace(re,()=>{n++;return '[redacted]';});return {text,n};}
const included=p=>!SKIP_DIR.test(p)&&!BINARY.test(p)&&!SECRET_NAME.test(p);

/* The system map Gemini reads first: the agents' handoff guide plus every Worker's README. */
function guide(files){
 const text=p=>{const f=files.find(x=>x.p===p);return f&&f.text?f.text:'';};
 const parts=['# Study OS — system map for Gemini','',
  'Read-only copy of the public repo Cheetos9250/study-os. Use list_files / read_file / search_code for any file.',
  'Front end: static pages on GitHub Pages (index.html, pages/, study/, subjects/), shared scripts in scripts/, styles in assets/, data in data/.',
  'Back end: Cloudflare Workers in workers/ and experiments/prod-progress-cas/ (progress sync), deployed only by manual GitHub Actions in .github/workflows/.',
  'Personal data (timetable, grades, progress) is NOT in the repo; it lives in the browser and the progress Worker. Read it with get_overview, get_questions, get_schedule.',
  'Secrets are never in the repo; workflows only name them (e.g. GEMINI_MCP_TOKEN).','',
  '## Handoff guide (AGENTS.md)','',text('AGENTS.md')];
 for(const p of files.map(f=>f.p).filter(p=>/^(workers\/[^/]+|experiments\/prod-progress-cas|data)\/README\.md$/.test(p)))parts.push('','## '+p,'',text(p));
 return parts.join('\n').slice(0,60000);
}
function build(root=ROOT){
 const list=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8',maxBuffer:64<<20}).split('\0').filter(Boolean).filter(included).sort();
 let sha='';try{sha=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();}catch{}
 sha=process.env.GITHUB_SHA||sha;
 let redacted=0;const files=[];
 for(const p of list){
  const abs=path.join(root,p);let st;try{st=fs.statSync(abs);}catch{continue;}
  if(!st.isFile())continue;
  if(st.size>MAX_INLINE){files.push({p,size:st.size});continue;}
  const raw=fs.readFileSync(abs,'utf8');
  if(raw.includes('\u0000'))continue;
  const r=redact(raw);redacted+=r.n;files.push({p,size:st.size,text:r.text});
 }
 return {built:new Date().toISOString(),sha,redacted,files,guide:guide(files)};
}
module.exports={build,redact,included,MAX_INLINE};
if(require.main===module){const dest=process.argv[2];if(!dest){console.error('usage: build-code-bundle.cjs <out.json>');process.exit(2);}
 const b=build();fs.writeFileSync(dest,JSON.stringify(b));
 console.log(b.files.length+' files ('+b.files.filter(f=>!f.text).length+' large, read from GitHub), '+b.redacted+' redacted, '+(fs.statSync(dest).size/1e6).toFixed(1)+' MB');}
