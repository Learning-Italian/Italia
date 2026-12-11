#!/usr/bin/env python3
"""Banc CTC contrastif expérimental. Aucun score de prononciation d'un élève."""
import argparse, json, math, subprocess, tempfile, time, wave
from pathlib import Path
import numpy as np
import torch
from transformers import AutoModelForCTC, Wav2Vec2Processor

MODEL='Cnam-LMSSC/wav2vec2-italian-phonemizer'
REV='9373b68cac253d695196049f8df3f2985f3db4ae'
# Formes candidates simplifiées; variantes de notation des géminées.
# Corpus synthétique, pas une annotation humaine.
PAIRS=[
 ('fato',['fato','faːto'],'fatto',['fatto','fatːo']),
 ('pala',['pala','paːla'],'palla',['palla','palːa']),
 ('nono',['nono','noːno','nɔno','nɔːno'],'nonno',['nonno','nonːo','nɔnno','nɔnːo']),
 ('caro',['karo','kaːro','kaɾo','kaːɾo'],'carro',['karro','karːo']),
 ('copia',['kɔpja','kɔːpja','kopja','koːpja'],'coppia',['kɔppja','kɔpːja','koppja','kopːja']),
]
def distance(a,b):
 row=list(range(len(b)+1))
 for i,x in enumerate(a,1):
  nxt=[i]
  for j,y in enumerate(b,1): nxt.append(min(row[j]+1,nxt[-1]+1,row[j-1]+(x!=y)))
  row=nxt
 return row[-1]
def audio(path):
 with wave.open(str(path),'rb') as f:
  if (f.getnchannels(),f.getframerate(),f.getsampwidth())!=(1,16000,2):
   raise ValueError('format audio non conforme')
  x=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype(np.float32)/32768
 if not .15<=len(x)/16000<=12 or np.sqrt(np.mean(x*x))<.003 or np.mean(np.abs(x)>=.99)>.05:
  raise ValueError('signal inexploitable')
 return x
class Contrast:
 def __init__(self):
  torch.set_num_threads(2)
  self.p=Wav2Vec2Processor.from_pretrained(MODEL,revision=REV,trust_remote_code=False)
  self.m=AutoModelForCTC.from_pretrained(MODEL,revision=REV,use_safetensors=True,trust_remote_code=False).eval()
  self.blank=self.m.config.pad_token_id
  if self.blank!=self.p.tokenizer.pad_token_id: raise ValueError('CTC blank incohérent')
 def infer(self,x):
  start=time.monotonic()
  with torch.inference_mode():
   logits=self.m(**self.p(x,sampling_rate=16000,return_tensors='pt')).logits
   if not torch.isfinite(logits).all(): raise ValueError('logits non finis')
   greedy=self.p.batch_decode(logits.argmax(-1))[0].strip()
   logp=logits.log_softmax(-1).transpose(0,1).contiguous()
  return greedy,logp,time.monotonic()-start
 def cost(self,logp,forms):
  costs=[]
  for form in forms:
   ids=self.p.tokenizer(form,add_special_tokens=False).input_ids
   if not ids or any(i in (self.blank,self.p.tokenizer.unk_token_id) for i in ids):
    raise ValueError('candidat hors vocabulaire: '+form)
   loss=torch.nn.functional.ctc_loss(logp,torch.tensor(ids,dtype=torch.long),torch.tensor([logp.shape[0]]),torch.tensor([len(ids)]),blank=self.blank,reduction='sum')
   val=float(loss)
   if math.isfinite(val): costs.append(val)
  if not costs: raise ValueError('alignement CTC impossible')
  return min(costs)
 def compare(self,x,forms_a,forms_b):
  greedy,logp,seconds=self.infer(x)
  a,b=self.cost(logp,forms_a),self.cost(logp,forms_b)
  da=min(distance(greedy,f) for f in forms_a)
  db=min(distance(greedy,f) for f in forms_b)
  # A tie remains a tie. Never transform a margin into a percentage.
  return dict(greedy=greedy,greedy_choice='a' if da<db else 'b' if db<da else 'tie',
              ctc_choice='a' if a<b else 'b' if b<a else 'tie',
              ctc_cost_a=round(a,4),ctc_cost_b=round(b,4),
              margin=round(abs(a-b),4),seconds=round(seconds,4))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--output',type=Path,required=True);ap.add_argument('--carrier',action='store_true');args=ap.parse_args()
 engine=Contrast();rows=[]
 with tempfile.TemporaryDirectory() as d:
  d=Path(d)
  for a,fa,b,fb in PAIRS:
   for label,word in [('a',a),('b',b)]:
    for rate in (130,175):
     utterance='Dico '+word+' adesso.' if args.carrier else word
     subprocess.run(['espeak-ng','-v','it','-s',str(rate),'-w',str(d/'src.wav'),utterance],check=True)
     subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(d/'src.wav'),'-ac','1','-ar','16000','-c:a','pcm_s16le',str(d/'audio.wav')],check=True)
     def candidates(forms):
      if not args.carrier: return forms
      return [prefix+' '+f+' '+suffix for prefix in ('diko','diːko','d̪iko','d̪iːko') for f in forms for suffix in ('adɛsːo','adɛsso','adesːo','adesso')]
     row=engine.compare(audio(d/'audio.wav'),candidates(fa),candidates(fb))
     row['no_feedback_reason']='no_human_calibration' if row['greedy'] else 'empty_decoding'
     row.update(pair=[a,b],word=word,expected=label,rate=rate)
     rows.append(row)
 # Silence must be refused before inference; no learner feedback is generated.
 summary=dict(samples=len(rows),greedy_matches=sum(r['greedy_choice']==r['expected'] for r in rows),
              ctc_matches=sum(r['ctc_choice']==r['expected'] for r in rows))
 report=dict(model=MODEL,revision=REV,synthetic_only=True,pedagogical_validation=False,android_validation=False,carrier_sentence=args.carrier,summary=summary,rows=rows)
 args.output.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
 print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=='__main__': main()
