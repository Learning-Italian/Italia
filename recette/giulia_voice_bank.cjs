'use strict';
// Candidate playback adapter for fixed bilingual lesson segments.
// Experimental only: no synthesis, no recognition, no learner grade.
function createVoiceBank(entries,createAudio,baseURL,{experimental=false}={}){
 const byId=new Map(),base=new URL(baseURL);
 if(!['https:','http:'].includes(base.protocol)||!base.pathname.endsWith('/'))throw Error('Invalid audio base');
 for(const e of entries){
  if(typeof e.id!=='string'||!/^[a-z0-9-]{1,80}$/.test(e.id)||byId.has(e.id)||!['fr','it'].includes(e.language)||typeof e.text!=='string'||!e.text.trim()||e.text.length>500||!['approved','research'].includes(e.status)||e.status==='research'&&!experimental||!Number.isFinite(e.duration_s)||e.duration_s<=0||e.duration_s>120)throw Error('Invalid or unapproved voice clip');
  const url=new URL(e.id+'.wav',base);if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))throw Error('Invalid audio URL');
  byId.set(e.id,Object.freeze({...e,url:url.href}));
 }
 let current=null;
 function stop(reason='cancelled'){if(current)current.finish(reason);}
 function play(id,language){
  stop();
  const entry=byId.get(id);
  if(!entry||entry.language!==language)return Promise.resolve({status:'unavailable'});
  let audio;
  try{audio=createAudio(entry.url);}catch{return Promise.resolve({status:'failed'});}
  return new Promise(resolve=>{
   let settled=false,timer;
   const handlers={ended:()=>finish('ended'),error:()=>finish('failed'),abort:()=>finish('failed')};
   const job={finish};
   function finish(status){
    if(settled)return;settled=true;clearTimeout(timer);
    for(const [name,fn] of Object.entries(handlers))audio.removeEventListener(name,fn);
    try{audio.pause();audio.removeAttribute?.('src');audio.load?.();}catch{}
    if(current===job)current=null;
    resolve({status,id,language});
   }
   current=job;
   for(const [name,fn] of Object.entries(handlers))audio.addEventListener(name,fn);
   timer=setTimeout(()=>finish('timeout'),Math.max(10000,(entry.duration_s+10)*1000));
   try{Promise.resolve(audio.play()).catch(()=>finish('blocked'));}catch{finish('blocked');}
  });
 }
 return Object.freeze({play,stop,get playing(){return !!current;}});
}
if(typeof module!=='undefined')module.exports={createVoiceBank};
if(typeof window!=='undefined')window.ItaliaVoiceBank=Object.freeze({createVoiceBank});
