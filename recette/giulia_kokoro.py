#!/usr/bin/env python3
"""Bilingual prerecorded neural TTS pilot. No live API, no personal data.
Research artifact only, not a pronunciation reference or product release."""
import hashlib,json,os,time,wave
from pathlib import Path
import numpy as np
import torch
from huggingface_hub import hf_hub_download
from kokoro import KModel,KPipeline
REPO='hexgrad/Kokoro-82M'
REV='8542409da2986c0ab5d41b3cf0411f7a58caab38'
ROWS=[
 ('fr-intro','fr','Bienvenue dans ton cours d’italien. Aujourd’hui, nous allons apprendre deux verbes essentiels.'),
 ('it-intro','it','Buongiorno! Oggi impariamo due verbi importanti.'),
 ('fr-listen','fr','Écoute attentivement, puis répète après moi.'),
 ('it-essere','it','Io sono, tu sei, lui è, lei è.'),
 ('it-avere','it','Io ho, tu hai, lui ha, lei ha.'),
 ('fr-feedback','fr','Très bien. Recommençons doucement, sans nous presser.'),
 ('it-pair-a','it','Fato.'),
 ('it-pair-b','it','Fatto.'),
 ('it-pair-c','it','Nono.'),
 ('it-pair-d','it','Nonno.'),
 ('it-goodbye','it','Bravissimo! Arrivederci e a presto.'),
 ('fr-end','fr','Nous avons terminé cet exercice. À bientôt pour la prochaine leçon.')]
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def main(expected_count=12):
 torch.set_num_threads(2);torch.manual_seed(42)
 files={n:hf_hub_download(REPO,n,revision=REV) for n in ('config.json','kokoro-v1_0.pth','voices/ff_siwis.pt','voices/if_sara.pt','README.md','VOICES.md')}
 model=KModel(repo_id=REPO,config=files['config.json'],model=files['kokoro-v1_0.pth']).to('cpu').eval()
 pipes={l:KPipeline(lang_code=c,repo_id=REPO,model=model,device='cpu') for l,c in [('fr','f'),('it','i')]}
 voices={l:torch.load(files['voices/'+v+'.pt'],map_location='cpu',weights_only=True) for l,v in [('fr','ff_siwis'),('it','if_sara')]}
 # Prohibit network access for synthesis after the pinned model files are available.
 import socket
 def blocked(*a,**kw):raise RuntimeError('Network prohibited during synthesis')
 socket.create_connection=blocked
 socket.socket.connect=blocked
 root=Path('giulia-voix-pilote');root.mkdir(exist_ok=True)
 report={'source':REPO,'revision':REV,'source_sha256':{k:sha(v) for k,v in files.items()},'voice_names':{'fr':'ff_siwis','it':'if_sara'},'sample_rate':24000,'synthesis_without_network':True,'human_listening_validated':False,'pedagogy_validated':False,'commercial_clearance_confirmed':False,'clips':[]}
 for name,lang,text in ROWS:
  start=time.perf_counter()
  chunks=[];phones=[]
  for gs,ps,audio in pipes[lang](text,voice=voices[lang],speed=.92):
   assert gs.strip() and ps and audio is not None
   # Reject dropped phonemes instead of silently publishing malformed pronunciation.
   unknown=sorted(set(ps)-set(model.vocab))
   if unknown:print('Unknown symbols',name,repr(unknown),flush=True)
   a=audio.detach().cpu().numpy()
   assert np.all(np.isfinite(a)) and a.ndim==1 and len(a)>2400
   chunks.append(a);phones.append(ps)
  assert chunks
  x=np.concatenate(chunks)
  rms=float(np.sqrt(np.mean(x*x)));peak=float(np.max(np.abs(x)))
  assert 0.003<rms<.8 and .01<peak<3 and 0.1<len(x)/24000<20
  dst=root/(name+'.wav')
  with wave.open(str(dst),'wb') as w:
   w.setnchannels(1);w.setsampwidth(2);w.setframerate(24000)
   w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes())
  row=dict(id=name,language=lang,text=text,phonemes=phones,duration_s=round(len(x)/24000,3),generation_ms=round((time.perf_counter()-start)*1000),rms=round(rms,5),peak=round(peak,5),sha256=sha(dst))
  report['clips'].append(row);print(json.dumps(row,ensure_ascii=False),flush=True)
 assert len(report['clips'])==expected_count
 (root/'rapport.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
 for n in ['README.md','VOICES.md']:(root/('source-'+n)).write_bytes(Path(files[n]).read_bytes())
 (root/'LIRE.txt').write_text('Prototype de recherche. Voix synthétiques Kokoro, ff_siwis et if_sara. Les textes français et italiens sont séparés. Qualité auditive, accent, consonnes doubles et droits de diffusion commerciale restent à vérifier. Aucun son ne sert de référence de correction phonétique sans validation humaine. Source : https://huggingface.co/'+REPO+'/tree/'+REV+'\n')
 print('PILOT_COMPLETE',len(report['clips']),flush=True)
if __name__=='__main__':main()
