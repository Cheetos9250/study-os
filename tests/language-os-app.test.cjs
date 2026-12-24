'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'..','language-os'),read=p=>fs.readFileSync(path.join(dir,p));

test('Language OS installs as its own Home Screen app, able to reach sign-in',()=>{
 const html=String(read('index.html'));
 assert.match(html,/<link rel="manifest" href="\.\/manifest\.webmanifest" \/>/);
 assert.match(html,/<meta name="apple-mobile-web-app-title" content="Language OS" \/>/);
 assert.match(html,/<link rel="apple-touch-icon" sizes="180x180" href="\.\/icon-180\.png" \/>/);
 const m=JSON.parse(read('manifest.webmanifest'));
 assert.equal(m.name,'Language OS');assert.equal(m.start_url,'./index.html');assert.equal(m.display,'standalone');
 assert.equal(m.scope,'../'); // pages/signin.html must stay inside the app, or the sign-in lands in Safari's storage
 for(const i of m.icons){const png=read(i.src.split('?')[0]);assert.equal(png.readUInt32BE(16),Number(i.sizes.split('x')[0]),i.src);}
});
