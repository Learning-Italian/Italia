#!/usr/bin/env python3
"""Frozen development model export and numerical cross-language parity.
No certification, no grading, no user audio redistribution."""
import json, tempfile, subprocess, hashlib
from pathlib import Path
import numpy as np
from gemma_classes import collect_all, vec
from gemma_pair_parity import samples10k
from gemma_paires import PIN,train
KEEP={'B','D','G','K','P','T','CH','DZ','JH','F','V','R','N'}
def main():
 waves,tables=collect_all();groups={}
 for table in tables.values():
  for r in table:
   c=r['Phoneme'].strip().upper();form=r['Form'].strip().upper()
   if c not in KEEP or form not in ('S','G','D'):continue
   name=r['FileName'].strip().upper()
   k=(r['Vowel'].strip().upper(),c,r['Repetition'].strip().upper(),r['Speaker'].strip().upper())
   lab=int(form!='S');g=groups.setdefault(k,{})
   assert lab not in g
   g[lab]=name
 rows=[]
 for (v,c,rep,sp),g in sorted(groups.items()):
  assert set(g)=={0,1}
  if not all(n in waves for n in g.values()):continue
  try:d=vec(waves[g[1]])-vec(waves[g[0]])
  except (ValueError,RuntimeError,IndexError):continue
  rows.append(dict(vowel=v,consonant=c,repetition=rep,speaker=sp,diff=d,a=g[0],b=g[1]))
 def threshold(ps):
  def key(th):
   good=sum(p>=th for p in ps)/len(ps);bad=sum(p<=1-th for p in ps)/len(ps)
   return bad<.05,good,-bad,th
  return max((.55,.60,.65,.70,.75,.80,.85,.90,.95),key=key)
 def export(m,th):
  return dict(weights=(m.named_steps['logisticregression'].coef_[0]/m.named_steps['standardscaler'].scale_).tolist(),threshold=th)
 models={};cases=[]
 with tempfile.TemporaryDirectory() as d:
  root=Path(d)
  for c in sorted(KEEP):
   rr=[r for r in rows if r['consonant']==c]
   assert len(rr)>=40
   inner=[]
   for sp in sorted({r['speaker'] for r in rr}):
    tr=[r for r in rr if r['speaker']!=sp];te=[r for r in rr if r['speaker']==sp]
    ps=[]
    for val in sorted({r['speaker'] for r in tr}):
     sub=[r for r in tr if r['speaker']!=val];m=train(sub)
     ps.extend(float(m.predict_proba([r['diff']])[0,1]) for r in tr if r['speaker']==val)
    th=threshold(ps);m=train(tr);w=export(m,th)
    for r in te:
     p=float(m.predict_proba([r['diff']])[0,1]);inner.append(p)
     cases.append(dict(a=r['a']+'.f64',b=r['b']+'.f64',model=w,p=p,decision='second' if p>=th else 'first' if p<=1-th else 'abstain'))
     for name in (r['a'],r['b']):
      dest=root/(name+'.f64')
      if not dest.exists():samples10k(waves[name]).astype('<f8').tofile(dest)
   models[c]=export(train(rr),threshold(inner))
  (root/'cases.json').write_text(json.dumps(cases))
  p=subprocess.run(['node',str(Path(__file__).with_name('gemma_full_parity.cjs')),str(root)],check=True,capture_output=True,text=True)
  result=json.loads(p.stdout)
  assert result['cases']==len(cases) and result['mismatches']==0 and result['max_probability_delta']<1e-7
  result.update(native_development_only=True,learner_validation=False,android_validation=False,classes=sorted(models),dataset_sha256=PIN)
  output=Path('prototype-gemma');output.mkdir(exist_ok=True)
  model_json=json.dumps({'schema':1,'model_status':'research_only','models':models},separators=(',',':'),allow_nan=False)
  (output/'models.json').write_text(model_json)
  result['model_sha256']=hashlib.sha256(model_json.encode()).hexdigest()
  (output/'rapport.json').write_text(json.dumps(result,indent=2))
  template=Path(__file__).with_name('gemma_lab.html').read_text()
  js=Path(__file__).with_name('gemma_full_core.cjs').read_text()
  html=template.replace('/*__CORE__*/',js).replace('/*__MODELS__*/',model_json)
  assert '/*__CORE__*/' not in html and '/*__MODELS__*/' not in html
  (output/'ITALIA_29.8_Test_local.html').write_text(html,encoding='utf-8')
  print(json.dumps(result,indent=2))
if __name__=='__main__':main()
