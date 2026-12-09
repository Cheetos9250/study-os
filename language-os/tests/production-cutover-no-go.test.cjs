'use strict';
const __cs=require('../../tests/course-source.cjs');
/**
 * Phase 6 NO-GO guardrail. A deliberate Production cutover must explicitly
 * change this test and its reviewed policy. Never silently point the study
 * site to Staging or repurpose the original Notion Worker.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const ROOT=join(__dirname,'../..');
const read=path=>__cs.read(join(ROOT,path),'utf8');
const ORIGINAL='https://study-api.kasidit09022550.workers.dev';
const STAGING='https://study-api-cas-staging-only.kasidit09022550.workers.dev';
const SUBJECTS=['acc','eco','math','eng','zh'];
/* Owner-approved Production cutover (16 Nov 2026): the owner deployed vocabloom-progress-cas-prod with the manual
   workflow (smoke test passed). progress_api must be exactly that Worker; api stays the original; never Staging. */
const PROD_PROGRESS='https://vocabloom-progress-cas-prod.kasidit09022550.workers.dev';
test('Production config is exactly the approved cutover: original api + separate CAS progress Worker',()=>{
 const config=JSON.parse(read('data/config.json'));
 assert.deepEqual(config,{api:ORIGINAL,progress_api:PROD_PROGRESS});
 assert.equal(read('data/config.json'),JSON.stringify(config)+'\n');
 assert.notEqual(config.progress_api,ORIGINAL);
 assert.ok(!Object.values(config).includes(STAGING));
});
test('Quiz/cards load from the saved snapshot only (Notion retired), separate from optional progress routing',()=>{
 for(const subject of SUBJECTS){
  const src=read(subject+'.html'),before=src.slice(0,src.indexOf('async function cfg(){'));
  assert.match(before,/fetch\('data\/'\+name\+'\.json'/);assert.doesNotMatch(before,/fetch\(api\+'\/'\+name\)/);
  assert.doesNotMatch(before,/progress_api/);
  const block=src.slice(src.indexOf('async function cfg(){'),src.indexOf('  const say=',src.indexOf('async function cfg(){')));
  assert.match(block,/j\.progress_api\|\|original/);
 }
 const unified=read('language-os/unified-progress.js');
 assert.match(unified,/j\.progress_api\|\|original/);
});
test('Public config may not contain a real user token',()=>{
 for(const path of ['data/config.json']){
  const source=read(path);
  assert.doesNotMatch(source,/Bearer\s+[a-z0-9._-]{16,}/i);
  assert.doesNotMatch(source,/"(?:NOTION_TOKEN|SYNC_KEY|API_TOKEN)"\s*:/);
 }
});
