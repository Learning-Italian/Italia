#!/usr/bin/env python3
"""Real browser playback of all lesson stages; accelerated media, simulated recognizer."""
import functools,http.server,json,threading,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path('giulia-voix-pilote').resolve()
def main():
 report=json.loads((ROOT/'rapport.json').read_text())
 assert len(report['clips'])==124
 for c in report['clips']:
  assert hashlib.sha256((ROOT/(c['id']+'.wav')).read_bytes()).hexdigest()==c['sha256']
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
 th=threading.Thread(target=server.serve_forever,daemon=True);th.start()
 base=f'http://127.0.0.1:{server.server_port}'
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch()
   ctx=browser.new_context(viewport={'width':393,'height':852},is_mobile=True,has_touch=True)
   unexpected=[];errors=[]
   ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else (unexpected.append(r.request.url),r.abort()))
   page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
   page.add_init_script("""(() => {
     window.labMedia = []; window.labRecognition = [];
     const NativeAudio=window.Audio;
     window.Audio=function(url){const a=new NativeAudio(url);a.playbackRate=8;a.addEventListener('ended',()=>window.labMedia.push({url,ended:true}),{once:true});return a;};
     class FakeRecognition {
       start(){window.labRecognition.push(this.lang);setTimeout(()=>{if(this.onresult){const r=[{transcript:'réponse simulée',confidence:0.99}];r.isFinal=true;this.onresult({resultIndex:0,results:[r]});}},10)}
       abort(){}
     }
     window.SpeechRecognition=FakeRecognition;window.webkitSpeechRecognition=FakeRecognition;
   })()""")
   page.goto(base+'/index.html');page.locator('#status').filter(has_text='Prêt').wait_for(timeout=15000)
   assert page.locator('#start').is_disabled()
   page.locator('#consent').check();page.locator('#start').click()
   page.locator('#status').filter(has_text='Répétition terminée').wait_for(timeout=240000)
   page.locator('#report').click();d=json.loads(page.locator('#diagnostic').inner_text())
   assert d['steps']==32 and len(d['events'])==23 and all(x['outcome']=='transcript_received' for x in d['events'])
   counts=page.evaluate("() => ({media:labMedia.length,recognition:labRecognition.length,italian:labRecognition.every(x=>x==='it-IT'),storage:localStorage.length})")
   assert counts['media']>100 and counts['recognition']==23 and counts['italian'] and counts['storage']==0,counts
   assert not unexpected and not errors,(unexpected,errors)
   out={'lesson_steps':32,'simulated_responses':23,'completed_real_audio_plays':counts['media'],'playback_rate':8,'actual_recognition':False,'physical_android_validated':False,'no_external_requests':True,'no_progress_saved':True,'learner_validation':False}
   print('REAL_MEDIA_REHEARSAL',json.dumps(out),flush=True)
   Path('rapport-giulia-browser.json').write_text(json.dumps(out,indent=2))
   browser.close()
 finally:server.shutdown();server.server_close();th.join()
if __name__=='__main__':main()
