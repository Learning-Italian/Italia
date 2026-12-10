'use strict';
(function(g){
  // Phase 2: catalogue plus écoute active et culture lorsque le contenu est valide.
  const types=Object.freeze([
    {kind:'ecoute-active',title:'Écoute active',mode:'vocal',phase:2},
    {kind:'culture',title:'Audios culturels',mode:'vocal',phase:2},
    {kind:'shadowing',title:'Shadowing et prononciation',mode:'vocal',phase:3},
    {kind:'dialogues-complementaires',title:'Dialogues complémentaires',mode:'vocal',phase:4},
    {kind:'consolidation',title:'Consolidations complémentaires',mode:'vocal',phase:4},
    {kind:'dictees',title:'Dictées',mode:'screen',phase:5},
    {kind:'lecture-ecriture',title:'Lecture et écriture',mode:'screen',phase:5},
    {kind:'evaluations',title:'Évaluations de niveau',mode:'screen',phase:5}
  ].map(Object.freeze));
  const text=x=>typeof x==='string'&&x.trim().length>0;
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const list=(x,fn)=>Array.isArray(x)&&x.length>0&&x.every(fn);
  const lessonId=x=>typeof x==='string'&&/^(A1|A2|B1|B2|C1|C2)-\d{3,}$/.test(x);
  const empty=()=>types.map(t=>({type:t,status:'loading',activities:[],error:''}));
  function validate(raw,type){
    if(!object(raw)||raw.version_format!==1||!Array.isArray(raw.activites))throw Error('Format attendu : version_format 1 et tableau activites.');
    const ids=new Set();
    return raw.activites.map((a,i)=>{
      const fail=msg=>{throw Error(`Activité ${i+1} : ${msg}`);};
      if(!object(a)||!text(a.id)||!text(a.titre)||!['A1','A2','B1','B2','C1','C2'].includes(a.niveau))fail('id, titre ou niveau invalide.');
      if(ids.has(a.id))fail('identifiant dupliqué.');ids.add(a.id);
      if(!Object.hasOwn(a,'apres')&&!Object.hasOwn(a,'prerequis'))fail('prérequis absent (apres ou prerequis).');
      const after=Object.hasOwn(a,'apres')?(a.apres===null?[]:Array.isArray(a.apres)?a.apres:[a.apres]):[];
      const extra=Object.hasOwn(a,'prerequis')?a.prerequis:[];
      if(!Array.isArray(extra)||![...after,...extra].every(lessonId))fail('identifiant de leçon requis invalide.');
      if(a.mode!==undefined&&!['vocal','car','screen','ecran'].includes(a.mode))fail('mode inconnu.');
      const actual=a.mode==='screen'||a.mode==='ecran'?'screen':'vocal';
      // A file cannot weaken its type's safety constraint. An explicit screen restriction is allowed.
      const mode=type.mode==='screen'||actual==='screen'?'screen':'vocal';
      if(type.kind==='ecoute-active'){
        if(!(text(a.texte_it)||list(a.texte_it,x=>object(x)&&text(x.it)))||!list(a.questions,q=>object(q)&&text(q.question_it)&&list(q.reponses_it,text)))fail('texte italien ou questions/réponses manquants.');
      }
      if(type.kind==='shadowing'&&!list(a.segments,x=>object(x)&&text(x.it)))fail('segments italiens manquants.');
      if(type.kind==='dictees'&&!list(a.items,x=>object(x)&&text(x.audio_it)&&text(x.reponse_attendue)))fail('items de dictée incomplets.');
      return {id:a.id,titre:a.titre,niveau:a.niveau,mode,kind:type.kind,prerequis:[...new Set([...after,...extra])],payload:a};
    });
  }
  const immutable=x=>{if(x&&typeof x==='object'){for(const v of Object.values(x))immutable(v);Object.freeze(x);}return x;};
  const normalizationCache=new WeakMap();
  function enginePayload(a){if(Object.isFrozen(a)&&normalizationCache.has(a)){const v=normalizationCache.get(a);if(v.error)throw Error(v.error);return v.value;}try{let value;if(['ecoute-active','culture'].includes(a.kind))value=(g.ItaliaListening||(typeof require==='function'?require('./listening-core.js'):null)).normalize(a.payload,a.kind);else if(a.kind==='shadowing')value=(g.ItaliaShadowing||(typeof require==='function'?require('./shadowing-core.js'):null)).normalize(a.payload);else if(['dialogues-complementaires','consolidation'].includes(a.kind))value=(g.ItaliaPractice||(typeof require==='function'?require('./practice-core.js'):null)).normalize(a.payload,a.kind);else if(['dictees','lecture-ecriture','evaluations'].includes(a.kind))value=(g.ItaliaWritten||(typeof require==='function'?require('./written-core.js'):null)).normalize(a.payload,a.kind);else throw Error('Moteur non pris en charge.');if(Object.isFrozen(a))normalizationCache.set(a,{value});return value;}catch(e){if(Object.isFrozen(a))normalizationCache.set(a,{error:e.message});throw e;}}
  async function load(fetcher=globalThis.fetch,{timeout=8000}={}){
    const results=await Promise.all(types.map(async type=>{
      const controller=new AbortController();let timer;
      try{
        const task=async()=>{const r=await fetcher('./data/'+type.kind+'.json',{signal:controller.signal});if(r.status===404||r.status===410)return {type,status:'missing',activities:[],error:'Fichier non publié.'};if(!r.ok)throw Error('HTTP '+r.status);let raw;try{raw=await r.json();}catch{throw Error('JSON illisible.');}return {type,status:'loaded',activities:validate(raw,type).map(a=>immutable(a)),error:r.headers?.get('X-Italia-Cache')==='secours'?'Version de secours du cache utilisée.':''};};
        const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Délai de chargement dépassé.'));},timeout);});
        return await Promise.race([task(),deadline]);
      }catch(e){return {type,status:'error',activities:[],error:e?.message||'Chargement impossible.'};}finally{clearTimeout(timer);}
    }));
    return results;
  }
  function blocks(catalogues,study,lessons,mode,isCompleted){
    const byId=new Map(lessons.map(l=>[l.id,l]));
    return catalogues.flatMap(c=>c.activities.map(a=>{
      const missing=a.prerequis.filter(id=>!byId.has(id));
      const pending=a.prerequis.filter(id=>byId.has(id)&&!isCompleted(study,byId.get(id)));
      let compatible=mode!=='car'||a.mode==='vocal';
      const unlocked=a.kind==='evaluations'||(!missing.length&&!pending.length);
      let supported=false,engineError='';
      if(['ecoute-active','culture'].includes(a.kind)){try{enginePayload(a);supported=true;}catch(e){engineError=e.message;}}
      if(a.kind==='shadowing'){try{enginePayload(a);supported=true;}catch(e){engineError=e.message;}}
      if(['dialogues-complementaires','consolidation'].includes(a.kind)){try{const Q=g.ItaliaPractice||(typeof require==='function'?require('./practice-core.js'):null);const p=enginePayload(a);if(!Q.compatibleRecord(study.practice?.active?.[a.kind+':'+a.id],lessons,mode))compatible=false;if(a.kind==='consolidation'&&unlocked&&compatible&&!study.practice?.active?.[a.kind+':'+a.id]&&!Q.select(study,lessons,p,a.prerequis,undefined,mode).length)throw Error('Aucune notion déjà étudiée pour cette consolidation.');supported=true;}catch(e){engineError=e.message;}}
      if(['dictees','lecture-ecriture','evaluations'].includes(a.kind)){try{enginePayload(a);supported=true;}catch(e){engineError=e.message;}}
      const runnable=compatible&&unlocked&&supported;
      return {...a,blockId:a.kind+':'+a.id,compatible,unlocked,missing,pending,runnable,supported,engineError,status:!compatible?'screen-only':!unlocked?'locked':runnable?'ready':'unlocked-pending-engine'};
    }));
  }
  function filterBlocks(blocks,filters,done=()=>false,active=()=>false){return blocks.filter(a=>a.compatible&&(filters.level==='all'||a.niveau===filters.level)&&(filters.status==='all'||filters.status==='ready'&&a.runnable&&!done(a)&&!active(a)||filters.status==='resume'&&a.runnable&&active(a)||filters.status==='done'&&done(a)));}
  g.ItaliaActivities={types,empty,validate,load,blocks,filterBlocks};
  if(typeof module!=='undefined')module.exports=g.ItaliaActivities;
})(typeof window==='undefined'?globalThis:window);
