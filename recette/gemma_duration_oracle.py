#!/usr/bin/env python3
"""Diagnostic upper-bound experiment using researchers’ annotated durations.
Nested speaker-disjoint development, not independent learner validation.
Frozen thresholds and full denominators incl. abstention."""
import json,itertools
from pathlib import Path
import numpy as np
from gemma_classes import collect_all,measure
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
KEEP={'B','D','G','K','P','T','CH','DZ','JH','TS','F','V','R','L','N','M'}
def main():
 waves,tables=collect_all();groups={};missing=0
 for cls,table in tables.items():
  for r in table:
   c=r['Phoneme'].strip().upper();f=r['Form'].strip().upper()
   if c not in KEEP or f not in ('S','G','D'):continue
   n=r['FileName'].strip().upper();x=None
   try:
    x=measure(r,cls)
   except (ValueError,RuntimeError,IndexError,KeyError,TypeError):pass
   missing+=x is None
   groups.setdefault((c,r['Vowel'].strip().upper(),r['Speaker'].strip().upper()),[]).append((int(f!='S'),r['Repetition'].strip(),x))
 rows=[]
 for (c,v,sp),group in sorted(groups.items()):
  for (la,ra,a),(lb,rb,b) in itertools.combinations(group,2):
   # Same-form repetitions and matched opposite-form repetitions only.
   if la!=lb and ra!=rb:continue
   y=lb-la
   rows.append((c,sp,y,None if a is None or b is None else b-a))
 def features(d):return np.r_[d,np.abs(d)]
 def fit(rows):
  x=[];y=[]
  for _,_,label,d in rows:
   if d is None:continue
   x.extend([features(d),features(-d)]);y.extend([label,-label])
  return make_pipeline(StandardScaler(),LogisticRegression(C=.25,max_iter=1500,random_state=0,class_weight='balanced')).fit(x,y)
 def preds(m,rr):
  ok=[r for r in rr if r[3] is not None]
  if not ok:return [(r[2],None) for r in rr]
  p=m.predict_proba([features(r[3]) for r in ok])
  # Symmetrize model, so reversing the order cannot change same-form decision.
  q=m.predict_proba([features(-r[3]) for r in ok])[:,::-1]
  assert list(m.classes_)==[-1,0,1]
  pp=(p+q)/2
  it=iter(pp)
  return [(r[2],next(it) if r[3] is not None else None) for r in rr]
 def classify(p,th):
  if p is None:return None
  i=int(np.argmax(p))
  if p[i]<th:return None
  return i-1
 def stats(pairs,th):
  s={'same_total':0,'same_correct':0,'false_contrast':0,'different_total':0,'different_correct':0,'different_wrong':0,'different_as_same':0,'abstain':0}
  for y,p in pairs:
   d=classify(p,th)
   s['abstain']+=d is None
   if y==0:
    s['same_total']+=1;s['same_correct']+=d==0;s['false_contrast']+=d in (-1,1)
   else:
    s['different_total']+=1;s['different_correct']+=d==y;s['different_wrong']+=d==-y;s['different_as_same']+=d==0
  s['false_contrast_rate']=s['false_contrast']/s['same_total']
  s['different_correct_rate']=s['different_correct']/s['different_total']
  s['different_wrong_rate']=s['different_wrong']/s['different_total']
  return s
 by={};outer=[]
 for c in sorted(KEEP):
  rr=[r for r in rows if r[0]==c];sp=sorted({r[1] for r in rr})
  cp=[]
  for held in sp:
   tr=[r for r in rr if r[1]!=held];te=[r for r in rr if r[1]==held]
   inner=[]
   for val in sorted({r[1] for r in tr}):
    m=fit([r for r in tr if r[1]!=val]);inner.extend(preds(m,[r for r in tr if r[1]==val]))
   def key(th):
    s=stats(inner,th)
    return (s['false_contrast_rate']<.05 and s['different_wrong_rate']<.05,min(s['different_correct_rate'],s['same_correct']/s['same_total']),s['different_correct_rate'],-s['false_contrast_rate'],-th)
   th=max((.4,.45,.5,.55,.6,.65,.7,.75,.8,.85,.9,.95,.99),key=key)
   pairs=preds(fit(tr),te);cp.extend((y,classify(p,th)) for y,p in pairs)
  # Reconstruct deterministic one-hot decision representation for totals.
  dec=[(y,None if d is None else np.eye(3)[d+1]) for y,d in cp]
  by[c]=stats(dec,.5);outer.extend(dec)
 total=stats(outer,.5)
 report={'manual_annotations_only':True,'automatic_acoustic_inference':False,'native_development_only':True,'independent':False,'learner_validation':False,'missing_recordings':missing,'total':total,'by_consonant':by,'thresholds':'nested speaker-disjoint, no outer threshold tuning','gate_pass':total['different_correct_rate']>=.90 and total['false_contrast_rate']<.05 and total['different_wrong_rate']<.05}
 Path('rapport-gemma-durees-annotees.json').write_text(json.dumps(report,indent=2))
 print(json.dumps(report,indent=2),flush=True)
 print('ORACLE_DIAGNOSTIC_ONLY; not a production gate',flush=True)
if __name__=='__main__':main()
