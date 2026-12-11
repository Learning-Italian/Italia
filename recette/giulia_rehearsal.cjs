'use strict';
// A separate lesson rehearsal: original content, injected media adapters.
// Recognition text is an observation, never a phonetic score.
function rehearsal({items,say,listen,stopMedia,isOnline=()=>true,onState=()=>{}}){
 let index=0,attempt=0,generation=0,running=false,events=[],status='ready';
 function emit(s){status=s;onState({index,attempt,status,running,events:events.slice()});}
 function stop(reason='paused'){generation++;running=false;stopMedia();emit(reason);}
 function guard(g){if(g!==generation||!running)throw Error('cancelled');if(!isOnline()){stop('offline');throw Error('offline');}}
 async function speak(parts,g){for(const p of parts){guard(g);emit('speaking');const a=await say(p);guard(g);if(a?.status!=='ended')throw Error('audio_unavailable');}}
 async function run(){
  if(running)return;if(!isOnline()){emit('offline');return;}
  if(index===items.length){emit('finished');return;}
  running=true;const g=++generation;emit('starting');
  try{
   while(index<items.length){
    guard(g);const item=items[index];await speak(item.speech,g);
    if(item.type==='info'){index++;attempt=0;emit('checkpoint');continue;}
    if(attempt&&item.block!==5)await speak(item.hint||[],g);
    await speak([{lang:'fr-FR',text:'À toi.'}],g);guard(g);emit('listening');
    const result=await listen({language:'it-IT',itemId:item.id});guard(g);
    if(result?.status!=='heard'||!result.text?.trim()||result.ambiguous){
     events.push({item:item.id,outcome:'unassessed'});
     if(attempt>=1){attempt=0;stop('uncertain');return;}
     attempt++;await speak([{lang:'fr-FR',text:'Je ne suis pas sûre d’avoir bien entendu. Réessayons, sans compter cet essai.'}],g);continue;
    }
    // Never use text matching as a phonetic verdict or durable mastery.
    events.push({item:item.id,outcome:'transcript_received'});
    index++;attempt=0;emit('checkpoint');
    await speak([{lang:'fr-FR',text:'Réponse enregistrée.'}],g);
   }
   await speak([{lang:'fr-FR',text:'Le bilan est terminé.'}],g);
   running=false;emit('finished');
  }catch(e){if(g===generation){running=false;stopMedia();emit(e.message==='audio_unavailable'?'audio_unavailable':'interrupted');}}
 }
 return Object.freeze({run,stop,get snapshot(){return {index,attempt,status,running,events:events.slice()}}});
}
if(typeof module!=='undefined')module.exports={rehearsal};
