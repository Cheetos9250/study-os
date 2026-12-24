const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
/* installed apps look for a changed manifest: a new picture under the same address leaves the old icon on the phone */
test('app manifests give every icon a version, and the files exist',()=>{
 for(const f of ['manifest.webmanifest','desk.webmanifest','language-os/manifest.webmanifest']){
  const p=path.join(__dirname,'..',f);
  for(const i of JSON.parse(fs.readFileSync(p,'utf8')).icons){assert.match(i.src,/\.png\?v=\d+$/,f);assert.ok(fs.existsSync(path.join(path.dirname(p),i.src.split('?')[0])),i.src);}
 }
});
