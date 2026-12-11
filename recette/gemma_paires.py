#!/usr/bin/env python3
"""Exploratory paired contrast: same native speaker, vowel, consonant, repetition.
Uses raw audio features; speaker-disjoint cross-validation. No individual-word verdict.
A pair can demonstrate a contrast without proving either utterance correct."""
import json, math, hashlib, csv, io, re, statistics
from pathlib import Path
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from gemma_acoustique import collect, NAME, features
PIN='a877986a07936836741394e18744337d486a8b04e5cd8691f057bf5020e2b8c6'
def model():
 return make_pipeline(StandardScaler(with_mean=False),LogisticRegression(C=.25,fit_intercept=False,max_iter=1000,random_state=0))
def train(rows):
 x=[];y=[]
 for r in rows:
  d=r['diff']
  x.extend([d,-d]);y.extend([1,0])
 return model().fit(x,y)
def evaluate(rows):
 result=[]
 for sp in sorted({r['speaker'] for r in rows}):
  for c in sorted({r['consonant'] for r in rows}):
   tr=[r for r in rows if r['speaker']!=sp and r['consonant']==c and r['diff'] is not None]
   te=[r for r in rows if r['speaker']==sp and r['consonant']==c]
   # Threshold selected on inner held-out speakers, never on outer speaker.
   inner=[]
   for val in sorted({r['speaker'] for r in tr}):
    m=train([r for r in tr if r['speaker']!=val])
    v=[r for r in tr if r['speaker']==val]
    inner.extend(float(m.predict_proba([r['diff']])[0,1]) for r in v)
   def metric(th):
    good=sum(p>=th for p in inner)/len(inner)
    bad=sum(p<=1-th for p in inner)/len(inner)
    return (bad<.05,good,-bad,th)
   threshold=max((.55,.60,.65,.70,.75,.80,.85,.90,.95),key=metric)
   m=train(tr)
   for r in te:
    out={k:v for k,v in r.items() if k!='diff'}
    if r['diff'] is None:
     out.update(status='abstain',reason='invalid_audio')
    else:
     # Alternating order is intentional: no always-second default.
     double_second=(int(r['repetition'])+ord(r['vowel'])+ord(c)+int(sp[-1]))%2==0
     d=r['diff'] if double_second else -r['diff']
     p=float(m.predict_proba([d])[0,1])
     pred='second' if p>=threshold else 'first' if p<=1-threshold else None
     expected='second' if double_second else 'first'
     out.update(status='correct' if pred==expected else 'abstain' if pred is None else 'wrong',expected_order=expected,predicted_order=pred,threshold=threshold)
    result.append(out)
 return result
def summary(rows):
 n=len(rows)
 return dict(total=n,**{k:sum(r['status']==k for r in rows) for k in ('correct','wrong','abstain')},correct_all=sum(r['status']=='correct' for r in rows)/n,wrong_all=sum(r['status']=='wrong' for r in rows)/n)
def main():
 samples,measurements,hashes=collect()
 assert hashes.get('GEMMA-v1-download-all.zip')==PIN,'Unexpected GEMMA data revision'
 pairs={}
 for name,raw in sorted(samples.items()):
  v,c,d,rep,sp=NAME.fullmatch(name).groups()
  k=(v,c,rep,sp)
  group=pairs.setdefault(k,{})
  try:
   # Use original energy/duration features only, avoiding noisy high-dimensional envelope.
   f=features(raw)
   group[int(bool(d))]=np.concatenate([f[:17],f[-12:]])
  except (ValueError,RuntimeError):group[int(bool(d))]=None
 assert len(pairs)==324 and all(set(p)=={0,1} for p in pairs.values()),'Incomplete native corpus'
 rows=[]
 for (v,c,rep,sp),p in sorted(pairs.items()):
  rows.append(dict(vowel=v,consonant=c,repetition=rep,speaker=sp,diff=p[1]-p[0] if all(x is not None for x in p.values()) else None))
 out=evaluate(rows);s=summary(out)
 # Inspect actual scientific duration data headers for a separate, manual-label baseline.
 headers=[]
 for name,raw in measurements:
  try:
   txt=raw.decode('utf-8-sig')
  except UnicodeDecodeError:txt=raw.decode('latin1')
  lines=[x for x in txt.splitlines() if x.strip()][:3]
  headers.append({'name':name,'first_lines':lines})
 report=dict(dataset='GEMMA',source_sha256=hashes,method='paired within-speaker raw-acoustic differences, nested leave-one-speaker-out',native_only=True,learner_validation=False,android_validation=False,absolute_pronunciation_validated=False,summary=s,by_consonant={c:summary([r for r in out if r['consonant']==c]) for c in sorted({r['consonant'] for r in out})},measurement_headers=headers,rows=out)
 Path('resultat-gemma-paires.json').write_text(json.dumps(report,ensure_ascii=False,indent=2,allow_nan=False))
 print(json.dumps({k:v for k,v in report.items() if k!='rows'},ensure_ascii=False,indent=2))
 assert s['correct_all']>=.90 and s['wrong_all']<.05,'Paired native threshold not met'
if __name__=='__main__':main()
