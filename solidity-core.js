'use strict';
(function(g){
const clone=x=>JSON.parse(JSON.stringify(x));
const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const same=(a,b)=>canonical(a)===canonical(b);
const union=(a=[],b=[])=>[...new Set([...a,...b])];
const prefix=(a,b)=>a.length<=b.length&&a.every((x,i)=>same(x,b[i]));
const fail=m=>{throw Error('Conflit de fusion : '+m+'. Aucun remplacement effectué.');};
function validateCourses(ls){if(!Array.isArray(ls)||!ls.length)throw Error('Catalogue pédagogique vide ou invalide.');const ids=new Set();for(const l of ls){if(!l||! /^(A1|A2|B1|B2|C1|C2)-\d{3,}$/.test(l.id)||ids.has(l.id)||l.niveau!==l.id.split('-')[0]||typeof l.titre!=='string'||!l.titre.trim()||!Array.isArray(l.notions)||!l.notions.length||!Array.isArray(l.dialogue))throw Error('Leçon invalide : '+(l?.id||'?'));ids.add(l.id);for(const n of l.notions)if(!n||!['mot','phrase','regle'].includes(n.type)||![n.it,n.fr,n.consigne_fr].every(t=>typeof t==='string'&&t.trim()))throw Error('Notion invalide : '+l.id);for(const q of l.dialogue)if(!q||![q.question_it,q.consigne_fr,q.it,q.fr].every(t=>typeof t==='string'&&t.trim())||!l.notions.some(n=>n.it===q.it))throw Error('Dialogue invalide : '+l.id);}return ls;}
function merge(local,remote,validate){const a=clone(validate(local)),b=clone(validate(remote)),out=clone(a),s=out.study,t=b.study,notes=[];
 const addNote=x=>{if(!notes.includes(x))notes.push(x);};
 // Legacy demo, union of completed ids; earliest completion retained.
 for(const h of b.history){const old=out.history.find(x=>x.id===h.id);if(!old)out.history.push(h);else if(h.completedAt<old.completedAt)Object.assign(old,h);}
 for(const [id,p] of Object.entries(b.positions))out.positions[id]=Math.max(out.positions[id]??0,p);
 // The laboratory is one ordered series, not an append-only history.
 const av=out.voice,bv=b.voice;if(prefix(av.results,bv.results)){av.results=bv.results;av.index=bv.index;av.attempt=Math.max(av.index===a.voice.index?av.attempt:0,bv.attempt);}else if(!prefix(bv.results,av.results))fail('deux séries différentes du laboratoire vocal');
 const errors=new Map([...av.errors,...bv.errors].map(x=>[x.id,x]));for(const e of [...av.errors,...bv.errors])if(e.at>(errors.get(e.id)?.at||''))errors.set(e.id,e);for(const r of [...av.results,...bv.results])if(r.status==='pass'&&r.at>=(errors.get(r.id)?.at||'9999'))errors.delete(r.id);av.errors=[...errors.values()];
 s.bookmarks=union(s.bookmarks,t.bookmarks);
 for(const [id,c] of Object.entries(t.cards)){const old=s.cards[id];if(!old){s.cards[id]=c;continue;}if(same(old,c))continue;let chosen=old.last>c.last?old:c.last>old.last?c:(old.box<=c.box?old:c);let merged={...chosen,errors:Math.max(old.errors,c.errors),successes:Math.max(old.successes,c.successes)};const first=[old.firstSeen||old.last,c.firstSeen||c.last].sort()[0];if(first)merged.firstSeen=first;if(old.last===c.last){merged.due=[old.due,c.due].sort()[0];merged.weak=Boolean(old.weak||c.weak);merged.mastered=Boolean(old.mastered&&c.mastered&&!merged.weak);}s.cards[id]=merged;addNote('Compteurs communs : maximum, pas addition ; rappels prudents en cas de même date.');}
 s.days={...t.days,...s.days};if(t.flex){if(!s.flex)s.flex=t.flex;else s.flex.days={...t.flex.days,...s.flex.days};}
 if(t.free){if(!s.free)s.free=t.free;else{const f=s.free,r=t.free;for(const k of ['started','legacy','goals'])f[k]={...r[k],...f[k]};for(const k of ['deferred','reviewed'])for(const [d,v] of Object.entries(r[k]))f[k][d]=union(f[k][d],v);}}
 const identity=h=>h.sessionId||null;
 const origin=h=>{const x={...h,number:h.mergeOriginalNumber??h.number};delete x.mergeOriginalNumber;return x;};
 for(const h of t.history){if(s.history.some(x=>same(x,h)||(!identity(x)&&!identity(h)&&same(origin(x),origin(h)))))continue;const match=s.history.find(x=>identity(h)&&identity(x)===identity(h));if(match){if(!same(origin(match),origin(h)))fail('historique divergent de la même séance');continue;}
 const collision=s.history.find(x=>x.day===h.day&&x.number===h.number);if(collision){if(!h.freeType||!collision.freeType)fail('deux anciens créneaux portant le même numéro');if(!identity(h)&&!identity(collision)&&h.title===collision.title&&h.lessonId===collision.lessonId)fail('séances anciennes de même intitulé impossibles à distinguer');h.mergeOriginalNumber=h.mergeOriginalNumber??h.number;h.number=Math.max(4,...s.history.filter(x=>x.day===h.day).map(x=>x.number),s.active?.day===h.day?s.active.number:0,t.active?.day===h.day?t.active.number:0)+1;addNote('Des séances distinctes du même jour ont été renumérotées.');}s.history.push(h);}
 s.history.sort((x,y)=>x.day.localeCompare(y.day)||x.number-y.number);
 if(s.active&&t.active&&!same(s.active,t.active))fail('deux leçons interrompues différentes ; terminez-les avant de fusionner');
 s.active=s.active||t.active;if(s.active&&s.history.some(h=>identity(h)&&identity(h)===identity(s.active)))fail('séance interrompue sur un appareil, terminée sur l’autre ; sauvegardez puis terminez ou remplacez explicitement');
 if(s.active&&s.history.some(h=>h.day===s.active.day&&h.number===s.active.number)){if(!s.active.freeType)fail('ancien créneau interrompu en conflit');s.active.number=Math.max(4,...s.history.filter(h=>h.day===s.active.day).map(h=>h.number))+1;}
 for(const k of ['listening','shadowing','practice','written']){if(!t[k])continue;if(!s[k]){s[k]=t[k];continue;}const x=s[k],y=t[k];const id=r=>r.key+'|'+r.startedAt;for(const h of y.history){const old=x.history.find(r=>id(r)===id(h));if(old&&!same(old,h))fail(k+' : résultat divergent pour la même activité');if(!old)x.history.push(h);}x.history.sort((p,q)=>p.completedAt.localeCompare(q.completedAt));for(const [key,r] of Object.entries(y.active)){if(x.active[key]&&!same(x.active[key],r))fail(k+' : deux reprises différentes de '+key);x.active[key]=r;}for(const [key,r] of Object.entries(x.active)){const h=x.history.find(z=>id(z)===id(r));if(h){if(!prefix(r.results,h.results)||r.draft?.trim())fail(k+' : reprise et résultat terminés en conflit');delete x.active[key];addNote('Une reprise identique déjà terminée sur l’autre appareil a été retirée.');}}}
 addNote('Préférences de cet appareil conservées ; les marque-pages des deux appareils sont réunis.');return {progress:validate(out),notes};}
const api={merge,validateCourses,canonical};g.ItaliaSolid=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
