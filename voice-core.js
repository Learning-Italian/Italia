'use strict';
// Calcul indépendant du navigateur, sans évaluation acoustique.
(function (global) {
 const normalize = s => String(s ?? '').normalize('NFC').toLocaleLowerCase('it-IT').replace(/[’‘ʼ`´]/g,"'").replace(/[^\p{L}\p{M}\p{N}\s']/gu,' ').replace(/'/g,' ').replace(/\s+/g,' ').trim();
 const words = s => normalize(s).split(' ').filter(Boolean);
 function align(a,b) {
   const d=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i===0?j:j===0?i:0));
   for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
   const changes=[];let i=a.length,j=b.length;
   while(i||j){if(i&&j&&a[i-1]===b[j-1]&&d[i][j]===d[i-1][j-1]){i--;j--;continue;}if(i&&j&&d[i][j]===d[i-1][j-1]+1){changes.push({type:'different',expected:a[--i],heard:b[--j]});}else if(i&&d[i][j]===d[i-1][j]+1){changes.push({type:'missing',expected:a[--i]});}else{changes.push({type:'extra',heard:b[--j]});}}
   return {distance:d[a.length][b.length],changes:changes.reverse()};
 }
 // Cardinali italiani: limités aux entiers de 0 à 9999. Pas de conversion des décimales.
 const small=['zero','uno','due','tre','quattro','cinque','sei','sette','otto','nove','dieci','undici','dodici','tredici','quattordici','quindici','sedici','diciassette','diciotto','diciannove'];
 const tens=['','','venti','trenta','quaranta','cinquanta','sessanta','settanta','ottanta','novanta'];
 function integerIt(n){if(!Number.isInteger(n)||n<0||n>9999)return null;if(n<20)return small[n];if(n<100){const u=n%10;let t=tens[Math.floor(n/10)];if(u===1||u===8)t=t.slice(0,-1);return t+(u?u===3?'tré':small[u]:'');}if(n<1000){const r=n%100;return (n>=200?small[Math.floor(n/100)]:'')+(r>=80&&r<90?'cent':'cento')+(r===3?'tré':r?integerIt(r):'');}const r=n%1000;return (n<2000?'mille':small[Math.floor(n/1000)]+'mila')+(r===3?'tré':r?integerIt(r):'');}
 const numberMap=new Map();for(let i=0;i<=9999;i++){const w=integerIt(i);numberMap.set(w,i);if(w.endsWith('tré'))numberMap.set(w.slice(0,-1)+'e',i);}
 const units=new Set(['euro','anni','anno','caffè','biglietti','giorni','ore','minuti','persone','camere','chili','metri','posti','volte','libri','mele','bottiglie']);
 function numberAt(a,i){const t=a[i];if(/^\d{1,4}$/.test(t))return Number(t);if(t==='sei'&&a.length>1&&!units.has(a[i+1])&&!['ho','hai','ha','abbiamo','avete','hanno','sono','costa','costano','numero'].includes(a[i-1])&&!numberMap.has(a[i-1])&&!numberMap.has(a[i+1]))return null;return numberMap.get(t)??null;}
 // Marquer les décimales et les nombres signés avant la normalisation de la ponctuation.
 const speechWords=s=>String(s??'').normalize('NFC').toLocaleLowerCase('it-IT').replace(/(\d)\s*€/g,'$1 euro').match(/(?<![\p{L}\p{N}])[+-]?\d+(?:[.,]\d+)+(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])[+-]\d+(?![\p{L}\p{N}])|[\p{L}\p{M}\p{N}]+/gu)||[];
 const subjectForms={io:new Set(['sono','ho','parlo','abito','studio','lavoro','prendo','dormo','capisco','vorrei','vado','faccio','posso','voglio','devo']),tu:new Set(['sei','hai','parli','abiti','studi','lavori','prendi','dormi','capisci','vai','fai','puoi','vuoi','devi']),noi:new Set(['siamo','abbiamo','parliamo','andiamo','facciamo']),voi:new Set(['siete','avete','parlate','andate','fate'])};
 function optionalSubject(a,b){if(a.length!==b.length+1)return false;const i=a[1]==='non'?2:1;return Boolean(subjectForms[a[0]]?.has(a[i])&&a.slice(1).join(' ')===b.join(' '));}
 function score(expected,heard,options={}){
   let a=speechWords(expected),b=speechWords(heard);const originalA=a.slice(),originalB=b.slice();
   // Convertir seulement quand la cible comporte un nombre identifiable (ou le même chiffre).
   const targetHasNumbers=a.some((_,i)=>numberAt(a,i)!==null);
   const normalizeNumber=(arr,i,other)=>{const t=arr[i];if(/^\d{1,4}$/.test(t)){if(t==='1'&&other[i]==='un')return 'un';if(t==='1'&&other[i]==='una')return 'una';if(targetHasNumbers&&!(t==='6'&&other[i]==='sei'&&numberAt(other,i)===null))return integerIt(Number(t));}if(targetHasNumbers&&numberMap.has(t)&&t.endsWith('tre')&&t!=='tre')return integerIt(numberMap.get(t));return t;};
   a=a.map((_,i)=>normalizeNumber(originalA,i,originalB));b=b.map((_,i)=>normalizeNumber(originalB,i,originalA));
   const equivalent=options.allowSubject===true&&(optionalSubject(a,b)||optionalSubject(b,a));
   if(equivalent)b=a.slice();
   const w=align(a,b),c=align([...a.join('')],[...b.join('')]);const word=1-w.distance/Math.max(1,a.length,b.length),letter=1-c.distance/Math.max(1,a.join('').length,b.join('').length);
   let value=a.length&&b.length?Math.round(100*(.6*word+.4*letter)):0;
   const neg=new Set(['non','mai','niente','nulla','nessuno','nessuna','senza']);
   const negatives=x=>x.filter(t=>neg.has(t)).join(' ');
   const nums=x=>JSON.stringify(x.map((t,i)=>numberAt(x,i)??(/\d/.test(t)?t:null)).filter(n=>n!==null));
   let warning=null;
   if(negatives(a)!==negatives(b)){value=Math.min(value,69);warning='negation';}
   else if(nums(a)!==nums(b)){value=Math.min(value,89);warning='number';}
   else if(w.changes.some(x=>x.type==='different'&&['pala|palla','sete|sette','casa|cassa','fato|fatto','nono|nonno','pena|penna','caro|carro','copia|coppia'].some(pair=>pair===x.expected+'|'+x.heard||pair===x.heard+'|'+x.expected))){value=Math.min(value,89);warning='contrast';}
   else if(w.changes.some(x=>[x.expected,x.heard].some(t=>['io','tu','lui','lei','noi','voi','loro','sono','sei','è','siamo','siete','ho','hai','ha','abbiamo','avete','hanno','un','uno','una','il','lo','la','i','gli','le','non'].includes(t)))){value=Math.min(value,89);warning='grammar';}
   if(options.strictText&&w.changes.length)value=Math.min(value,89);
   return {score:value,word:Math.round(word*100),letter:Math.round(letter*100),changes:w.changes,equivalent,warning};
 }
 // La confiance du service n'est qu'un indice, pas une mesure de prononciation. 0 = non exploitable sur certains moteurs.
 const feedbackWarning=w=>({negation:'Attention, la négation change le sens.',number:'Vérifiez le nombre ou la quantité.',contrast:'Écoutez la différence entre ces deux mots.',grammar:'Vérifiez la forme grammaticale.'})[w]||'';
 // Une alternative n'est jamais substituée à la transcription principale pour la noter.
 function alternatives(result){const a=[];for(let i=0;i<Math.min(3,result?.length??(result?.[0]?1:0));i++){const x=result[i];if(typeof x?.transcript==='string'&&normalize(x.transcript))a.push({text:x.transcript,confidence:Number.isFinite(x.confidence)&&x.confidence>=0&&x.confidence<=1?x.confidence:null});}return a;}
 function ambiguous(a){const first=a?.[0];if(!first||!(first.confidence>0))return false;return a.slice(1).some(x=>x.confidence>0&&Math.abs(first.confidence-x.confidence)<=.12&&normalize(x.text)!==normalize(first.text)&&score(first.text,x.text,{strictText:true}).score<90);}
 const uncertain=(r,result)=>r.ambiguous===true||(result.score<90&&Number.isFinite(r.confidence)&&r.confidence>0&&r.confidence<.45);
 // Coupure des longues lectures aux limites de phrases, puis de mots. Aucun mot supprimé.
 function speechChunks(text,max=220){const chunks=[];let rest=String(text??'').trim();while(rest.length>max){let cut=-1;for(const m of rest.slice(0,max+1).matchAll(/[.!?;:]\s+/gu))if(m.index>=max*.4)cut=m.index+1;if(cut<0){cut=rest.lastIndexOf(' ',max);if(cut<1)cut=rest.indexOf(' ',max);if(cut<1)break;}chunks.push(rest.slice(0,cut).trim());rest=rest.slice(cut).trim();}if(rest)chunks.push(rest);return chunks;}
 function preferredVoice(voices,lang,pref,offline=false){const vs=voices.filter(v=>typeof v.lang==='string'&&v.lang.toLowerCase().split(/[-_]/)[0]===lang.toLowerCase().split('-')[0]&&(!offline||v.localService===true));const rank=v=>(v.lang.toLowerCase().replace('_','-')===lang.toLowerCase()?20:0)+(/natural|premium|enhanced|neural/i.test(v.name)?6:0)+(/google/i.test(v.name)?3:0)+(v.localService?2:0)+(v.default?1:0);return vs.find(v=>v.voiceURI===pref)||vs.slice().sort((a,b)=>rank(b)-rank(a))[0];}
 // Indices sur les différences écrites, jamais des diagnostics de sons effectivement produits.
 function pronunciationHint(change){if(change?.type!=='different')return '';const a=change.expected,b=change.heard;if(!a||!b)return '';const fold=x=>x.normalize('NFD').replace(/\p{M}/gu,'');if(fold(a)===fold(b)&&a!==b)return 'Vérifiez l’accent écrit du mot modèle. La transcription seule ne mesure pas l’accent tonique.';const single=x=>x.replace(/([bcdfghjklmnpqrstvwxyz])\1+/g,'$1');if(a!==b&&single(a)===single(b))return 'Écoutez la durée de la consonne : en italien, une consonne double est généralement plus longue. Comparez les deux mots.';if(a.startsWith('h')&&a.slice(1)===b||b.startsWith('h')&&b.slice(1)===a)return 'Le h de ces formes italiennes est muet. La différence peut relever de la transcription et non de votre prononciation.';return '';}
 const echoDuration=model=>Math.max(4000,Math.min(12000,2000+words(model).length*850));
 function correction(changes){return changes.map(x=>x.type==='missing'?`Mot manquant : ${x.expected}.`:x.type==='extra'?`Mot en trop : ${x.heard}.`:`J’ai compris ${x.heard}, au lieu de ${x.expected}.`).join(' ');}
 function command(s){const t=normalize(s).normalize('NFD').replace(/\p{M}/gu,'');return ({'repete':'repeat','repeter':'repeat','plus lentement':'slow','suivant':'next','pause':'pause','pausa':'pause','comando pausa':'pause','comando ripeti':'repeat','comando piu lentamente':'slow','comando avanti':'next'})[t]||null;}
 // Long advanced responses need time beyond the initial nine seconds.
 const responseWindow=model=>Math.min(30000,Math.max(9000,3000+words(model).length*650));
 const verdict=n=>n>=90?'pass':n>=70?'near':'low';
 const api={normalize,score,correction,command,verdict,integerIt,uncertain,feedbackWarning,responseWindow,alternatives,ambiguous,speechChunks,preferredVoice,pronunciationHint,echoDuration};global.ItaliaVoiceCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
