#!/usr/bin/env python3
"""Development-only paired phonetic benchmark for all annotated GEMMA classes.
No learner grade. Native paired discrimination and manual segmentation baseline are separate."""
import csv, io, json, zipfile, re, hashlib, math
from pathlib import Path
import numpy as np
from gemma_acoustique import download, features, LIMIT
from gemma_paires import evaluate, summary, PIN
from scipy.io import wavfile
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
def collect_all():
 raw=download('https://data.mendeley.com/public-api/zip/dm5n5dzrp2/download/1')
 assert hashlib.sha256(raw).hexdigest()==PIN,'Dataset checksum mismatch'
 waves={};tables={};ambiguous=set();locations={}
 def walk(data,depth=0,parent=''):
  if depth>1:raise ValueError('Nested archive limit')
  with zipfile.ZipFile(io.BytesIO(data)) as z:
   assert sum(x.file_size for x in z.infolist())<=LIMIT
   for info in z.infolist():
    n=Path(info.filename).name
    if n.lower().endswith('.zip') and depth==0:walk(z.read(info),depth+1,parent+'/'+info.filename)
    elif re.fullmatch(r'[A-Za-z0-9]+\.wav',n,re.I):
     v=z.read(info)
     key=n.upper()
     locations.setdefault(key,[]).append(parent+'/'+info.filename)
     if key in waves and waves[key]!=v:ambiguous.add(key)
     else:waves[key]=v
    elif n in ('Stops.csv','Nasals.csv','Liquids.csv','Affricates.csv','Fricatives.csv'):
     tables[n]=list(csv.DictReader(io.StringIO(z.read(info).decode('utf-8-sig'))))
 walk(raw)
 assert len(tables)==5, sorted(tables)
 print('Ambiguous basenames excluded:',len(ambiguous),json.dumps({k:locations[k] for k in sorted(ambiguous)[:8]}),flush=True)
 for key in ambiguous:waves.pop(key,None)
 return waves,tables
def vec(raw):
 f=features(raw)
 # Generic acoustic profile: energy, timing, periodicity and band distribution.
 # Do not use the target spelling, speaker, gold durations or class as a feature.
 return f
def measure(row,cls):
 c=float(row['C1d'] if cls=='Stops.csv' else row['Cd'])
 v=float(row['V1d'])
 if not (math.isfinite(c) and math.isfinite(v) and c>0 and v>0):raise ValueError('Missing duration')
 return np.array([math.log(c),math.log(c/v)])
def main():
 waves,tables=collect_all()
 report={'dataset':'GEMMA','source_sha256':PIN,'native_only':True,'development_benchmark':True,'learner_validation':False,'android_validation':False,'classes':{}}
 out=Path('resultat-gemma-classes.json')
 def save():out.write_text(json.dumps(report,indent=2,ensure_ascii=False,allow_nan=False))
 for cls,table in sorted(tables.items()):
  unlabelled=[r for r in table if r.get('Form','').strip().upper() not in ('S','G','D')]
  table=[r for r in table if r.get('Form','').strip().upper() in ('S','G','D')]
  print('Rows without usable label:',cls,len(unlabelled),flush=True)
  forms=sorted({r['Form'].strip().upper() for r in table})
  print('Class',cls,'forms',forms,'rows',len(table),flush=True)
  assert len(forms)==2 and 'S' in forms and forms in (['G','S'],['D','S']),forms
  groups={};skipped=0
  for r in table:
   k=tuple(r[x].strip().upper() for x in ('Vowel','Phoneme','Repetition','Speaker'))
   label=int(r['Form'].strip().upper()!='S')
   group=groups.setdefault(k,{})
   if label in group:raise ValueError('Duplicate key '+str(k))
   name=r['FileName'].strip().upper()
   f=None;m=None
   try:m=measure(r,cls)
   except (ValueError,TypeError,KeyError):pass
   if name in waves:
    try:f=vec(waves[name])
    except (ValueError,RuntimeError,IndexError):pass
   group[label]=(f,m)
  rows=[];gold=[]
  for (v,c,rep,sp),g in sorted(groups.items()):
   if set(g)!={0,1}:skipped+=1;continue
   f0,m0=g[0];f1,m1=g[1]
   base=dict(vowel=v,consonant=c,repetition=rep,speaker=sp)
   rows.append(dict(**base,diff=f1-f0 if f0 is not None and f1 is not None else None))
   gold.append(dict(**base,diff=m1-m0 if m0 is not None and m1 is not None else None))
  # Reuse frozen speaker-disjoint protocol. The prior stop test used a reduced
  # feature subset; preserve it separately instead of choosing on outer scores.
  # evaluate() assumes single-character vowels and consonants in its order rule;
  # here a deterministic alternating order is encoded using a local implementation.
  def ev(items):
   result=[]
   for sp in sorted({r['speaker'] for r in items}):
    for c in sorted({r['consonant'] for r in items}):
     train=[r for r in items if r['speaker']!=sp and r['consonant']==c and r['diff'] is not None]
     test=[r for r in items if r['speaker']==sp and r['consonant']==c]
     if not test:continue
     def fit(rs):
      x=[];y=[]
      for r in rs:x.extend([r['diff'],-r['diff']]);y.extend([1,0])
      return make_pipeline(StandardScaler(with_mean=False),LogisticRegression(C=.25,fit_intercept=False,max_iter=1000,random_state=0)).fit(x,y)
     if len({r['speaker'] for r in train})<3 or len(train)<6:
      result.extend(dict(consonant=c,speaker=sp,status='abstain') for _ in test);continue
     inner=[]
     for val in sorted({r['speaker'] for r in train}):
      m=fit([r for r in train if r['speaker']!=val])
      inner.extend(float(m.predict_proba([r['diff']])[0,1]) for r in train if r['speaker']==val)
     def key(th):
      good=sum(p>=th for p in inner)/len(inner);bad=sum(p<=1-th for p in inner)/len(inner)
      return bad<.05,good,-bad,th
     th=max((.55,.60,.65,.70,.75,.80,.85,.90,.95),key=key)
     m=fit(train)
     for r in test:
      if r['diff'] is None:status='abstain'
      else:
       sign=1 if (sum(map(ord,r['vowel']+c+sp+r['repetition']))%2)==0 else -1
       p=float(m.predict_proba([sign*r['diff']])[0,1]);pred=1 if p>=th else -1 if p<=1-th else 0
       status='correct' if pred==sign else 'wrong' if pred else 'abstain'
      result.append(dict(consonant=c,speaker=sp,status=status))
   assert len(result)==len(items)
   return result
  a=ev(rows);b=ev(gold)
  report['classes'][cls]={'complete_pairs':len(rows),'unpaired_entries':skipped,'unlabelled_rows_excluded':len(unlabelled),'available_raw_pairs':sum(r['diff'] is not None for r in rows),'raw':summary(a),'manual_duration_baseline':summary(b),'by_consonant':{c:{'raw':summary([r for r in a if r['consonant']==c]),'manual_duration_baseline':summary([r for r in b if r['consonant']==c])} for c in sorted({r['consonant'] for r in a})}}
  save();print(json.dumps(report['classes'][cls],indent=2),flush=True)
 print(json.dumps(report,indent=2))
if __name__=='__main__':main()
