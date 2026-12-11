#!/usr/bin/env python3
"""Verify JavaScript port against Python on every held-out GEMMA native pair.
Development parity only; no learner, browser microphone or Android validation."""
import json, tempfile, subprocess, math, io
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from gemma_acoustique import collect, NAME, features
from gemma_paires import PIN, train
def samples10k(raw):
 rate,a=wavfile.read(io.BytesIO(raw))
 x=a.astype(np.float64)
 if np.issubdtype(a.dtype,np.integer):x/=max(abs(np.iinfo(a.dtype).min),np.iinfo(a.dtype).max)
 if rate!=10000:
  g=math.gcd(rate,10000);x=resample_poly(x,10000//g,rate//g)
 return x
def main():
 waves,_,hashes=collect()
 assert hashes['GEMMA-v1-download-all.zip']==PIN
 rows=[];groups={}
 for name,raw in sorted(waves.items()):
  v,c,d,rep,sp=NAME.fullmatch(name).groups()
  f=features(raw);g=groups.setdefault((v,c,rep,sp),{})
  g[int(bool(d))]=(name,np.concatenate([f[:17],f[-12:]]))
 for (v,c,rep,sp),g in sorted(groups.items()):
  assert set(g)=={0,1}
  rows.append(dict(vowel=v,consonant=c,repetition=rep,speaker=sp,diff=g[1][1]-g[0][1],a=g[0][0],b=g[1][0]))
 assert len(rows)==324
 cases=[]
 with tempfile.TemporaryDirectory() as d:
  root=Path(d)
  for n,b in waves.items():samples10k(b).astype('<f8').tofile(root/(n+'.f64'))
  for sp in sorted({r['speaker'] for r in rows}):
   for c in sorted({r['consonant'] for r in rows}):
    tr=[r for r in rows if r['speaker']!=sp and r['consonant']==c]
    te=[r for r in rows if r['speaker']==sp and r['consonant']==c]
    inner=[]
    for val in sorted({r['speaker'] for r in tr}):
     m=train([r for r in tr if r['speaker']!=val])
     inner.extend(float(m.predict_proba([r['diff']])[0,1]) for r in tr if r['speaker']==val)
    def metric(th):
     good=sum(p>=th for p in inner)/len(inner);bad=sum(p<=1-th for p in inner)/len(inner)
     return bad<.05,good,-bad,th
    th=max((.55,.60,.65,.70,.75,.80,.85,.90,.95),key=metric);m=train(tr)
    weights=(m.named_steps['logisticregression'].coef_[0]/m.named_steps['standardscaler'].scale_).tolist()
    for r in te:
     p=float(m.predict_proba([r['diff']])[0,1]);decision='second' if p>=th else 'first' if p<=1-th else 'abstain'
     cases.append(dict(a=r['a']+'.f64',b=r['b']+'.f64',model=dict(weights=weights,threshold=th),p=p,decision=decision))
  (root/'cases.json').write_text(json.dumps(cases))
  p=subprocess.run(['node',str(Path(__file__).with_name('gemma_pair_parity.cjs')),str(root)],check=True,capture_output=True,text=True)
  result=json.loads(p.stdout)
  result.update(native_development_only=True,learner_validation=False,android_validation=False,source_sha256=PIN)
  Path('resultat-gemma-parite.json').write_text(json.dumps(result,indent=2))
  print(json.dumps(result,indent=2))
  assert result['cases']==324 and result['mismatches']==0 and result['max_probability_delta']<1e-9
if __name__=='__main__':main()
