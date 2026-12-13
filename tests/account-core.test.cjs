'use strict';
const {createItaliaAccountClient}=require('../account/account-core.js');
async function runAccountTests(create,platform) {
  const A="00000000-0000-4000-8000-000000000001",B="00000000-0000-4000-8000-000000000002";
  const config={url:"https://test.supabase.co",publishableKey:"sb_publishable_test"};
  const response=(data,status=200)=>({ok:status>=200&&status<300,status,json:async()=>data});
  const env={app:"ITALIA-MU",version:1,progress:{test:1}};
  let calls=[],member="active",other=false,revision=1,hold=null;
  const mock=async(url,o)=>{
    calls.push({url,method:o.method,auth:o.headers.Authorization,body:o.body});
    if(url.includes("/auth/v1/token"))return response({access_token:"token-a",user:{id:A,email_confirmed_at:"2026-01-01",is_anonymous:false}});
    if(url.includes("/italia_memberships"))return response([{user_id:A,status:member,role:"learner"}]);
    if(url.includes("/italia_progress?")){if(hold)await hold;return response([{user_id:other?B:A,revision,envelope:env}]);}
    if(url.includes("/rpc/")){const p=JSON.parse(o.body);if(p.expected_revision!==revision)return response({status:"conflict",revision});return response({status:"ok",revision:++revision});}
    if(url.includes("/logout"))return response(null,204);
    throw Error("Unexpected request");
  };
  const results=[];
  const assert=(x,msg)=>{if(!x)throw Error(msg);};
  async function rejects(f){let ok=false;try{await f();}catch{ok=true;}assert(ok,"expected refusal");}
  async function test(name,f){try{await f();results.push({name,ok:true});}catch(e){results.push({name,ok:false,error:e.message});}}
  const c=create(config,mock,platform);
  await test("Refus clé privilégiée et origine non conforme",async()=>{await rejects(()=>create({...config,publishableKey:"sb_secret_test"},mock,platform));await rejects(()=>create({...config,url:"https://test.supabase.co.evil.example"},mock,platform));});
  await test("Aucun accès anonyme",async()=>{const n=calls.length;await rejects(()=>c.readProgress());assert(calls.length===n,"network request");});
  await test("Refus d'un compte suspendu",async()=>{member="suspended";await rejects(()=>c.signIn("a@example.invalid","test"));assert(c.identity()===null,"session opened");member="active";});
  await test("Connexion puis lecture du compte autorisé",async()=>{await c.signIn("a@example.invalid","test");assert(c.identity()?.id===A,"identity");assert((await c.readProgress()).revision===1,"revision");});
  await test("Refus d'une réponse contenant un autre UUID",async()=>{other=true;await rejects(()=>c.readProgress());other=false;});
  await test("Conflit de révision sans écrasement",async()=>{const r=await c.writeProgress(0,{test:2});assert(r.status==="conflict"&&revision===1,"conflict");});
  await test("Écriture compare-and-swap",async()=>{const r=await c.writeProgress(1,{test:2});assert(r.status==="ok"&&revision===2,"CAS");});
  await test("Pas de changement de compte en session",async()=>{await rejects(()=>c.signIn("b@example.invalid","test"));});
  await test("Déconnexion annule la lecture en cours",async()=>{let release;hold=new Promise(r=>release=r);const p=c.readProgress();await Promise.resolve();await c.signOut();release();hold=null;await rejects(()=>p);assert(c.identity()===null,"identity retained");});
  await test("Suspension détectée après connexion",async()=>{await c.signIn("a@example.invalid","test");member="suspended";await rejects(()=>c.readProgress());assert(c.identity()===null,"session retained");});
  return results;
}
runAccountTests(createItaliaAccountClient,{AbortController,TextEncoder}).then(results=>{for(const r of results)console.log((r.ok?'PASS ':'FAIL ')+r.name+(r.error?' : '+r.error:''));if(results.some(r=>!r.ok))process.exitCode=1;}).catch(e=>{console.error(e);process.exitCode=1;});
