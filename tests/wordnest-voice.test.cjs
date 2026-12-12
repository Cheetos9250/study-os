/* the app picks the most human voice each device offers */
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('language-os/index.html','utf8').match(/\/\* voice:[\s\S]*?\/\* \/voice \*\//)[0];
function load(list,online=true){const spoken=[];const ctx={navigator:{onLine:online},speechSynthesis:{getVoices:()=>list,speak:u=>spoken.push(u)},SpeechSynthesisUtterance:function(t){this.text=t;}};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);return {ctx,spoken};}
const v=(name,lang,localService=true,voiceURI=name)=>({name,lang,localService,voiceURI});
const chrome=[v('Microsoft David - English (United States)','en-US'),v('Microsoft Huihui - Chinese (Simplified, PRC)','zh-CN'),v('Google US English','en-US',false),v('Google 粤語（香港）','zh-HK',false),v('Google 普通话（中国大陆）','zh-CN',false)];
const edge=[v('Microsoft Huihui','zh-CN'),v('Microsoft Xiaobei Online (Natural)','zh-CN-liaoning',false),v('Microsoft Xiaoxiao Online (Natural)','zh-CN',false),v('Microsoft Aria Online (Natural)','en-US',false)];
const ios=[v('Albert','en-US',true,'com.apple.speech.synthesis.voice.Albert'),v('Samantha','en-US'),v('Sinji','zh-HK'),v('Eddy','zh-CN',true,'com.apple.eloquence.zh-CN.Eddy'),v('Tingting','zh-CN')];
const name=(list,lang,online)=>load(list,online).ctx.bestVoice(lang,online===false)?.name;

test('Windows Chrome uses the Google voices online and the device voice offline',()=>{
 assert.match(name(chrome,'zh-CN'),/^Google 普通话/);assert.equal(name(chrome,'en-US'),'Google US English');
 assert.match(name(chrome,'zh-CN',false),/Huihui/);assert.equal(name(chrome,'en-US',false),undefined);});
test('Edge uses the Natural voices, never the dialect one',()=>{
 assert.match(name(edge,'zh-CN'),/Xiaoxiao/);assert.match(name(edge,'en-US'),/Aria/);});
test('iPad skips the joke voices and Cantonese; a downloaded voice wins',()=>{
 assert.equal(name(ios,'zh-CN'),'Tingting');assert.equal(name(ios,'en-US'),undefined);
 assert.equal(name([...ios,v('Lili','zh-CN',true,'com.apple.voice.premium.zh-CN.Lili')],'zh-CN'),'Lili');});
test('a failing network voice is retried once on the device, but not when we cancelled it',()=>{
 const {ctx,spoken}=load(chrome);const u=ctx.useVoice({lang:'zh-CN',text:'你好',rate:.8});
 u.onerror({error:'interrupted'});assert.equal(spoken.length,0);
 u.onerror({error:'network'});assert.equal(spoken.length,1);assert.match(spoken[0].voice.name,/Huihui/);assert.equal(spoken[0].onerror,undefined);});
