#!/usr/bin/env python3
"""Actual Chromium MediaRecorder with artificial microphone input, not a physical device."""
import functools,hashlib,http.server,json,math,struct,tempfile,threading,wave
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path('prototype-gemma').resolve()
HASH='e44a02e639337fa180f325f6edc31a99d78289abe5dd4851a5cdda0fedc859d8'
def main():
 assert hashlib.sha256((ROOT/'models.json').read_bytes()).hexdigest()==HASH
 assert (ROOT/'ITALIA_29.8_Test_local.html').is_file()
 report={'model_sha256':HASH,'physical_android_validated':False,'learner_validation':False,'fake_microphone':True,'tests':{}}
 with tempfile.TemporaryDirectory() as d:
  p=Path(d)/'fake.wav'
  # Synthetic acoustic signal. It tests recording and signal handling only.
  with wave.open(str(p),'wb') as w:
   w.setparams((1,2,48000,0,'NONE','not compressed'))
   samples=[]
   for i in range(3*48000):
    t=i/48000;env=.2 if (.25<t<.7 or .95<t<1.4) else .002
    samples.append(int(32767*env*(.7*math.sin(2*math.pi*140*t)+.3*math.sin(2*math.pi*700*t))))
   w.writeframes(struct.pack('<'+'h'*len(samples),*samples))
  server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
  th=threading.Thread(target=server.serve_forever,daemon=True);th.start()
  base=f'http://127.0.0.1:{server.server_port}'
  try:
   with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+str(p)])
    for width,height in [(393,852),(1024,600)]:
     key=f'{width}x{height}'
     ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,permissions=['microphone'])
     requests=[];errors=[]
     ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else (requests.append(r.request.url),r.abort()))
     page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
     page.goto(base+'/ITALIA_29.8_Test_local.html')
     assert page.locator('#first').is_disabled()
     page.locator('#consent').check()
     assert page.locator('#first').is_enabled()
     page.locator('#first').click()
     page.wait_for_function("document.querySelector('#status').textContent.includes('Premier mot enregistré')",timeout=12000)
     assert page.locator('#second').is_enabled()
     page.locator('#second').click()
     page.wait_for_function("document.querySelector('#status').textContent.includes('Analyse terminée')",timeout=12000)
     assert page.locator('#result').inner_text().strip()
     page.locator('#report').click()
     page.wait_for_function("document.querySelector('#diagnostic').textContent.includes('pair_analyzed')")
     diag=json.loads(page.locator('#diagnostic').inner_text())
     assert diag['learnerValidation'] is False
     assert any(x['event']=='pair_analyzed' for x in diag['events'])
     assert page.locator('#second').is_disabled()
     page.locator('#first').click()
     page.wait_for_function("document.querySelector('#status').textContent.includes('Dis maintenant')")
     page.locator('#reset').click()
     assert page.locator('#second').is_disabled()
     assert page.locator('#result').inner_text()==''
     page.locator('#consent').uncheck()
     assert page.locator('#first').is_disabled()
     assert not errors,errors
     assert not requests,requests
     assert page.evaluate('() => localStorage.length')==0
     report['tests'][key]={'capture_decode_inference':True,'reset':True,'consent_gate':True,'no_external_requests':True,'no_local_storage':True}
     ctx.close()
    browser.close()
  finally:server.shutdown();server.server_close();th.join()
 Path('rapport-prototype-browser.json').write_text(json.dumps(report,indent=2))
 print(json.dumps(report,indent=2))
if __name__=='__main__':main()
