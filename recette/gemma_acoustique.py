#!/usr/bin/env python3
"""Independent GEMMA human speech benchmark for stop consonants.
No learner evaluation, no automatic feedback, no product integration.
Di Benedetto and De Nardis, 2022, DOI 10.17632/dm5n5dzrp2.1, CC BY 4.0.
"""
import csv, hashlib, io, json, math, re, statistics, zipfile
from pathlib import Path
from urllib.request import Request, urlopen
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

BASE='https://data.mendeley.com/public-api/datasets/dm5n5dzrp2'
LIMIT=350*1024*1024
NAME=re.compile(r'^([AIU])([BDGPTK])(\2?)\1([123])([FM]S[123])\.wav$',re.I)
def download(url,limit=LIMIT):
 if not url.startswith('https://'): raise ValueError('HTTPS required')
 req=Request(url,headers={'User-Agent':'ITALIA-research-benchmark/1.0','Accept':'*/*'})
 with urlopen(req,timeout=60) as f:
  raw=f.read(limit+1)
 if len(raw)>limit: raise ValueError('Download too large')
 return raw
def metadata():
 # Public data endpoint, no token. No access-control bypass.
 errors=[]
 for url in (BASE+'?version=1',BASE+'/files?version=1'):
  try:
   obj=json.loads(download(url,20*1024*1024))
   if isinstance(obj,dict):
    if obj.get('version') not in (None,1,'1'): raise ValueError('Unexpected dataset version')
    files=obj.get('files',[])
   else: files=obj
   if isinstance(files,list) and files:return files
  except Exception as e: errors.append(type(e).__name__+': '+str(e))
 raise RuntimeError('No public GEMMA file manifest: '+str(errors))
def collect():
 # The publisher's public Download All archive, fixed to version 1.
 files=[]
 archive_url='https://data.mendeley.com/public-api/zip/dm5n5dzrp2/download/1'
 samples={}; measurements=[]; hashes={}
 def ingest(name,raw):
  name=Path(name).name
  m=NAME.fullmatch(name)
  if m:
   key=name.upper()
   if key in samples and samples[key]!=raw:raise ValueError('Duplicate WAV differs '+name)
   samples[key]=raw
  elif name.lower().endswith('.csv'):
   measurements.append((name,raw))
 def unpack(raw,depth=0):
  if depth>1:raise ValueError('Archive nesting limit')
  with zipfile.ZipFile(io.BytesIO(raw)) as z:
   if sum(x.file_size for x in z.infolist())>LIMIT:raise ValueError('Expanded archive too large')
   for info in z.infolist():
    n=Path(info.filename).name
    if NAME.fullmatch(n) or n.lower().endswith('.csv'): ingest(n,z.read(info))
    elif n.lower().endswith('.zip') and (depth==0):unpack(z.read(info),depth+1)
 raw=download(archive_url)
 hashes['GEMMA-v1-download-all.zip']=hashlib.sha256(raw).hexdigest()
 unpack(raw)
 for f in files:
  n=f.get('filename') or f.get('name') or ''
  if not (NAME.fullmatch(Path(n).name) or n.lower().endswith(('.zip','.csv'))):continue
  # Only public file metadata is used; signed URLs are not logged or committed.
  content=f.get('content_details') or {}
  url=content.get('download_url')
  if not url:raise ValueError('Missing public download URL '+n)
  raw=download(url)
  digest=hashlib.sha256(raw).hexdigest()
  if content.get('sha256_hash') and digest!=content['sha256_hash']:raise ValueError('Checksum mismatch '+n)
  hashes[n]=digest
  if n.lower().endswith('.zip'):unpack(raw)
  else:ingest(n,raw)
 if len(samples)<100:raise ValueError('Insufficient stop WAV data; observed '+str(len(samples)))
 return samples,measurements,hashes

def features(raw):
 rate,a=wavfile.read(io.BytesIO(raw))
 if a.ndim!=1:raise ValueError('Not mono')
 x=a.astype(np.float64)
 if np.issubdtype(a.dtype,np.integer):x/=max(abs(np.iinfo(a.dtype).min),np.iinfo(a.dtype).max)
 if rate!=10000:
  gcd=math.gcd(rate,10000);x=resample_poly(x,10000//gcd,rate//gcd)
 x=x-np.mean(x)
 if not np.all(np.isfinite(x)) or np.max(np.abs(x))<1e-4 or len(x)<1000:raise ValueError('Invalid audio')
 # RMS 20 ms frames, 5 ms hop. Find vowel-energy regions on either side of stop closure.
 frames=np.lib.stride_tricks.sliding_window_view(x,200)[::50]
 rms=np.sqrt(np.mean(frames**2,axis=1));peak=float(np.max(rms))
 levels=rms/peak
 active=np.flatnonzero(levels>.10)
 if len(active)<8:raise ValueError('Insufficient energy')
 lo,hi=int(active[0]),int(active[-1])+1
 levels=levels[lo:hi];n=len(levels)
 if n<12:raise ValueError('Insufficient voiced span')
 # Relative-energy and longest interior low-energy run. No target answer enters extraction.
 mid=np.arange(n);inside=(mid>=n*.15)&(mid<=n*.85)
 out=[n*.005]
 for threshold in (.08,.15,.25,.35):
  mask=(levels<threshold)&inside
  runs=np.split(np.flatnonzero(mask),np.where(np.diff(np.flatnonzero(mask))!=1)[0]+1)
  best=max(runs,key=len)
  out.extend([len(best)*.005,len(best)/n,float(np.mean(mask)),(float(np.mean(best))/n if len(best) else .5)])
 # Time-normalized envelope; speaker-disjoint model learns only within a known target consonant.
 out.extend(np.interp(np.linspace(0,n-1,24),np.arange(n),levels))
 return np.array(out)

def evaluate(samples):
 rows=[];bad=[]
 for name,raw in sorted(samples.items()):
  m=NAME.fullmatch(name)
  v,c,double,rep,speaker=m.groups()
  try: rows.append(dict(name=name,vowel=v,consonant=c,label=int(bool(double)),speaker=speaker,x=features(raw)))
  except Exception as e:bad.append({'name':name,'error':str(e)})
 speakers=sorted({r['speaker'] for r in rows})
 if len(speakers)!=6:raise ValueError('Not all six speakers available: '+str(speakers))
 results=[]
 # Leave-one-speaker-out: no recordings from held-out person in training.
 for sp in speakers:
  for c in sorted({r['consonant'] for r in rows}):
   train=[r for r in rows if r['speaker']!=sp and r['consonant']==c]
   test=[r for r in rows if r['speaker']==sp and r['consonant']==c]
   if len(train)<20 or len(test)<6 or len({r['label'] for r in train})!=2:raise ValueError('Incomplete grouped corpus')
   model=make_pipeline(StandardScaler(),LogisticRegression(C=1,max_iter=1000,random_state=0))
   model.fit([r['x'] for r in train],[r['label'] for r in train])
   probs=model.predict_proba([r['x'] for r in test])[:,1]
   for r,p in zip(test,probs):
    # Fixed experimental abstention thresholds, not calibrated for learners.
    pred=1 if p>=.8 else 0 if p<=.2 else None
    results.append(dict(name=r['name'],speaker=sp,consonant=c,expected=r['label'],prediction=pred,probability=float(p)))
 # Count all failed extractions as unassessed. Don't count abstentions as successes.
 n=len(samples);classified=[r for r in results if r['prediction'] is not None];correct=sum(r['prediction']==r['expected'] for r in classified)
 wrong=len(classified)-correct
 return dict(total=n,classified=len(classified),correct=correct,wrong=wrong,abstained=n-len(classified),coverage=len(classified)/n,correct_all=correct/n,wrong_all=wrong/n,failed_extractions=bad,rows=results)
def main():
 samples,measurements,hashes=collect()
 result=evaluate(samples)
 report=dict(dataset='GEMMA',doi='10.17632/dm5n5dzrp2.1',license='CC BY 4.0',source='https://data.mendeley.com/datasets/dm5n5dzrp2/1',source_sha256=hashes,measurement_csv=[n for n,_ in measurements],method='speaker-disjoint logistic classifier of energy-envelope stop closure features',native_read_speech_only=True,learner_validation=False,physical_android_validated=False,**result)
 Path('resultat-gemma.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
 print(json.dumps({k:v for k,v in report.items() if k!='rows'},indent=2))
 assert result['correct_all']>=.90 and result['wrong_all']<.05,'Native acoustic benchmark below proposed threshold'
if __name__=='__main__':main()
