const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
test('a wrong picture answer is kept, so the chosen word can be marked red',()=>{
 const src=html.match(/function answerGame\(value\)\{.*\}/)[0],ui={game:{answer:null,mode:'picture',ids:['a'],index:0,score:0,wrong:0,combo:0,missed:[]}};
 const run=new Function('ui','getWord','recordAnswer','render',src+';return answerGame;')(ui,id=>({id,en:id}),()=>{},()=>{});
 run('b');assert.equal(ui.game.answer,'b');assert.equal(ui.game.wrong,1);assert.deepEqual(ui.game.missed,['a']);
 Object.assign(ui.game,{answer:null,mode:'type'});run('zzz');assert.equal(ui.game.answer,'wrong');
 Object.assign(ui.game,{answer:null,mode:'picture'});run('a');assert.equal(ui.game.answer,'a');assert.equal(ui.game.score,1);
});
