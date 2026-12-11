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
