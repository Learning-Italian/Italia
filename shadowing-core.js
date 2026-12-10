'use strict';
(function(g){
const compat=()=>g.ItaliaAuditCompat||(typeof require==='function'?require('./audit-compat.js'):null);
 const C=g.ItaliaVoiceCore||(typeof require==='function'?require('./voice-core.js'):null);
 const text=x=>typeof x==='string'&&x.trim().length>0;
 const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
 const clone=x=>JSON.parse(JSON.stringify(x));
 const modes=['delayed','simultaneous'];
 const keyOK=k=>typeof k==='string'&&/^shadowing:.{1,200}$/.test(k)&&!/[\r\n]/.test(k);
 const rate=(x,def)=>x===undefined?def:(typeof x==='number'&&Number.isFinite(x)&&x>=.6&&x<=1.2?x:(()=>{throw Error('Vitesse hors limites (0,6 à 1,2).');})());
 function normalize(a){
  if(!a||!text(a.titre)||!Array.isArray(a.segments)||!a.segments.length||a.segments.length>100)throw Error('Segments de shadowing manquants ou trop nombreux.');
  const segments=a.segments.map(x=>{if(!x||!text(x.it)||x.it.length>250)throw Error('Segment italien invalide (250 caractères maximum).');return {it:x.it.trim(),fr:text(x.fr)?x.fr.trim():''};});
  const initial=rate(a.vitesse_initiale,.85),final=rate(a.vitesse_finale,1);
  if(final<initial)throw Error('La vitesse finale doit être au moins égale à la vitesse initiale.');
  const pairs=a.paires_minimales??[];
  if(!Array.isArray(pairs)||pairs.length>30||pairs.some(p=>!p||!Array.isArray(p.it)||p.it.length!==2||!p.it.every(x=>text(x)&&x.length<=100)||C.normalize(p.it[0])===C.normalize(p.it[1])||!Array.isArray(p.fr)||p.fr.length!==2||!p.fr.every(text)))throw Error('Paires minimales invalides.');
  return {title:a.titre,segments,initial,final,pairs:clone(pairs),consigne:text(a.consigne_fr)?a.consigne_fr:''};
 }
 function signature(p){const s=JSON.stringify(p);let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16);}
 const fresh=()=>({version:1,active:{},history:[]});
 const ensure=s=>s.shadowing||(s.shadowing=fresh());
 function validate(raw){if(raw===undefined)return fresh();const bad=()=>{throw Error('Progression shadowing invalide.');};if(!raw||raw.version!==1||!raw.active||typeof raw.active!=='object'||Array.isArray(raw.active)||!Array.isArray(raw.history)||raw.history.length>50000)bad();const clean=fresh();
  const record=(r,finished)=>{if(!r||!keyOK(r.key)||!modes.includes(r.mode)||!text(r.title)||!text(r.signature)||!int(r.segmentCount,1,100)||r.total!==r.segmentCount*(r.mode==='delayed'?2:1)||!int(r.index,0,r.total)||!int(r.attempt,0,2)||!int(r.elapsed,0,864000)||!Array.isArray(r.results)||r.results.length!==r.index||!text(r.startedAt)||!Number.isFinite(Date.parse(r.startedAt))||(r.mode==='simultaneous'&&r.attempt!==0)||(r.index===r.total&&r.attempt!==0))bad();
   if(r.results.some((x,i)=>!x||x.index!==i||!['pass','failed','skipped','practiced'].includes(x.status)||!int(x.attempts,0,3)||typeof x.heard!=='string'||x.heard.length>500||!(x.score===null||int(x.score,0,100))||(r.mode==='simultaneous'?(x.status!=='practiced'||x.score!==null||x.attempts!==0||x.heard!==''):(x.status==='practiced'||(x.status==='skipped'?(x.score!==null||x.heard!==''):(x.score===null||x.attempts<1||(x.status==='pass'?x.score<90:x.score>=90||x.attempts!==3)))))))bad();
   if(finished&&(r.index!==r.total||!text(r.completedAt)||!Number.isFinite(Date.parse(r.completedAt))))bad();return clone(r);};
  for(const [k,r] of Object.entries(raw.active)){if(k!==r?.key)bad();clean.active[k]=record(r,false);}clean.history=raw.history.map(r=>record(r,true));return clean;
 }
 function begin(s,b,mode='delayed',now=new Date().toISOString()){
  if(!keyOK(b.blockId)||b.kind!=='shadowing'||!b.runnable||!b.compatible||!b.unlocked||!modes.includes(mode))throw Error('Activité non disponible.');
  const p=normalize(b.payload),sig=signature(p),data=ensure(s),old=data.active[b.blockId];if(old){if(old.signature!==sig){if(!compat()?.allows(old.key,old.signature,sig)||old.segmentCount!==p.segments.length)throw Error('Le contenu a changé. Réinitialisez uniquement cet exercice.');old.signature=sig;}return old;}
  const r={key:b.blockId,title:b.titre,signature:sig,mode,segmentCount:p.segments.length,total:p.segments.length*(mode==='delayed'?2:1),index:0,attempt:0,elapsed:0,results:[],startedAt:now};data.active[r.key]=r;return r;
 }
 function current(r,p){if(r.index>=r.total)return null;const round=Math.floor(r.index/r.segmentCount);return {...p.segments[r.index%r.segmentCount],round,rate:r.mode==='simultaneous'||round?p.final:p.initial};}
 // Only accept literal letter sequences for segments explicitly consisting of Italian letter names.
 const letters={a:'a',bi:'b',ci:'c',di:'d',e:'e',effe:'f',gi:'g',acca:'h',i:'i',elle:'l',emme:'m',enne:'n',o:'o',pi:'p',cu:'q',erre:'r',esse:'s',ti:'t',u:'u',vu:'v',vi:'v',zeta:'z',cappa:'k',ics:'x',ipsilon:'y'};
 function assess(expected,heard){const t=expected.split(',').map(x=>C.normalize(x));const h=C.normalize(heard);if(t.length>=2&&t.every(x=>Object.hasOwn(letters,x))){const explicit=t.map(x=>letters[x]).join('');const compact=h.replace(/\s/g,'');if(compact===explicit)return {score:100,word:100,letter:100,changes:[],equivalent:true,warning:null};}return C.score(expected,heard,{allowSubject:false,strictText:true});}
 function advance(r,status,score,heard){if(r.index>=r.total)throw Error('Exercice terminé.');const result={index:r.index,status,score,heard:String(heard||'').slice(0,500),attempts:r.attempt};r.results.push(result);r.index++;r.attempt=0;return result;}
 function submit(r,p,heard){if(r.mode!=='delayed'||!current(r,p))throw Error('Réponse non disponible.');if(!C.normalize(heard))throw Error('Aucune réponse reconnue.');const a=assess(current(r,p).it,heard);r.attempt++;if(a.score>=90)return {...a,result:advance(r,'pass',a.score,heard)};if(r.attempt>=3)return {...a,result:advance(r,'failed',a.score,heard)};return {...a,result:null};}
 function skip(r){if(r.mode!=='delayed')throw Error('Saut non disponible.');return advance(r,'skipped',null,'');}
 function practiced(r){if(r.mode!=='simultaneous')throw Error('Mode incorrect.');return advance(r,'practiced',null,'');}
 function finish(s,r,now=new Date().toISOString()){const d=ensure(s);if(d.active[r.key]!==r||r.index!==r.total)throw Error('Exercice non terminé.');const f={...clone(r),completedAt:now};d.history.push(f);delete d.active[r.key];return f;}
 function summary(r){const pass=r.results.filter(x=>x.status==='pass').length,failed=r.results.filter(x=>x.status==='failed').length,skipped=r.results.filter(x=>x.status==='skipped').length;return {pass,failed,skipped,total:r.total,score:r.mode==='simultaneous'||pass+failed===0?null:Math.round(100*pass/r.total)};}
 function stats(s){const d=s.shadowing||fresh();return {done:d.history.length,seconds:[...d.history,...Object.values(d.active)].reduce((n,r)=>n+r.elapsed,0)};}
 g.ItaliaShadowing={normalize,signature,fresh,ensure,validate,begin,current,assess,submit,skip,practiced,finish,summary,stats};if(typeof module!=='undefined')module.exports=g.ItaliaShadowing;
})(typeof window==='undefined'?globalThis:window);
