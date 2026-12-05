// Writes workers/gemini-mcp/bank.json (and code.json, the repo bundle) atomically (tmp file + rename). node --test runs
// test files in parallel processes, and a plain writeFileSync let one file import a half-written bank.json
// ("Unexpected end of JSON input", which failed the Gemini MCP deploy on 27 Nov 2026).
const fs=require('fs'),path=require('path');
const dest=path.join(__dirname,'..','workers/gemini-mcp/bank.json');
const codeDest=path.join(__dirname,'..','workers/gemini-mcp/code.json');
function atomic(file,data){const tmp=file+'.'+process.pid+'.tmp';fs.writeFileSync(tmp,data);fs.renameSync(tmp,file);}
function writeCode(){atomic(codeDest,JSON.stringify(require('../scripts/build-code-bundle.cjs').build()));return codeDest;}
function writeBank(){
 atomic(dest,JSON.stringify(require('../scripts/build-question-bank.cjs').build()));
 if(!fs.existsSync(codeDest))writeCode();
 return dest;}
module.exports={writeBank,writeCode,dest,codeDest};
