"use strict";
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),http=require('node:http'),path=require('node:path');
(async()=>{
  const root=process.cwd(),output=process.env.QA_OUTPUT;
  await fs.mkdir(output,{recursive:true});
  const server=http.createServer(async(req,res)=>{
    try{
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      const file=path.resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
      if(!file.startsWith(root+path.sep)||req.method!=='GET'){res.writeHead(403).end();return;}
      const body=await fs.readFile(file),ext=path.extname(file);
      res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json'})[ext]||'text/plain'}).end(body);
    }catch{res.writeHead(404).end();}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port,evidence=[];
  try{
    for(const [engine,type] of Object.entries({chromium,webkit})){
      const browser=await type.launch();
      try{
        for(const width of [390,820,1280]){
          const context=await browser.newContext({viewport:{width,height:1000},acceptDownloads:true});
          const writeAttempts=[];
          await context.route('**/*',route=>{
            const request=route.request(),url=new URL(request.url());
            if(request.method()!=='GET')writeAttempts.push(request.method()+' '+url.pathname);
            return request.method()==='GET'&&url.origin===base?route.continue():route.abort();
          });
          const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
          await page.goto(base+'/');
          for(const course of ['acc','eco','math','eng','zh']){
            const link=page.locator(`a[href="subjects/${course}.html"], a[href^="subjects/${course}.html?tab=cards"]`).first();
            console.log('Course journey:',engine,width,course);
            // English/Chinese are reached through WordNest now, so open those course pages directly.
            if(await link.count())await Promise.all([page.waitForURL(u=>u.pathname.endsWith("/"+course+".html"),{waitUntil:'domcontentloaded'}),link.click()]);
            else await page.goto(base+'/subjects/'+course+'.html?tab=cards',{waitUntil:'domcontentloaded'});
            await page.waitForLoadState('domcontentloaded');
            try{await page.locator('.front-t').waitFor();}catch(error){console.error({engine,width,course,url:page.url(),errors,body:await page.locator('body').innerText()});await page.screenshot({path:path.join(output,'failure-'+engine+'-'+width+'-'+course+'.png'),fullPage:true});throw error;}
            await page.locator('.card').click();
            await page.locator('.rate4 .r3').click();
            const stored=await page.evaluate(()=>localStorage.getItem(D.markKey+'-srs'));
            assert.ok(Object.keys(JSON.parse(stored).s).length>0);
            await page.reload();await page.locator('.front-t').waitFor();
            assert.equal(await page.evaluate(()=>localStorage.getItem(D.markKey+'-srs')),stored,'rating did not survive reload');
            assert.equal(await page.locator('#studyNav a[href="pages/progress-backup.html"]').count(),0,'Back up left the menu (owner, 1 Dec 2026)');
            // Math has no stored practice questions (owner, 30 Nov 2026); they only arrive from the Drive inbox.
            if(course!=='math'&&await page.locator('[data-tab="prac"]').count()&&!(await page.locator('[data-tab="prac"]').evaluate(b=>b.hidden))){
              // Modes are separate pages now: open the Practice mode by URL; Flashcards shows the tabs (owner, 18 Dec 2026).
              assert.equal(await page.locator('.tabs').isVisible(),true,'Flashcards shows the mode tabs');
              await page.goto(base+'/subjects/'+course+'.html?tab=prac');await page.locator('#qBody .opt').first().waitFor();
              const option=page.locator('#qBody .opt').first(),choice=Number(await option.getAttribute('data-oi'));
              await option.click();await page.locator('.explain').waitFor();
              const quiz=await page.evaluate(()=>localStorage.getItem('study-'+D.key));
              assert.equal(Object.values(JSON.parse(quiz).ans)[0],choice);
              page.once('dialog',dialog=>dialog.dismiss());await page.evaluate(()=>{const d=document.querySelector('details.qmore');if(d)d.open=true;const f=document.querySelector('.qf-btn');if(f)f.click();});await page.locator('#resetBtn').click();
              assert.equal(await page.evaluate(()=>localStorage.getItem('study-'+D.key)),quiz,'cancel reset changed quiz history');
              page.once('dialog',dialog=>dialog.accept());await page.evaluate(()=>{const d=document.querySelector('details.qmore');if(d)d.open=true;const f=document.querySelector('.qf-btn');if(f)f.click();});await page.locator('#resetBtn').click();
              assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem('study-'+D.key))).ans,{});
              assert.equal(await page.evaluate(()=>localStorage.getItem(D.markKey+'-srs')),stored,'quiz reset changed flashcard progress');
              await page.locator('#qBody .opt').first().click();await page.locator('.explain').waitFor();const kept=await page.evaluate(()=>localStorage.getItem('study-'+D.key));
              await page.reload();await page.locator('#qBody').waitFor();
              assert.equal(await page.evaluate(()=>localStorage.getItem('study-'+D.key)),kept,'quiz answer did not survive reload');
            }
            await page.locator('#studyNav .sn-tab[data-sn="today"]').click();
            await page.locator('#welcome-title').waitFor();
            evidence.push({engine,width,course,navigateRateReloadReturn:'passed'});
          }
          const textbookKey='studyos.accounting.textbook.progress.v1';
          const notes='SYNTHETIC-TEXTBOOK-ANSWER\nDr Cash / Cr Capital · คำตอบทดสอบ';
          // Textbook Exercises was merged into My PDF sets (17 Nov 2026); its answers keep the same key. Save one the way the
          // My PDF sets panel does, check it survives a reload, then the backup/restore below must carry it.
          const textbookId='QS-1-1';
          await page.evaluate(({key,id,notes})=>{const all=JSON.parse(localStorage.getItem(key)||'{}');all[id]={...(all[id]||{}),notes,status:'doing',updated:new Date().toISOString()};localStorage.setItem(key,JSON.stringify(all));},{key:textbookKey,id:textbookId,notes});
          const textbookSaved=await page.evaluate(key=>localStorage.getItem(key),textbookKey);
          await page.goto(base+'/subjects/accounting-textbook.html');await page.waitForURL(/pdf-sets\.html\?book=1/);
          assert.equal(await page.evaluate(key=>localStorage.getItem(key),textbookKey),textbookSaved,'the old address redirects without touching answers');
          await page.goto(base+'/index.html');await page.locator('#welcome-title').waitFor();
          evidence.push({engine,width,textbookAnswerPersistence:'passed',pdfSelected:false});
          await page.evaluate(()=>{localStorage.setItem('study-sync-key','SYNTHETIC-SECRET');localStorage.setItem('study-sync-progress-key-v1','SYNTHETIC-SECRET');});
          await page.goto(new URL('pages/progress-backup.html',page.url()).href);
          const before=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
          const downloadPromise=page.waitForEvent('download');
          await page.locator('#download').click();const download=await downloadPromise;
          const file=await download.path();const payload=JSON.parse(await fs.readFile(file,'utf8'));
          assert.equal(payload.format,'study-os-progress-local-backup');
          assert.equal(payload.entries[textbookKey],textbookSaved);
          assert.ok(Object.keys(payload.entries).length>=5);assert.ok(!JSON.stringify(payload).includes('SYNTHETIC-SECRET'));
          await page.locator('#backupFile').setInputFiles(file);
          await page.getByText('File structure is valid:',{exact:false}).waitFor();
          await page.locator('#comparison').getByText(/Matches this browser now/).waitFor();
          assert.match(await page.locator('#comparison').innerText(),/Accounting textbook answers/);
          await page.locator('#backupFile').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{')});
          await page.locator('#checkStatus').getByText(/File check failed/).waitFor();
          assert.equal(await page.locator('#comparison').isHidden(),true);assert.equal(await page.locator('#compareAgain').isDisabled(),true);
          await page.evaluate(async json=>{
            const input=document.getElementById('backupFile');let finish;
            const older=new Promise(resolve=>{finish=resolve;});
            Object.defineProperty(input,'files',{configurable:true,value:[{size:json.length,text:()=>older}]});input.dispatchEvent(new Event('change'));
            Object.defineProperty(input,'files',{configurable:true,value:[{size:1,text:async()=>'{'}]});input.dispatchEvent(new Event('change'));
            await new Promise(resolve=>setTimeout(resolve,0));finish(json);await new Promise(resolve=>setTimeout(resolve,0));delete input.files;
          },JSON.stringify(payload));
          assert.match(await page.locator('#checkStatus').innerText(),/File check failed/);
          assert.equal(await page.locator('#comparison').isHidden(),true);assert.equal(await page.locator('#compareAgain').isDisabled(),true,'older file must not re-enable compare');
          await page.locator('#backupFile').setInputFiles(file);await page.locator('#comparison').getByText(/Matches this browser now/).waitFor();
          const other=await context.newPage();await other.goto(base+'/pages/progress-backup.html');
          await other.evaluate(key=>localStorage.setItem(key,JSON.stringify({'QS-1-1':{notes:'DIFFERENT-SYNTHETIC-ANSWER',status:'doing'}})),textbookKey);
          await page.locator('#checkStatus').getByText(/Browser progress changed/).waitFor();assert.equal(await page.locator('#comparison').isHidden(),true);
          const changed=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
          await page.locator('#compareAgain').click();await page.locator('#comparison').getByText(/This file and this browser differ/).waitFor();
          assert.match(await page.locator('#comparison').innerText(),/Different saved data \(1\): Accounting textbook answers/);
          assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),changed,'comparison changed the differing answers');
          await other.evaluate(({key,value})=>localStorage.setItem(key,value),{key:textbookKey,value:before[textbookKey]});
          await page.locator('#checkStatus').getByText(/Browser progress changed/).waitFor();await page.locator('#compareAgain').click();await page.locator('#comparison').getByText(/Matches this browser now/).waitFor();await other.close();
          assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),before,'backup or file check mutated storage');
          assert.deepEqual(writeAttempts,[],'unexpected network write');assert.deepEqual(errors,[]);
          for(const colorScheme of ['light','dark']){
            await page.emulateMedia({colorScheme});await page.evaluate(()=>document.fonts.ready);
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
            await page.screenshot({path:path.join(output,`${engine}-${width}-${colorScheme}-backup.png`),fullPage:true});
          }
          await page.locator('a[href="./"]').click();await page.locator('#welcome-title').waitFor();
          evidence.push({engine,width,backupDownloadCheck:'passed',comparisonAndFileRace:'passed',crossTabInvalidation:'passed',credentialsExcluded:true,storageUnchanged:true,networkWrites:0});
          const recovered=await browser.newContext({viewport:{width,height:1000}});
          await recovered.route('**/*',route=>{const u=new URL(route.request().url());return route.request().method()==='GET'&&u.origin===base?route.continue():route.abort();});
          const restored=await recovered.newPage();await restored.goto(base+'/pages/progress-backup.html');
          await restored.locator('#backupFile').setInputFiles(file);await restored.locator('#comparison').getByText(/In file, missing from this browser/).waitFor();
          assert.doesNotMatch(await restored.locator('#comparison').innerText(),/Matches this browser now/);assert.equal(await restored.evaluate(()=>localStorage.length),0,'file comparison restored progress without consent');
          await restored.goto(base+'/pages/progress-restore.html');
          await restored.locator('#file').setInputFiles(file);
          await restored.locator('#status').getByText(/missing data sets can be restored/).waitFor();
          await restored.locator('#preview').getByText('Missing: Accounting textbook answers',{exact:true}).waitFor();
          restored.once('dialog',dialog=>dialog.accept());await restored.locator('#restore').click();
          await restored.locator('#status').getByText(/Restored/).waitFor();
          for(const [key,value] of Object.entries(payload.entries))assert.equal(await restored.evaluate(k=>localStorage.getItem(k),key),value);
          await restored.reload();assert.equal(await restored.evaluate(()=>localStorage.getItem('study-sync-key')),null);
          const back=JSON.parse(await restored.evaluate(k=>localStorage.getItem(k),textbookKey)||'{}');
          assert.equal(back[textbookId]?.notes,notes);assert.equal(back[textbookId]?.status,'doing');
          evidence.push({engine,width,nativeCourseBackupRestore:'passed',textbookAnswersRestored:true,pdfIncluded:false});await recovered.close();
          await context.close();
        }
      }finally{await browser.close();}
    }
    await fs.writeFile(path.join(output,'results.json'),JSON.stringify({scope:'functional synthetic localhost only; external fonts, PDF engine and APIs blocked; no real user storage; WebKit is not physical iPad Safari',evidence},null,2));
    console.log('PASS: Chromium/WebKit navigation, rating persistence, local backup download and file validation');
  }finally{await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
