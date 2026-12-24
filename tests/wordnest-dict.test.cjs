'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {parseEntry}=require('../language-os/wordnest-dict.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');

/* shortened real answer for "revenue" */
const REVENUE=[{word:'revenue',phonetic:'/ˈɹɛvənjuː/',phonetics:[{text:'/ˈɹɛvənjuː/',audio:''},{audio:'https://api.dictionaryapi.dev/media/pronunciations/en/revenue-us.mp3'}],
 meanings:[{partOfSpeech:'noun',definitions:[{definition:'The income returned by an investment.'},{definition:'The total income received from a given source.'},{definition:'The total sales; turnover.',example:'Revenue rose.'}]},
  {partOfSpeech:'verb',definitions:[{definition:'To generate revenue.'}]}]}];

test('dictionary answer: phonetic, first recorded audio, two definitions with examples first',()=>{
 const e=parseEntry(REVENUE);
 assert.equal(e.phonetic,'/ˈɹɛvənjuː/');
 assert.match(e.audio,/revenue-us\.mp3$/);
 assert.deepEqual(e.meanings.map(m=>m.pos),['noun','verb']);
 assert.equal(e.meanings[0].defs.length,2);
 assert.equal(e.meanings[0].defs[0].example,'Revenue rose.');
});

test('dictionary answer: not found or empty gives null, non-https audio is ignored',()=>{
 assert.equal(parseEntry({title:'No Definitions Found'}),null);
 assert.equal(parseEntry([]),null);
 assert.equal(parseEntry([{phonetics:[{audio:'javascript:alert(1)'}],meanings:[{definitions:[{definition:'x'}]}]}]).audio,'');
});

test('Language OS loads the dictionary, makes words tappable and stores nothing',()=>{
 const html=read('language-os/index.html');
 assert.match(html,/<script src="\.\/wordnest-dict\.js\?v=\d+"><\/script>/);
 assert.equal(html.split('${dictName(w)}').length,4);/* the word list, a new word, the words to practise */
 assert.doesNotMatch(read('language-os/wordnest-dict.js'),/localStorage|sessionStorage|indexedDB/);
});
