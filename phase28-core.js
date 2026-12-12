'use strict';
(function(g){
function evidence(A,a,x,status,score,now=new Date(),guided=false){
 if(!a.sessionId||!x)return A.fresh();
 const independent=!guided&&a.attempt===1&&status==='pass'&&score===100;
 const result=status==='intro'?'decouverte':status==='skipped'?'passe':status==='failed'?'non_reconnu':independent?'autonome':status==='pass'?'assiste':'incertain';
 return A.validate({schema:1,events:[{id:'p28:'+a.sessionId+':'+a.index,notion:x.id,lesson:x.id.split(':')[0],item:x.id+':'+x.mode,session:a.sessionId,version:'P28-v1',skill:'production_orale',kind:status==='intro'?'decouverte':guided?'imitation':'rappel',result,day:A.day(now),at:now.toISOString(),mode:status==='intro'?'aucun':'vocal',reliable:['decouverte','autonome','assiste'].includes(result),help:guided||a.attempt>1?1:0,attempt:Math.min(20,a.attempt||0),text:'',error:status==='failed'?'transcription_non_reconnue':''}]});
}
function pending(C,courses,study,events){const ids=[...new Set(study.history.filter(h=>h.freeType==='new'&&h.reason==='content'&&h.results.length===h.total).map(h=>h.lessonId))];const byId=new Map(courses.map(l=>[l.id,l]));const done=ids.map(id=>byId.get(id)).filter(Boolean);const jobs=[];for(const l of done)jobs.push({key:'lesson-'+l.id,title:'Fin de leçon · '+l.titre,items:C.checks([l])});for(let i=0;i+10<=done.length;i+=10){const group=done.slice(i,i+10);jobs.push({key:'group-'+group.map(l=>l.id).join('_'),title:'Bilan intermédiaire '+(i+1)+'–'+(i+10),items:C.checks(group).filter((_,j)=>j%3===0)});}return jobs.map(j=>({...j,id:'p28auto-'+j.key,remaining:j.items.filter(q=>!events.some(e=>e.session==='p28auto-'+j.key&&e.item===q.id))})).filter(j=>j.remaining.length);}
function prioritize(a,rows,cards,today){if(!a||a.index!==0||a.started)return a;const priority=id=>{const r=rows.find(x=>x.notion===id&&x.skill==='production_orale');return (r?.due&&r.due<=today?4:0)+(cards[id]?.weak?2:0)+(r?.status==='fragile'?1:0);};const reviews=a.items.filter(x=>x.mode==='review').sort((x,y)=>priority(y.id)-priority(x.id));let i=0;a.items=a.items.map(x=>x.mode==='review'?reviews[i++]:x);return a;}
const api={evidence,pending,prioritize};g.ItaliaPhase28=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
