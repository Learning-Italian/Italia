'use strict';
// Candidate, not connected to the teaching application. Session held in memory only.
function createItaliaAccountClient({url,publishableKey}, transport=globalThis.fetch, platform={AbortController:globalThis.AbortController,TextEncoder:globalThis.TextEncoder}) {
  if(typeof url!=="string"||!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) throw Error("Configuration Supabase invalide");
  const origin=url.replace(/\/$/,"");
  if(typeof publishableKey!=="string"||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey)) throw Error("Clé publishable requise");
  let session=null, epoch=0, busy=false, controller=null;
  const validRev=n=>Number.isSafeInteger(n)&&n>=0;
  const validId=s=>typeof s==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
  function invalidate(){epoch++;session=null;controller?.abort();controller=null;busy=false;}
  async function request(path,{method="GET",token,body,signal}={}){
    const headers={apikey:publishableKey,Accept:"application/json"};
    if(token)headers.Authorization="Bearer "+token;
    if(body!==undefined)headers["Content-Type"]="application/json";
    const response=await transport(origin+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal,credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"});
    if(!response.ok){const err=Error(response.status===401?"Session refusée ou expirée":response.status===403?"Accès refusé":"Requête refusée ("+response.status+")");err.status=response.status;throw err;}
    return response.status===204?null:response.json();
  }
  async function exclusive(task){
    if(busy)throw Error("Une opération est déjà en cours");
    const c=new platform.AbortController(), e=epoch;busy=true;controller=c;
    const guard=()=>{if(e!==epoch||c.signal.aborted)throw Error("Opération annulée");};
    try{return await task(guard,c.signal);}
    catch(err){if(e===epoch&&err.status===401)invalidate();throw err;}
    finally{if(e===epoch){busy=false;controller=null;}}
  }
  function current(){if(!session)throw Error("Connexion nécessaire");return session;}
  async function signIn(email,password){
    if(session||busy)throw Error("Déconnectez-vous avant de changer de compte");
    if(typeof email!=="string"||typeof password!=="string"||!email.trim()||!password)throw Error("Identifiants requis");
    return exclusive(async(guard,signal)=>{
      const result=await request("/auth/v1/token?grant_type=password",{method:"POST",body:{email:email.trim(),password},signal});guard();
      const token=result?.access_token, user=result?.user;
      if(typeof token!=="string"||!token||!validId(user?.id)||!user.email_confirmed_at||user.is_anonymous===true)throw Error("Identité non vérifiée");
      const rows=await request("/rest/v1/italia_memberships?select=user_id,status,role",{token,signal});guard();
      if(!Array.isArray(rows)||rows.length!==1||rows[0].user_id!==user.id||rows[0].status!=="active")throw Error("Compte non autorisé");
      session={token,id:user.id};return {id:user.id};
    });
  }
  async function readProgress(){
    return exclusive(async(guard,signal)=>{
      const {id,token}=current();
      const membership=await request("/rest/v1/italia_memberships?select=user_id,status",{token,signal});guard();
      if(!Array.isArray(membership)||membership.length!==1||membership[0].user_id!==id||membership[0].status!=="active"){invalidate();throw Error("Compte non autorisé");}
      const rows=await request("/rest/v1/italia_progress?select=user_id,revision,envelope",{token,signal});guard();
      if(!Array.isArray(rows)||rows.length>1)throw Error("Réponse serveur invalide");
      if(!rows.length)return {revision:0,envelope:null};
      const r=rows[0];
      if(r.user_id!==id||!validRev(r.revision)||r.revision===0||r.envelope?.app!=="ITALIA-MU"||r.envelope?.version!==1||!r.envelope?.progress||typeof r.envelope.progress!=="object"||Array.isArray(r.envelope.progress))throw Error("Réponse serveur invalide");
      return {revision:r.revision,envelope:r.envelope};
    });
  }
  async function writeProgress(expectedRevision,progress){
    if(!validRev(expectedRevision)||expectedRevision===Number.MAX_SAFE_INTEGER||!progress||typeof progress!=="object"||Array.isArray(progress))throw Error("Progression invalide");
    // Input must already be validated and minimised by the host before transfer.
    const envelope={app:"ITALIA-MU",version:1,progress};
    if(new platform.TextEncoder().encode(JSON.stringify(envelope)).length>1900000)throw Error("Progression trop volumineuse");
    return exclusive(async(guard,signal)=>{
      const {token}=current();
      const r=await request("/rest/v1/rpc/italia_write_progress",{method:"POST",token,body:{expected_revision:expectedRevision,payload:envelope},signal});guard();
      if(!r||!validRev(r.revision)||!["ok","conflict"].includes(r.status)||r.status==="ok"&&r.revision!==expectedRevision+1)throw Error("Réponse serveur invalide");
      return {status:r.status,revision:r.revision};
    });
  }
  async function signOut(){
    const token=session?.token;
    invalidate();
    if(!token)return {remoteRevoked:false};
    try{await request("/auth/v1/logout?scope=local",{method:"POST",token});return {remoteRevoked:true};}
    catch{return {remoteRevoked:false};}
  }
  return Object.freeze({signIn,signOut,readProgress,writeProgress,identity:()=>session?{id:session.id}:null});
}
if(typeof module!=='undefined'&&module.exports)module.exports={createItaliaAccountClient};
else if(typeof window!=='undefined')window.ItaliaAccountCore=Object.freeze({createItaliaAccountClient});
