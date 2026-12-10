'use strict';
(function(g){
const compat=()=>g.ItaliaAuditCompat||(typeof require==='function'?require('./audit-compat.js'):null);
 const C=g.ItaliaVoiceCore||(typeof require==='function'?require('./voice-core.js'):null);
 const text=x=>typeof x==='string'&&x.trim().length>0;
 const kindOK=k=>['ecoute-active','culture'].includes(k);
 const clone=x=>JSON.parse(JSON.stringify(x));
 function normalize(a,kind){
   if(!kindOK(kind))throw Error('Moteur non disponible.');
   const raw=a.texte_it;
   const original=(typeof raw==='string'?[{it:raw}]:Array.isArray(raw)?raw:[]).map(x=>typeof x==='string'?x:x?.it);
   if(!original.length||original.length>200||!original.every(x=>text(x)&&x.length<=2500))throw Error('Texte italien manquant ou trop long.');
   const segments=original.flatMap(x=>{if(x.length<=250)return [x];const chunks=[];let rest=x.trim();while(rest.length>250){let cut=Math.max(rest.lastIndexOf('. ',249)+1,rest.lastIndexOf('? ',249)+1,rest.lastIndexOf('! ',249)+1);if(cut<80)cut=rest.lastIndexOf(' ',250);if(cut<1)cut=250;chunks.push(rest.slice(0,cut).trim());rest=rest.slice(cut).trim();}if(rest)chunks.push(rest);return chunks;});
   if(segments.length>200)throw Error('Trop de passages audio.');
   const qs=a.questions??[];
   if(!Array.isArray(qs)||qs.length>100||(kind==='ecoute-active'&&!qs.length))throw Error('Questions manquantes ou invalides.');
   const questions=qs.map(q=>{
     if(!q||!text(q.question_it)||!Array.isArray(q.reponses_it)||!q.reponses_it.length||!q.reponses_it.every(text))throw Error('Question ou réponse attendue invalide.');
     const choices=q.choix_it??q.options_it??[];
     if(!Array.isArray(choices)||!choices.every(text))throw Error('Choix invalides.');
     const answers=[...new Set(q.reponses_it)];
     if(choices.length&&(!choices.some(x=>answers.some(y=>C.score(y,x,{allowSubject:true}).score===100))||!choices.some(x=>!answers.some(y=>C.score(y,x,{allowSubject:true}).score===100))))throw Error('Les choix doivent contenir une bonne et une mauvaise réponse.');
     return {question:q.question_it,consigne:text(q.consigne_fr)?q.consigne_fr:'',answers,choices:[...new Set(choices)],explanation:text(q.explication_fr)?q.explication_fr:text(q.correction_fr)?q.correction_fr:''};
   });
   return {segments,questions,consigne:text(a.consigne_fr)?a.consigne_fr:'',title:a.titre};
 }
 function evidence(p,q){const candidates=q.answers.map(a=>C.normalize(a)).filter(a=>a&&/\p{L}/u.test(a));return p.segments.find(s=>candidates.some(a=>(' '+C.normalize(s)+' ').includes(' '+a+' ')))||'';}
 function signature(payload){const str=JSON.stringify(payload);let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);return (h>>>0).toString(16);}
 function assess(q,answer,exact=false){const all=q.answers.map(a=>({answer:a,...C.score(a,answer,{allowSubject:true,strictText:true})}));const best=all.sort((a,b)=>b.score-a.score)[0];return {...best,correct:best.score>=(exact?100:90)};}
 // Only offer authored choices or plausible, bounded number distractors. Never pretend a generated choice is a new lesson.
 function choices(q){if(q.choices.length)return q.choices;const a=q.answers.find(x=>/^\d+$/.test(x.trim()));if(a!==undefined){const n=Number(a);if(n>=0&&n<=9999){const nums=[n, n===0?1:n-1,n<=9997?n+2:n-2];return [...new Set(nums)].sort((a,b)=>a-b).map(n=>C.integerIt(n));}}if(q.answers.some(x=>C.normalize(x)==='bene'))return ['Male','Bene','Così così'];return [];}
 const fresh=()=>({version:1,active:{},history:[]});
 const keyOK=k=>typeof k==='string'&&/^(ecoute-active|culture):.{1,200}$/.test(k)&&!/[\r\n]/.test(k);
 const num=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
 function validate(raw){if(raw===undefined)return fresh();const bad=()=>{throw Error('Progression des activités d’écoute invalide.');};if(!raw||raw.version!==1||!raw.active||typeof raw.active!=='object'||Array.isArray(raw.active)||!Array.isArray(raw.history)||raw.history.length>50000)bad();const clean=fresh();
   const record=(r,finished)=>{if(!r||!keyOK(r.key)||!kindOK(r.kind)||!r.key.startsWith(r.kind+':')||!text(r.title)||!text(r.signature)||typeof r.withQuestions!=='boolean'||(r.kind==='ecoute-active'&&!r.withQuestions)||!num(r.segment,0,200)||!num(r.segmentCount,1,200)||r.segment>r.segmentCount||!num(r.total,0,100)||!num(r.index,0,r.total)||!num(r.elapsed,0,864000)||!Array.isArray(r.results)||r.results.length!==r.index||(!r.withQuestions&&r.total!==0)||(r.kind==='ecoute-active'&&r.total===0)||!text(r.startedAt)||!Number.isFinite(Date.parse(r.startedAt)))bad();
     if(r.results.some(x=>!x||!['correct','incorrect','skipped'].includes(x.status)||typeof x.heard!=='string'||x.heard.length>1000||!(x.score===null||num(x.score,0,100))||(r.kind==='culture'&&x.score!==null)||(x.status==='skipped'&&x.score!==null)||(r.kind==='ecoute-active'&&x.status!=='skipped'&&x.score===null)))bad();
     if(finished&&(!text(r.completedAt)||!Number.isFinite(Date.parse(r.completedAt))||r.segment!==r.segmentCount||r.index!==r.total))bad();
     return clone(r);};
   for(const [k,r] of Object.entries(raw.active)){if(k!==r?.key)bad();clean.active[k]=record(r,false);}clean.history=raw.history.map(r=>record(r,true));return clean;
 }
 function ensure(s){return s.listening||(s.listening=fresh());}
 function begin(s,block,withQuestions,now=new Date().toISOString()){
   if(!keyOK(block.blockId)||!block.runnable||!block.compatible||!block.unlocked)throw Error('Activité non disponible.');
   const p=normalize(block.payload,block.kind),sig=signature(p),data=ensure(s),old=data.active[block.blockId];
   if(old){if(old.signature!==sig){if(!compat()?.allows(old.key,old.signature,sig))throw Error('Le contenu a changé. Réinitialisez uniquement cette activité pour la reprendre.');if(old.segmentCount!==p.segments.length||old.total!==(old.withQuestions?p.questions.length:0))throw Error('La structure de la reprise a changé.');old.signature=sig;}return old;}
   const q=block.kind==='ecoute-active'||Boolean(withQuestions&&p.questions.length);
   const r={key:block.blockId,kind:block.kind,title:block.titre,signature:sig,withQuestions:q,segment:0,segmentCount:p.segments.length,index:0,total:q?p.questions.length:0,elapsed:0,results:[],startedAt:now};data.active[r.key]=r;return r;
 }
 function answer(r,p,heard,skip=false,exact=false){if(r.segment!==r.segmentCount||r.index>=r.total)throw Error('Question indisponible.');const a=skip?null:assess(p.questions[r.index],heard,exact);const result=skip?{status:'skipped',heard:'',score:null}:{status:a.correct?'correct':'incorrect',heard:String(heard).slice(0,1000),score:r.kind==='culture'?null:a.score};r.results.push(result);r.index++;return result;}
 function finish(s,r,now=new Date().toISOString()){const data=ensure(s);if(data.active[r.key]!==r||r.index!==r.total||r.segment!==r.segmentCount)throw Error('Activité non terminée.');const final={...clone(r),completedAt:now};data.history.push(final);delete data.active[r.key];return final;}
 function summary(r){const correct=r.results.filter(x=>x.status==='correct').length,answered=r.results.filter(x=>x.status!=='skipped').length;return {correct,answered,total:r.total,score:r.kind==='culture'||!answered?null:Math.round(100*correct/r.total)};}
 function stats(s){const d=s.listening||fresh();return {done:d.history.length,seconds:[...d.history,...Object.values(d.active)].reduce((n,r)=>n+r.elapsed,0)};}
 g.ItaliaListening={normalize,evidence,signature,assess,choices,fresh,validate,ensure,begin,answer,finish,summary,stats};if(typeof module!=='undefined')module.exports=g.ItaliaListening;
})(typeof window==='undefined'?globalThis:window);
