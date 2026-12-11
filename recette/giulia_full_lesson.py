#!/usr/bin/env python3
"""Build a research-only bilingual audio bank for the exact ITALIA 1.6.9 pilot.
No deployment and no grading. Original lesson content not rewritten."""
import hashlib,io,json,subprocess,wave,zipfile
from pathlib import Path
import numpy as np
import giulia_kokoro as k
EXPECTED='b06c61cb2c317f16e814f9fd123538fb561a23b4744c9df2286fe520be222462'
def main():
 archive=Path('ITALIA_1.6.9_Sources_et_tests.zip')
 assert hashlib.sha256(archive.read_bytes()).hexdigest()==EXPECTED
 with zipfile.ZipFile(archive) as z:
  core=z.read('pilot-core.js')
 Path('pilot-original.cjs').write_bytes(core)
 data=json.loads(subprocess.check_output(['node','-e',"const p=require('./pilot-original.cjs');console.log(JSON.stringify({items:p.items,blocks:p.blocks}));"]))
 # The six blocks and exact original text are retained.
 parts=[]
 for item in data['items']:
  for field in ('speech','hint','model'):
   for p in item.get(field,[]):
    assert p['lang'] in ('fr-FR','it-IT')
    parts.append(p)
 prompts=['À toi.','Je ne suis pas sûre d’avoir bien entendu. Réessayons, sans compter cet essai.','Bien, le texte reconnu correspond au modèle.','Très bien !','Réponse enregistrée.','Je répète la question.','Je répète plus lentement.','Attention à la forme du verbe. Essaie de te corriger.','Voici un modèle. Écoute, puis répète-le à voix haute, sans notation.','Le bilan est terminé.']
 parts.extend(dict(lang='fr-FR',text=x) for x in prompts)
 keys=sorted({(p['lang'][:2],p['text']) for p in parts})
 rows=[('clip-'+hashlib.sha256((lang+'\0'+text).encode()).hexdigest()[:24],lang,text) for lang,text in keys]
 assert len({r[0] for r in rows})==len(rows)
 # Use the verified research generator with explicit count parameter.
 k.ROWS=rows
 k.main(expected_count=len(rows))
 root=Path('giulia-voix-pilote')
 report=json.loads((root/'rapport.json').read_text())
 assert len(report['clips'])==len(keys)
 # Match speech-active RMS, limiting gain and peak; report actual results.
 for c in report['clips']:
  path=root/(c['id']+'.wav')
  with wave.open(str(path),'rb') as w:
   assert w.getframerate()==24000 and w.getnchannels()==1 and w.getsampwidth()==2
   x=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768
  rms=float(np.sqrt(np.mean(x*x)));peak=float(np.max(np.abs(x)))
  gain=min(.1/max(rms,1e-8),.9/max(peak,1e-8),2.5)
  y=np.clip(x*gain,-.9,.9)
  with wave.open(str(path),'wb') as w:
   w.setnchannels(1);w.setsampwidth(2);w.setframerate(24000);w.writeframes((y*32767).astype('<i2').tobytes())
  c.update(status='research',original_sha256=c['sha256'],sha256=hashlib.sha256(path.read_bytes()).hexdigest(),gain_db=round(20*np.log10(gain),2),normalized_rms=round(float(np.sqrt(np.mean(y*y))),5),normalized_peak=round(float(np.max(np.abs(y))),5))
  assert c['normalized_peak']<=.90001
 index={(c['language'],c['text']):c['id'] for c in report['clips']}
 for item in data['items']:
  for field in ('speech','hint','model'):
   for p in item.get(field,[]):
    p['clip_id']=index[(p['lang'][:2],p['text'])]
 report.update(source_archive_sha256=EXPECTED,lesson_core_sha256=hashlib.sha256(core).hexdigest(),lesson_items=len(data['items']),lesson_blocks=len(data['blocks']),estimated_lesson_minutes=sum(b[1] for b in data['blocks']),total_audio_seconds=round(sum(c['duration_s'] for c in report['clips']),2),approval='research_only',spoken_dynamic_score_included=False)
 (root/'rapport.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
 (root/'lesson.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
 print('FULL_LESSON_BANK',json.dumps({k:report[k] for k in ('lesson_items','lesson_blocks','estimated_lesson_minutes','total_audio_seconds','approval')},ensure_ascii=False),'clips',len(keys),flush=True)
if __name__=='__main__':main()
