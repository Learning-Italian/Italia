'use strict';
const {createLocalProfileScope}=require('../local-profile-core.js');
async function runLocalProfileTests(create){
  const base="italia.progress.v1:/Italia/",pointer=base+":local-profiles-v1";
  const one="00000000-0000-4000-8000-000000000001",two="00000000-0000-4000-8000-000000000002";
  const store=new Map([[base,'{"old":1}'],[base+":pilot23:v1","old-pilot"],[base+":adaptive24:v1","old-adapt"]]);
  let failKey=null;
  const storage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>{if(k===failKey)throw Error("quota");store.set(k,String(v));}};
  const make=(id=one)=>create(storage,base,()=>id,()=>"2026-12-13T00:00:00.000Z");
  const results=[];
  function assert(v,m){if(!v)throw Error(m);}
  function throws(f){let ok=false;try{f();}catch{ok=true;}assert(ok,"expected refusal");}
  function test(name,f){try{f();results.push({name,ok:true});}catch(e){results.push({name,ok:false,error:e.message});}}
  const a=make(), stale=make(two);
  test("Clés historiques inchangées avant redémarrage",()=>assert(a.key===base&&a.active==="legacy","legacy"));
  test("Nouvelle progression sans effacer l'ancienne",()=>{a.create('{"fresh":true}');const b=make(two);assert(b.active===one&&store.get(base)==='{"old":1}'&&store.get(base+":pilot23:v1")==="old-pilot"&&store.get(base+":adaptive24:v1")==="old-adapt","old data lost");assert(store.get(b.key)==='{"fresh":true}'&&!store.has(b.key+":pilot23:v1")&&!store.has(b.key+":adaptive24:v1"),"new namespace");});
  test("Fenêtre obsolète refusée",()=>throws(()=>stale.create('{"fresh":true}')));
  test("Restauration du parcours précédent",()=>{make(two).switchTo("legacy");assert(make(two).key===base,"restore");assert(store.get(base+":profile:"+one)==='{"fresh":true}',"new data lost");});
  test("Échec du quota sur le pointeur : anciennes données conservées",()=>{failKey=pointer;throws(()=>make(two).create('{"fresh":true}'));failKey=null;assert(make(two).key===base&&store.get(base)==='{"old":1}',"data lost");});
  test("Refus d'une identité inconnue",()=>throws(()=>make(two).switchTo("unknown")));
  test("Index corrompu : aucun écrasement",()=>{const old=store.get(pointer);store.set(pointer,"broken");throws(()=>make(two));assert(store.get(base)==='{"old":1}',"data lost");store.set(pointer,old);});
  return results;
}
runLocalProfileTests(createLocalProfileScope).then(rs=>{for(const r of rs)console.log((r.ok?'PASS ':'FAIL ')+r.name+(r.error?' : '+r.error:''));if(rs.some(r=>!r.ok))process.exitCode=1;}).catch(e=>{console.error(e);process.exitCode=1;});
