'use strict';
// Local learning namespaces: never delete old data on reset. Not account authentication.
function createLocalProfileScope(storage, base, newId, now=()=>new Date().toISOString()) {
  const pointerKey=base+":local-profiles-v1";
  const validId=s=>s==="legacy"||typeof s==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
  const namespace=id=>id==="legacy"?"":":profile:"+id;
  function parse(raw){
    if(raw===null)return {version:1,active:"legacy",profiles:[{id:"legacy",createdAt:null}]};
    const m=JSON.parse(raw);
    if(!m||m.version!==1||!validId(m.active)||!Array.isArray(m.profiles)||!m.profiles.length||m.profiles.length>100||m.profiles.some(p=>!p||!validId(p.id)||p.id!=="legacy"&&(typeof p.createdAt!=="string"||!Number.isFinite(Date.parse(p.createdAt))))||new Set(m.profiles.map(p=>p.id)).size!==m.profiles.length||!m.profiles.some(p=>p.id===m.active)||!m.profiles.some(p=>p.id==="legacy"))throw Error("Index des parcours locaux incompatible ; aucune donnée effacée.");
    return m;
  }
  const baseline=storage.getItem(pointerKey), manifest=parse(baseline);
  const active=manifest.active, key=base+namespace(active);
  if(active!=="legacy"&&storage.getItem(key)===null)throw Error("Sauvegarde du parcours actif inaccessible ; aucune donnée effacée.");
  function assertCurrent(){
    if(storage.getItem(pointerKey)!==baseline)throw Error("Le parcours actif a changé dans une autre fenêtre. Rechargez ITALIA.");
  }
  function commit(next){
    assertCurrent();const raw=JSON.stringify(next);storage.setItem(pointerKey,raw);
    if(storage.getItem(pointerKey)!==raw)throw Error("Sélection du parcours non confirmée. Rechargez ITALIA.");
  }
  function create(seed){
    assertCurrent();
    if(manifest.profiles.length>=100)throw Error("Limite des parcours locaux atteinte ; aucune donnée supprimée.");
    if(typeof seed!=="string"||!seed||!JSON.parse(seed)||Array.isArray(JSON.parse(seed))||typeof JSON.parse(seed)!=="object")throw Error("Nouvelle progression invalide.");
    const id=newId(), createdAt=now();
    if(id==="legacy"||!validId(id)||manifest.profiles.some(p=>p.id===id)||!Number.isFinite(Date.parse(createdAt)))throw Error("Nouvel identifiant invalide.");
    const target=base+namespace(id);
    if(storage.getItem(target)!==null||storage.getItem(target+":pilot23:v1")!==null||storage.getItem(target+":adaptive24:v1")!==null)throw Error("Parcours déjà existant.");
    // Commit pointer last: failure never removes or replaces the old namespace.
    storage.setItem(target,seed);
    if(storage.getItem(target)!==seed)throw Error("Nouvelle sauvegarde non confirmée.");
    commit({version:1,active:id,profiles:[...manifest.profiles,{id,createdAt}]});
    return id;
  }
  function switchTo(id){
    assertCurrent();
    if(!manifest.profiles.some(p=>p.id===id))throw Error("Parcours inconnu.");
    if(id===active)return id;
    if(id!=="legacy"&&storage.getItem(base+namespace(id))===null)throw Error("Sauvegarde du parcours inaccessible.");
    commit({...manifest,active:id});
    return id;
  }
  return Object.freeze({key,pointerKey,active,suffix:namespace(active),profiles:Object.freeze(manifest.profiles.map(p=>Object.freeze({...p}))),assertCurrent,create,switchTo});
}
if(typeof module!=='undefined'&&module.exports)module.exports={createLocalProfileScope};
else if(typeof window!=='undefined')window.ItaliaLocalProfileCore=Object.freeze({createLocalProfileScope});
