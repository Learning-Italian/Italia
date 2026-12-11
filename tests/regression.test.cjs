'use strict';
// Sans dépendance externe. Exécuter : node --test tests/*.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const json=p=>JSON.parse(read(p));
const run=(ctx,p)=>vm.runInContext(read(p),ctx,{filename:p});
function context(extra={}){return vm.createContext({console,URL,setTimeout,clearTimeout,...extra});}
const plain=x=>JSON.parse(JSON.stringify(x));

test('Syntaxe de tous les scripts et validité des JSON',()=>{
 for(const p of fs.readdirSync(root).filter(p=>p.endsWith('.js')))new vm.Script(read(p),{filename:p});
 for(const p of fs.readdirSync(path.join(root,'data')).filter(p=>p.endsWith('.json')))json('data/'+p);
 json('manifest.json');
});
test('Version et ressources PWA cohérentes',()=>{
 const html=read('index.html'),sw=read('service-worker.js'),app=read('app.js');
 const version=sw.match(/const VERSION='v([^']+)'/)[1];
 assert.ok(html.includes('V'+version));assert.ok(app.includes('ITALIA V'+version+' ·'));
 const core=[...sw.match(/const CORE=\[(.*?)\]\.map/s)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
 for(const m of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)){assert.ok(core.includes(m[1]),m[1]);assert.ok(fs.existsSync(path.join(root,m[1])),m[1]);}
 for(const p of core)assert.ok(fs.existsSync(path.join(root,p)),p);
 for(const i of json('manifest.json').icons)assert.ok(fs.existsSync(path.join(root,i.src)),i.src);
 assert.match(html,/script-src 'self';/);
});
test('Catalogue et bibliothèque validés par les moteurs',()=>{
 const ctx=context();for(const p of ['study-core.js','solidity-core.js','library-core.js'])run(ctx,p);
 const c=ctx.ItaliaStudy.prepareCatalogue(ctx.ItaliaSolid.validateCourses(json('data/courses.json')));
 const cat=ctx.ItaliaStudy.catalogue(c);assert.ok(c.length>=318);assert.ok(Object.keys(cat).length>=2252);
 const l=ctx.ItaliaLibraryCore.validateData(json('data/library.json'),cat);
 assert.ok(l.entries.length>=2603);assert.ok(l.verbs.length>=213);
 assert.throws(()=>ctx.ItaliaSolid.validateCourses([]));
});
test('Validation des huit catalogues complémentaires',()=>{
 const ctx=context();for(const p of ['voice-core.js','activities-core.js','listening-core.js','shadowing-core.js','practice-core.js','written-core.js'])run(ctx,p);
 for(const type of ctx.ItaliaActivities.types){const n=type.kind;const list=ctx.ItaliaActivities.validate(json('data/'+n+'.json'),type);assert.ok(list.length>0,n);
 const engine=['ecoute-active','culture'].includes(n)?ctx.ItaliaListening:n==='shadowing'?ctx.ItaliaShadowing:['dialogues-complementaires','consolidation'].includes(n)?ctx.ItaliaPractice:ctx.ItaliaWritten;
 for(const a of list)engine.normalize(a.payload,n);}
});
test('Récupération : une copie corrompue ne bloque pas la précédente',()=>{
 const ctx=context();run(ctx,'autonomy.js');const A=ctx.ItaliaAutonomy;
 const valid={at:10,export:'{"ok":true}'},bad={at:20,export:'{invalide'};
 const x=A.select([valid,bad,null,{at:-1,export:'x'}],JSON.parse);
 assert.equal(x.record.at,10);assert.equal(x.progress.ok,true);
 assert.equal(A.select([bad],JSON.parse),null);
 assert.equal(A.ordered([valid,valid,{at:10,export:'{"other":true}'}]).length,2);
 assert.equal(new Set(Array.from({length:7},(_,i)=>A.daySlot(i*86400000))).size,7);
 assert.equal(A.daySlot(0),A.daySlot(7*86400000));
});
test('Notation et sélection de la voix',()=>{
 const ctx=context();run(ctx,'voice-core.js');const V=ctx.ItaliaVoiceCore;
 assert.equal(V.score('io sono','io sono').score,100);assert.ok(V.score('io sono','buongiorno').score<90);
 const voices=[{lang:'fr-FR',name:'FR',localService:true},{lang:'it-IT',name:'IT',localService:false}];
 assert.equal(V.preferredVoice(voices,'it-IT','').lang,'it-IT');assert.equal(V.preferredVoice(voices,'it-IT','',true),undefined);
});
function voiceContext(){
 let last;class Recognition{constructor(){last=this;}start(){this.onstart?.();}abort(){this.onerror?.({error:'aborted'});this.onend?.();}}
 const ctx=context({navigator:{onLine:true},SpeechRecognition:Recognition,speechSynthesis:{getVoices:()=>[{lang:'fr-FR',name:'FR',localService:true}],cancel(){}},SpeechSynthesisUtterance:function(){}});
 run(ctx,'voice-core.js');run(ctx,'voice.js');const engine=new ctx.ItaliaVoice.Engine({tests:[],get:()=>ctx.ItaliaVoice.fresh(),save(){},update(){}});engine.running=true;
 return {engine,last:()=>last,ctx};
}
test('Voix italienne absente : pas de repli français',async()=>{
 const {engine}=voiceContext();await assert.rejects(engine.sayOne('ciao','it-IT',1,0),/language-voice/);
});
test('Erreur micro : arrêt immédiat et suppression des callbacks',async()=>{
 const {engine,last}=voiceContext();const result=engine.listen('it-IT',10000,0);
 const r=last();r.onerror({error:'not-allowed'});
 await assert.rejects(result,/not-allowed/);assert.equal(r.onresult,null);assert.equal(r.onend,null);assert.equal(engine.cancelJob,null);
});
test('Annulation micro : aucune réponse tardive traitée',async()=>{
 const {engine,last}=voiceContext();const result=engine.listen('it-IT',10000,0);const r=last();
 engine.stop();await assert.rejects(result,/cancelled/);assert.equal(r.onresult,null);assert.equal(r.onerror,null);
});
test('Le service worker ignore les requêtes hors périmètre',()=>{
 const handlers={};const base='https://example.test/Italia/';
 const ctx=context({self:{registration:{scope:base},addEventListener:(k,fn)=>handlers[k]=fn},importScripts(){}});
 run(ctx,'service-worker.js');
 for(const [url,mode,method] of [[base+'inconnu.js','cors','GET'],[base+'inconnu','navigate','GET'],[base+'index.html','cors','POST'],['https://example.test/autre/index.html','navigate','GET']]){
 let called=false;handlers.fetch({request:{url,mode,method},respondWith(){called=true;}});assert.equal(called,false,url);}
});
