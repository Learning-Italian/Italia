'use strict';
(function(g){
 // Playback is isolated from recognition, and can never produce a pronunciation score.
 const entries=g.ItaliaGiuliaAudioData||[];
 const makeIndex=list=>{const index=new Map();for(const e of list){if(!['fr-FR','it-IT'].includes(e.lang)||typeof e.text!=='string'||!e.text||typeof e.base64!=='string'||!e.base64||!Number.isFinite(e.seconds)||e.seconds<=0||e.seconds>120)throw Error('Banque vocale invalide');const k=JSON.stringify([e.lang,e.text]);if(index.has(k))throw Error('Doublon vocal');index.set(k,Object.freeze({...e}));}return index;};
 function createPlayer(list,{makeAudio=()=>new Audio(),makeUrl=e=>URL.createObjectURL(new Blob([Uint8Array.from(atob(e.base64),c=>c.charCodeAt(0))],{type:'audio/mpeg'})),release=url=>URL.revokeObjectURL(url)}={}){
  const index=makeIndex(list);let audio=null,current=null;
  const find=(text,lang)=>index.get(JSON.stringify([lang,text]));
  function stop(){if(current)current.finish('cancelled');}
  function play(text,lang,rate,{onstart=()=>{},onend=()=>{}}={}){
   stop();const entry=find(text,lang);if(!entry)return Promise.reject(Error('language-voice'));
   return new Promise((resolve,reject)=>{
    let url,timer,settled=false,started=false;
    function begin(){if(!settled&&!started){started=true;onstart();}}
    function finish(err){if(settled)return;settled=true;clearTimeout(timer);if(audio){audio.onplaying=audio.onended=audio.onerror=null;try{audio.pause();audio.removeAttribute('src');audio.load();}catch{}}if(url)release(url);if(current?.finish===finish)current=null;if(started)onend();err?reject(Error(err)):resolve();}
    current={finish};try{audio??=makeAudio();url=makeUrl(entry);audio.onplaying=begin;audio.onended=()=>finish();audio.onerror=()=>finish('playback');audio.src=url;audio.playbackRate=Math.max(.6,Math.min(1.2,Number(rate)||1));timer=setTimeout(()=>finish('synthesis-timeout'),Math.max(15000,(entry.seconds/audio.playbackRate+12)*1000));Promise.resolve(audio.play()).catch(()=>finish('playback'));}catch{finish('playback');}
   });
  }
  return Object.freeze({has:(text,lang)=>Boolean(find(text,lang)),size:index.size,play,stop});
 }
 const api={createPlayer,makeIndex,ready:()=>entries.length===124,player:()=>createPlayer(entries)};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.ItaliaGiuliaAudio=Object.freeze(api);
})(globalThis);
