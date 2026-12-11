#!/usr/bin/env python3
"""Build a self-contained first lesson from the verified audio bank."""
import base64,hashlib,json,subprocess
from pathlib import Path
src=Path('giulia-voix-pilote')
report=json.loads((src/'rapport.json').read_text())
lesson=json.loads((src/'lesson.json').read_text())
assert len(report['clips'])==124 and len(lesson['items'])==32
audio={}
for c in report['clips']:
 p=src/(c['id']+'.wav')
 assert hashlib.sha256(p.read_bytes()).hexdigest()==c['sha256']
 raw=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(p),'-c:a','libmp3lame','-b:a','48k','-f','mp3','pipe:1'])
 assert len(raw)>1000
 audio[c['id']]={'language':c['language'],'text':c['text'],'src':'data:audio/mpeg;base64,'+base64.b64encode(raw).decode()}
for item in lesson['items']:
 for field in ('speech','hint','model'):
  for part in item.get(field,[]):
   a=audio[part['clip_id']]
   assert a['language']==part['lang'][:2] and a['text']==part['text']
def safe(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
template=Path('recette/italia-ce-soir.html').read_text()
assert template.count('/*LESSON_DATA*/')==1 and template.count('/*AUDIO_DATA*/')==1
page=template.replace('/*LESSON_DATA*/',safe(lesson)).replace('/*AUDIO_DATA*/',safe(audio))
out=Path('italia-premiere-lecon.html');out.write_text(page)
print('DELIVERY',out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest(),len(audio),len(lesson['items']),flush=True)
