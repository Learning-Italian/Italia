'use strict';
(function(g){
 // Heuristic mouth poses, not phonemes. Real audio lifecycle gates all motion.
 const poses=['rest','small','open','round','blink'];
 function pose(ch){ch=String(ch||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');return /^[mbp\s.,;:!?]$/.test(ch)||!ch?'rest':/[ou]/.test(ch)?'round':/[ae]/.test(ch)?'open':'small';}
 function timeline(text,rate=1){const chars=Array.from(String(text||''));const speed=Math.max(.6,Math.min(1.2,Number(rate)||1));let t=0;return chars.map(ch=>{const frame={at:t,pose:pose(ch)};t+= (/[.!?]/.test(ch)?220:/[,;:]/.test(ch)?145:/\s/.test(ch)?45:/[aeiouàèéìòù]/i.test(ch)?105:65)/speed;return frame;});}
 function frameAt(frames,ms){if(!frames.length)return 'rest';let lo=0,hi=frames.length;while(lo<hi){const mid=(lo+hi)>>1;if(frames[mid].at<=ms)lo=mid+1;else hi=mid;}return ms>frames.at(-1).at+180?'rest':frames[Math.max(0,lo-1)].pose;}
 function visible(route,mode,settings,simulation=false){return !simulation&&settings?.avatar!==false&&(route==='settings'||mode==='screen'&&['daily','voice','practice','listening','shadowing'].includes(route));}
 function subtitle(route,text,settings){return settings?.avatarSubtitles!==false&&['daily','voice','practice','shadowing','settings'].includes(route)?String(text||''):'';}
 function status(phase){const p=String(phase||'').toLowerCase();return /pause|interruption|arrêt/.test(p)?'pause':/ouverture du micro|prépare ta réponse/.test(p)?'waiting':/micro|à vous|écoute de votre/.test(p)?'listen':/correction|résultat|retour|reconnue/.test(p)?'feedback':'ready';}
 const api={poses,pose,timeline,frameAt,visible,subtitle,status};if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.ItaliaAvatarCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
