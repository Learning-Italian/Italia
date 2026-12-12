'use strict';
(function(g){
function metrics(samples,rate){if(!samples.length||!Number.isFinite(rate)||rate<=0)throw Error('Audio vide');let sum=0,clip=0,peak=0;for(const x of samples){if(!Number.isFinite(x))throw Error('Audio invalide');sum+=x*x;peak=Math.max(peak,Math.abs(x));if(Math.abs(x)>=.99)clip++;}return {duration:samples.length/rate,rms:Math.sqrt(sum/samples.length),peak,clipped:clip/samples.length};}
function cues(raw){const a=raw?.mouthCues;if(!Array.isArray(a)||!a.length||a.length>20000)throw Error('Repères Rhubarb invalides');let end=0;return a.map(x=>{if(!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.start<end-.001||x.start<0||x.end<=x.start||x.end>600||!['A','B','C','D','E','F','G','H','X'].includes(x.value))throw Error('Repère invalide');end=x.end;return {start:x.start,end:x.end,pose:({A:'rest',B:'small',C:'small',D:'open',E:'round',F:'round',G:'small',H:'small',X:'rest'})[x.value]};});}
function poseAt(a,t){return a.find(x=>t>=x.start&&t<x.end)?.pose||'rest';}
function supported(env){return Boolean(env.secure&&env.gpu);}
const api={metrics,cues,poseAt,supported};if(typeof module!=='undefined')module.exports=api;else g.Italia29Plus=api;
})(globalThis);
