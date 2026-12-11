'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const {createVoiceBank}=require('./giulia_voice_bank.cjs');
class Audio extends EventTarget{constructor(url){super();this.url=url;this.paused=false;}play(){return Promise.resolve();}pause(){this.paused=true;}}
const entries=[{id:'fr-intro',language:'fr',text:'Bonjour',status:'research',duration_s:2},{id:'it-intro',language:'it',text:'Buongiorno',status:'research',duration_s:2}];
function setup(factory){const audios=[];const bank=createVoiceBank(entries,factory||((url)=>{const a=new Audio(url);audios.push(a);return a;}),'https://example.test/voices/',{experimental:true});return{bank,audios};}
test('research audio rejected by default',()=>assert.throws(()=>createVoiceBank(entries,()=>{},'https://example.test/voices/')));
test('language mismatch and absent clip fail closed',async()=>{const {bank,audios}=setup();assert.equal((await bank.play('fr-intro','it')).status,'unavailable');assert.equal((await bank.play('missing','fr')).status,'unavailable');assert.equal(audios.length,0);});
test('correct language plays exact file and waits for end',async()=>{const {bank,audios}=setup();const p=bank.play('it-intro','it');assert.equal(audios[0].url,'https://example.test/voices/it-intro.wav');assert.ok(bank.playing);audios[0].dispatchEvent(new Event('ended'));assert.equal((await p).status,'ended');assert.equal(bank.playing,false);});
test('cancelled clip cannot advance the replacement',async()=>{const {bank,audios}=setup();const p=bank.play('fr-intro','fr');const q=bank.play('it-intro','it');assert.equal((await p).status,'cancelled');audios[0].dispatchEvent(new Event('ended'));assert.equal(bank.playing,true);audios[1].dispatchEvent(new Event('ended'));assert.equal((await q).status,'ended');});
test('permission / autoplay rejection is not a successful playback',async()=>{const {bank}=setup(url=>{let a=new Audio(url);a.play=()=>Promise.reject(Error('NotAllowedError'));return a;});assert.equal((await bank.play('fr-intro','fr')).status,'blocked');});
test('media error stops without advancement',async()=>{const {bank,audios}=setup();const p=bank.play('it-intro','it');audios[0].dispatchEvent(new Event('error'));assert.equal((await p).status,'failed');assert.ok(audios[0].paused);});
test('explicit stop on network loss or visibility change',async()=>{const {bank,audios}=setup();const p=bank.play('it-intro','it');bank.stop('interrupted');assert.equal((await p).status,'interrupted');assert.ok(audios[0].paused);});
test('invalid IDs, durations, duplicates rejected',()=>{for(const es of [[{...entries[0],id:'../secret'}],[{...entries[0],duration_s:0}],[entries[0],entries[0]]])assert.throws(()=>createVoiceBank(es,()=>{},'https://example.test/voices/',{experimental:true}));});
