'use strict';
(function(g){
const levels=['A1','A2','B1','B2','C1','C2'];
const skills=['comprehension_orale','lecture','production_orale','ecriture','interaction','mediation','phonologie','grammaire','lexique'];
const labels=['Compréhension orale','Lecture','Production orale (transcription)','Écriture','Interaction','Médiation','Phonologie','Grammaire','Lexique'];
const items=[
['l1','lecture','Marco abita a Roma. Lavora a Milano.','Où habite Marco ?',['Roma','Rome'],'Rome'],
['l2','lecture','Il negozio apre alle nove e chiude alle diciotto.','À quelle heure ouvre le magasin ?',['9','9h','9 heures','nove'],'9 heures'],
['l3','lecture','Anna ha due fratelli e una sorella.','Combien de frères a Anna ?',['2','due','deux'],'Deux'],
['a1','comprehension_orale','Vorrei tre biglietti per Firenze.','Combien de billets ?',['3','tre','trois'],'Trois'],
['a2','comprehension_orale','La farmacia è vicino alla stazione.','Près de quel lieu se trouve la pharmacie ?',['gare','la gare','stazione','la stazione'],'La gare'],
['a3','comprehension_orale','Il museo è chiuso lunedì.','Quel jour le musée est-il fermé ?',['lundi','lunedi'],'Lundi'],
['g1','grammaire','','Complète : Io ___ francese.',['sono'],'sono'],
['g2','grammaire','','Complète : Tu ___ fame.',['hai'],'hai'],
['g3','grammaire','','Complète : Lei ___ italiana.',['è'],'è'],
['v1','lexique','','Traduis : merci.',['grazie'],'grazie'],
['v2','lexique','','Traduis : demain.',['domani'],'domani'],
['v3','lexique','','Traduis : la gare.',['la stazione','stazione'],'la stazione']
].map(([id,skill,stimulus,prompt,answers,model])=>({id,skill,stimulus,prompt,answers,model}));
const norm=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[.!?]/g,'').trim().replace(/\s+/g,' ');
function grade(q,response,heard=true){if(q.skill==='comprehension_orale'&&!heard)return 'passe';if(!norm(response))return 'passe';const normalize=q.id==='g3'?s=>String(s??'').normalize('NFC').toLowerCase().trim().replace(/[.!?]$/,''):norm;return q.answers.some(a=>normalize(a)===normalize(response))?'autonome':'non_reconnu';}
function report(events){const rows=skills.map((skill,i)=>{const expected=items.filter(q=>q.skill===skill);const es=expected.map(q=>events.find(e=>e.item===q.id));const done=es.filter(e=>e&&e.result==='autonome').length;const attempted=es.filter(e=>e&&e.result!=='passe').length;return {skill,label:labels[i],total:expected.length,done,attempted,status:!expected.length?'non_evaluee':done===expected.length?'reussie':attempted===0?'non_evaluee':'a_revoir'};});return {rows,passed:rows.filter(r=>r.total).every(r=>r.status==='reussie'),levelCertified:false};}
function evidence(A,q,session,response,heard,now=new Date()){const result=grade(q,response,heard);return A.validate({schema:1,events:[{id:session+':'+q.id,notion:'a1.diagnostic27.'+q.id,lesson:'diagnostic-a1-p27',item:q.id,session,version:'P27-v1',skill:q.skill,kind:'comprehension',result,day:A.day(now),at:now.toISOString(),mode:'ecrit',reliable:result==='autonome',help:0,attempt:1,text:String(response??'').slice(0,250)}]});}
function history(events){const m=new Map();for(const e of events)if(e.version==='P27-v1'&&e.lesson==='diagnostic-a1-p27'&&items.some(q=>q.id===e.item&&q.skill===e.skill)){if(!m.has(e.session))m.set(e.session,[]);m.get(e.session).push(e);}return [...m.entries()].reverse().map(([session,es])=>({session,events:es,complete:items.every(q=>es.some(e=>e.item===q.id)),...report(es)}));}
const api={levels,skills,labels,items,grade,report,evidence,history};g.ItaliaPhase27=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
