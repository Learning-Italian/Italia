'use strict';
(function(g){
 // Heuristic mouth poses, not phonemes. Real audio lifecycle gates all motion.
 const poses=['rest','small','open','round','blink'];
 function pose(ch){ch=String(ch||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');return /^[mbp\s.,;:!?]$/.test(ch)||!ch?'rest':/[ou]/.test(ch)?'round':/[ae]/.test(ch)?'open':'small';}
 function timeline(text,rate=1){const chars=Array.from(String(text||''));const speed=Math.max(.6,Math.min(1.2,Number(rate)||1));let t=0;return chars.map(ch=>{const frame={at:t,pose:pose(ch)};t+= (/[.!?]/.test(ch)?220:/[,;:]/.test(ch)?145:/\s/.test(ch)?45:/[aeiouàèéìòù]/i.test(ch)?105:65)/speed;return frame;});}
 function frameAt(frames,ms){if(!frames.length)return 'rest';let lo=0,hi=frames.length;while(lo<hi){const mid=(lo+hi)>>1;if(frames[mid].at<=ms)lo=mid+1;else hi=mid;}return ms>frames.at(-1).at+180?'rest':frames[Math.max(0,lo-1)].pose;}
 // Limit visible articulation to one subtle opening, with a minimum dwell.
 function gentleFrame(frames,elapsed,current,held,enabled=true){
  if(!enabled||!frames.length||elapsed>frames.at(-1).at+180)return 'rest';
  const target=frameAt(frames,elapsed)==='rest'?'rest':'small';
  const stable=current==='small'?'small':'rest';
  return held<170?stable:target;
 }
 // Word boundaries can arrive late or repeat. Nudge the estimated clock rather than jumping.
 function alignClock(frames,text,index,at,clock,lastIndex=-1){
  if(!Number.isInteger(index)||index<0||index<=lastIndex||index>=text.length||!frames.length)return at;
  const i=Math.min(Array.from(text.slice(0,index)).length,frames.length-1);
  return Math.min(clock,at+Math.max(-120,Math.min(120,clock-frames[i].at-at)));
 }
 function visible(route,mode,settings,simulation=false){return !simulation&&settings?.avatar!==false&&(route==='settings'||mode==='screen'&&['daily','voice','practice','listening','shadowing'].includes(route));}
 function subtitle(route,text,settings){return settings?.avatarSubtitles!==false&&['daily','voice','practice','shadowing','settings'].includes(route)?String(text||''):'';}
 function status(phase){const p=String(phase||'').toLowerCase();return /pause|interruption|arrêt/.test(p)?'pause':/ouverture du micro|prépare ta réponse/.test(p)?'waiting':/micro|à vous|écoute de votre/.test(p)?'listen':/correction|résultat|retour|reconnue/.test(p)?'feedback':'ready';}
 const api={poses,pose,timeline,frameAt,gentleFrame,alignClock,visible,subtitle,status};if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.ItaliaAvatarCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
