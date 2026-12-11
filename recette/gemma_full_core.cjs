'use strict';
// Research only. No grading or writing learner progress. Inputs: mono samples at 10 kHz.
function features(x){
 if(!ArrayBuffer.isView(x)||x.length<1000||x.length>120000)throw Error('audio length');
 let mean=0;for(const z of x){if(!Number.isFinite(z))throw Error('nonfinite');mean+=z;}mean/=x.length;
 let rms=[],peak=0;
 for(let i=0;i+200<=x.length;i+=50){let ss=0;for(let j=i;j<i+200;j++){const v=x[j]-mean;ss+=v*v;}const e=Math.sqrt(ss/200);rms.push(e);peak=Math.max(peak,e);}
 if(peak<1e-4)throw Error('silence');
 let levels=rms.map(v=>v/peak);const active=levels.map((v,i)=>v>.10?i:-1).filter(i=>i>=0);
 if(active.length<8)throw Error('insufficient energy');levels=levels.slice(active[0],active.at(-1)+1);
 const n=levels.length;if(n<12)throw Error('insufficient span');
 function run(th){let bestStart=0,best=0,start=0,len=0,total=0;
 for(let i=0;i<n;i++){if(i>=n*.15&&i<=n*.85&&levels[i]<th){if(!len)start=i;len++;total++;if(len>best){best=len;bestStart=start;}}else len=0;}
 return {best,first:bestStart,last:bestStart+best,total};}
 const f=[n*.005];
 for(const th of [.08,.15,.25,.35]){const r=run(th);f.push(r.best*.005,r.best/n,r.total/n,r.best?(r.first+(r.best-1)/2)/n:.5);}
 function interp(curve,count){for(let j=0;j<count;j++){let p=j*(curve.length-1)/(count-1),i=Math.floor(p);f.push(curve[i]+(curve[Math.min(i+1,curve.length-1)]-curve[i])*(p-i));}}
 interp(levels,24);
 const curves=Array.from({length:5},()=>[]);
 const win=Array.from({length:200},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/199));
 const cos=Array.from({length:129},(_,k)=>Float64Array.from({length:200},(_,j)=>Math.cos(2*Math.PI*k*j/256)));
 const sin=Array.from({length:129},(_,k)=>Float64Array.from({length:200},(_,j)=>Math.sin(2*Math.PI*k*j/256)));
 for(let i=active[0];i<=active.at(-1);i++){
  const a=Float64Array.from({length:200},(_,j)=>(x[i*50+j]-mean)*win[j]);
  let e=0,best=-Infinity;for(let j=0;j<200;j++)e+=a[j]*a[j];
  for(let lag=22;lag<=100;lag++){let corr=0;for(let j=0;j<200-lag;j++)corr+=a[j]*a[j+lag];best=Math.max(best,corr);}
  curves[0].push(best/(e+1e-12));
  const bands=[0,0,0,0];
  for(let k=0;k<=128;k++){let re=0,im=0;for(let j=0;j<200;j++){re+=a[j]*cos[k][j];im+=a[j]*sin[k][j];}const hz=k*10000/256;bands[hz<500?0:hz<1500?1:hz<3000?2:3]+=re*re+im*im;}
  const sum=bands.reduce((a,b)=>a+b,0)+1e-12;bands.forEach((v,j)=>curves[j+1].push(v/sum));
 }
 for(const curve of curves)interp(curve,16);
 for(const th of [.15,.25,.35]){const r=run(th);if(r.best)f.push(r.best/Math.max(r.first,1),r.best/Math.max(n-r.last,1),r.first/n,r.last/n);else f.push(0,0,.5,.5);}
 return f;
}
function compare(a,b,model){
 const x=features(a),y=features(b);
 if(!model||!Array.isArray(model.weights)||model.weights.length!==x.length||!model.weights.every(Number.isFinite)||!Number.isFinite(model.threshold)||model.threshold<.5||model.threshold>=1)throw Error('invalid model');
 const logit=y.reduce((s,v,i)=>s+(v-x[i])*model.weights[i],0),p=1/(1+Math.exp(-logit));
 return {p,decision:p>=model.threshold?'second':p<=1-model.threshold?'first':'abstain',experimental:true,writeProgress:false};
}
if(typeof module!=='undefined')module.exports={features,compare};
if(typeof window!=='undefined')window.GemmaLab=Object.freeze({features,compare});
