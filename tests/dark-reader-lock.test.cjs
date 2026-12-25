'use strict';
/* Dark Reader (browser extension) must not repaint the site: every page with the shared theme script tells it to stay off */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('the shared theme script adds the Dark Reader lock before the first paint',()=>{
 const js=read('scripts/study-theme.js');
 assert.match(js,/lock\.name='darkreader-lock';document\.head\.appendChild\(lock\)/);
 assert.ok(js.indexOf('darkreader-lock')<js.indexOf('studySplash'),'before the loading screen');
});
test('every app, study and subject page loads the theme script',()=>{
 for(const dir of ['.','pages','study','subjects','language-os'])for(const f of fs.readdirSync(path.join(root,dir)).filter(f=>f.endsWith('.html'))){
  const p=(dir==='.'?'':dir+'/')+f,s=read(p);if(['404.html','today.html','subjects/accounting-textbook.html'].includes(p))continue;          // old addresses: they only send you on
  assert.match(s,/<script src="(\.\.\/)?scripts\/study-theme\.js\?v=\d+"><\/script>/,p);
 }
});
