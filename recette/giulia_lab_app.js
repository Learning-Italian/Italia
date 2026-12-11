'use strict';
const $=id=>document.getElementById(id);
let engine=null,bank=null,activeRecognition=null,latest=null,loaded=false;
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
const labels={ready:'Prêt',starting:'Démarrage…',speaking:'Giulia parle…',listening:'À toi : parle maintenant.',checkpoint:'Étape terminée',paused:'En pause',offline:'Connexion interrompue. Reprise volontaire uniquement.',uncertain:'Reconnaissance incertaine. Reprends à l’arrêt.',audio_unavailable:'Lecture audio impossible. Reprends à l’arrêt.',interrupted:'Interrompu. Reprends à l’arrêt.',finished:'Répétition terminée, sans notation.'};
function stopMedia(){
 bank?.stop('interrupted');
 if(activeRecognition){const a=activeRecognition;activeRecognition=null;a.finish({status:'cancelled'});try{a.rec.abort()}catch{}}
}
function listen({language}){
 if(!$('consent').checked||!Recognition||!navigator.onLine)return Promise.resolve({status:'unavailable'});
 return new Promise(resolve=>{
  let rec;try{rec=new Recognition()}catch{return resolve({status:'unavailable'})}
  let settled=false,timer;
  const job={rec,finish};
  function finish(r){if(settled)return;settled=true;clearTimeout(timer);if(activeRecognition===job)activeRecognition=null;rec.onresult=rec.onerror=rec.onend=null;try{rec.abort()}catch{}resolve(r);}
  activeRecognition=job;rec.lang=language;rec.continuous=false;rec.interimResults=false;rec.maxAlternatives=2;
  rec.onresult=e=>{const r=e.results[e.resultIndex];if(!r?.isFinal)return;const a=r[0];finish({status:'heard',text:a.transcript,ambiguous:r.length>1&&r[1].confidence>=a.confidence-.08||a.confidence>0&&a.confidence<.45});};
  rec.onerror=()=>finish({status:'unavailable'});rec.onend=()=>finish({status:'unavailable'});
  timer=setTimeout(()=>finish({status:'unavailable'}),15000);try{rec.start()}catch{finish({status:'unavailable'})}
 });
}
function refresh(s){
 latest=s;$('progress').textContent=s.index+' / '+lesson.items.length+' étapes';const item=lesson.items[s.index];$('title').textContent=item?.title||'Bilan';$('board').textContent=item?.board||'';$('status').textContent=labels[s.status]||s.status;$('start').disabled=!loaded||s.running||!$('consent').checked||!Recognition||!navigator.onLine||s.index===lesson.items.length;$('stop').disabled=!s.running;
}
let lesson;
async function init(){
 try{
  const [a,b]=await Promise.all([fetch('lesson.json'),fetch('rapport.json')]);if(!a.ok||!b.ok)throw Error('audio manifest');
  lesson=await a.json();const report=await b.json();
  if(report.approval!=='research_only'||lesson.items.length!==32||lesson.blocks.length!==6)throw Error('manifest');
  const lookup=new Map(report.clips.map(c=>[c.language+'\0'+c.text,c.id]));
  bank=ItaliaVoiceBank.createVoiceBank(report.clips,url=>new Audio(url),new URL('./',location.href).href,{experimental:true});
  engine=ItaliaRehearsal.rehearsal({items:lesson.items,say:p=>bank.play(lookup.get(p.lang.slice(0,2)+'\0'+p.text),p.lang.slice(0,2)),listen,stopMedia,isOnline:()=>navigator.onLine,onState:refresh});
  loaded=true;refresh(engine.snapshot);
  if(!Recognition)$('status').textContent='Reconnaissance vocale indisponible sur ce navigateur.';
 }catch(e){$('status').textContent='Chargement impossible : '+e.message;}
}
$('start').onclick=()=>{if($('consent').checked&&navigator.onLine)engine?.run()};
$('stop').onclick=()=>engine?.stop();
$('consent').onchange=()=>{if(!$('consent').checked&&engine?.snapshot.running)engine.stop();else if(engine)refresh(engine.snapshot)};
window.addEventListener('offline',()=>engine?.stop('offline'));window.addEventListener('online',()=>{if(engine)refresh(engine.snapshot)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&engine?.snapshot.running)engine.stop()});
$('report').onclick=()=>{$('diagnostic').textContent=JSON.stringify({prototype:'GIULIA-29.8-REHEARSAL',secure:isSecureContext,online:navigator.onLine,recognition:!!Recognition,steps:latest?.index||0,events:latest?.events||[],state:latest?.status||'not_loaded',learnerValidation:false,progressSaved:false},null,2)};
init();