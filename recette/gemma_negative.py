#!/usr/bin/env python3
"""Frozen GEMMA model: same-form repeated human takes, genuine opposite-form pairs.
Corpus already used in development, so this is a stress test, not independent validation."""
import hashlib,json,itertools
from pathlib import Path
import numpy as np
from gemma_classes import collect_all,vec
MODEL_SHA='e44a02e639337fa180f325f6edc31a99d78289abe5dd4851a5cdda0fedc859d8'
def main():
 raw=Path('prototype-gemma/models.json').read_bytes()
 assert hashlib.sha256(raw).hexdigest()==MODEL_SHA
 models=json.loads(raw)['models']
 waves,tables=collect_all()
 groups={};skipped=0
 for table in tables.values():
  for r in table:
   c=r['Phoneme'].strip().upper();f=r['Form'].strip().upper()
   if c not in models or f not in ('S','G','D'):continue
   n=r['FileName'].strip().upper()
   if n not in waves:skipped+=1;continue
   try:x=vec(waves[n])
   except (ValueError,RuntimeError,IndexError):skipped+=1;continue
   k=(c,r['Vowel'].strip().upper(),r['Speaker'].strip().upper(),int(f!='S'))
   groups.setdefault(k,[]).append((r['Repetition'].strip(),x))
 def decision(c,a,b):
  m=models[c];p=float(1/(1+np.exp(-np.dot(b-a,m['weights']))))
  return 'second' if p>=m['threshold'] else 'first' if p<=1-m['threshold'] else 'abstain'
 result={}
 for c in sorted(models):
  stat={'same_form_pairs':0,'spurious_contrasts':0,'same_form_abstain':0,'same_exact_audio_pairs':0,'same_exact_audio_errors':0}
  for k,group in groups.items():
   if k[0]!=c:continue
   for _,a in group:
    stat['same_exact_audio_pairs']+=1
    stat['same_exact_audio_errors']+=decision(c,a,a)!='abstain'
   for (_,a),(_,b) in itertools.combinations(group,2):
    stat['same_form_pairs']+=1
    stat['spurious_contrasts']+=decision(c,a,b)!='abstain'
    stat['same_form_abstain']+=decision(c,a,b)=='abstain'
  stat['spurious_rate']=stat['spurious_contrasts']/stat['same_form_pairs']
  result[c]=stat
 total={k:sum(s[k] for s in result.values()) for k in ('same_form_pairs','spurious_contrasts','same_form_abstain','same_exact_audio_pairs','same_exact_audio_errors')}
 total['spurious_rate']=total['spurious_contrasts']/total['same_form_pairs']
 report={'model_sha256':MODEL_SHA,'independent':False,'human_native_repetitions':True,'learner_validation':False,'excluded_recordings':skipped,'total':total,'by_consonant':result,'interpretation':'A detected contrast between two repetitions of the same form is potentially spurious; true acoustic labels not independently annotated. Abstention is not proof of error detection.'}
 Path('rapport-gemma-negatifs.json').write_text(json.dumps(report,indent=2))
 print(json.dumps(report,indent=2),flush=True)
 assert total['same_exact_audio_errors']==0
 # Conservative exploratory safety gate, not a production certification.
 assert total['spurious_rate']<.05,'Spurious contrast gate not met: do not grade learner pairs'
if __name__=='__main__':main()
