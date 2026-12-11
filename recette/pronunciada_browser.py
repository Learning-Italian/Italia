#!/usr/bin/env python3
"""Isolated browser feasibility. Native recordings and artificially changed references only.
No learner grading, no physical Android claim, no production deployment."""
import functools,hashlib,http.server,json,math,os,pathlib,re,shutil,subprocess,tempfile,threading,zipfile,statistics
import pyarrow.parquet as pq
from huggingface_hub import HfApi,hf_hub_download
from playwright.sync_api import sync_playwright
from pronunciada.core import phones_for
from pronunciada import uncertain_word as UW,word_lang as WL
from pronunciada.core import reference_from_target
REPO='kimitonatsu/pronunciada'
DATA='google/fleurs'
REV='8e74c3a7c16ffd851ceb9d50012daa64122d6734'
PIN='8005a6295f2365088f6d562f9f613992b0091b73'
HTML='''<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'"><title>ITALIA - isolated pronunciation test</title><h1>Acoustic test</h1><script src="pronunciada.js"></script><script src="lab.js"></script><script src="pronunciada-wasm-main.js"></script>'''
JS='''let scorer;window.runtimeReady=false;
var Module={locateFile:p=>p,onRuntimeInitialized:()=>{window.runtimeReady=true;}};
async function bytes(p){const r=await fetch(p);if(!r.ok)throw Error('Missing local asset');return new Uint8Array(await r.arrayBuffer());}
window.italiaPrepare=async()=>{const t=performance.now();const [m,b]=await Promise.all([bytes('models/model.onnx'),bytes('models/pronunciada-it.bin')]);scorer=createPronunciationScorer(Module,m,b);if(scorer.language!=='it')throw Error('Wrong language');return performance.now()-t;};
window.italiaAssess=async(id,target)=>{const a=new Float32Array((await bytes('audio/'+id+'.f32')).buffer);const rms=Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length);if(!a.length||rms<.003)return {status:'abstain_silence'};const t=performance.now();const r=await scorer.score(a,16000,JSON.stringify(target),.5);if(r.error||!Number.isFinite(r.prob)||!r.words?.length)throw Error(r.error||'Invalid evidence');return {status:'experimental',ms:performance.now()-t,prob:r.prob,words:r.words.map(w=>({prob:w.prob,omitted:w.omitted,phones:w.phones.map(p=>({ipa:p.ipa,prob:p.prob,start:p.start,end:p.end}))})),warnings:r.warnings||[]};};
'''
def target(text):
 t=phones_for(text,'it');ref=reference_from_target(t,'it')
 for w,u,o in zip(t['words'],UW.flags(ref),WL.oov_words(ref)):
  w['uncertain']=bool(u);w['oov']=bool(o)
 return t
def change(t):
 import copy
 d=copy.deepcopy(t)
 pairs={'p':'b','b':'p','t':'d','d':'t','k':'ɡ','ɡ':'k','f':'v','v':'f','m':'n','n':'m'}
 for wi,w in enumerate(d['words']):
  if w.get('uncertain') or w.get('oov') or w.get('alternatives'):continue
  pi=0
  for sy in w['syllables']:
   for p in sy['phones']:
    repl=pairs.get(p['ipa'])
    if repl and not p['nucleus'] and not p.get('length')=='long' and repl not in [a[0] for a in p.get('alts',[])]:
     old=p['ipa'];p['ipa']=repl;p['alts']=[]
     reference_from_target(d,'it')
     return d,wi,pi,old,repl
    pi+=1
 return None
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def main():
 report={'python_source_revision':PIN,'dataset_revision':REV,'physical_android_validated':False,'learner_validation':False,'production_enabled':False,'rows':[]}
 out=pathlib.Path('resultat-pronunciada-browser.json')
 def save():out.write_text(json.dumps(report,indent=2,ensure_ascii=False,allow_nan=False))
 with tempfile.TemporaryDirectory() as d:
  root=pathlib.Path(d);api=HfApi()
  rev='568fda17cd0064dc49fd4ded480e5dd7c002e3a0'
  assert re.fullmatch('[a-f0-9]{40}',rev)
  zpath=pathlib.Path(hf_hub_download(REPO,'browser/pronunciada-browser.zip',revision=rev))
  report['browser_bundle_revision']=rev;report['browser_bundle_sha256']=sha(zpath)
  assert report['browser_bundle_sha256']=='b096f9a2c54b58a880e90b74bf75db7d4f27e513a7391f87c6e2eff82cd6bfa8','Unexpected browser archive'
  with zipfile.ZipFile(zpath) as z:
   expected=['pronunciada.js','pronunciada-wasm-main.js','pronunciada-wasm-main.wasm','models/model.onnx','models/pronunciada-it.bin']
   for p in expected:
    matches=[i for i in z.infolist() if i.filename==p or i.filename.endswith('/'+p)]
    assert len(matches)==1,(p,len(matches))
    info=matches[0]
    assert info.file_size<150*1024*1024
    dest=root/p;dest.parent.mkdir(parents=True,exist_ok=True)
    with z.open(info) as src,dest.open('wb') as dst:shutil.copyfileobj(src,dst)
  report['asset_hashes']={p:sha(root/p) for p in expected}
  (root/'index.html').write_text(HTML);(root/'lab.js').write_text(JS)
  (root/'audio').mkdir()
  (root/'audio/silence.f32').write_bytes(bytes(64000))
  samples=[];seen=set()
  skip=12;count=100
  report['excluded_first_eligible']=skip;report['planned_samples']=count
  for name in sorted(api.list_repo_files(DATA,repo_type='dataset',revision=REV)):
   if not(name.startswith('it_it/test-') and name.endswith('.parquet')):continue
   f=hf_hub_download(DATA,name,repo_type='dataset',revision=REV)
   for batch in pq.ParquetFile(f).iter_batches(batch_size=16):
    for row in batch.to_pylist():
     ref=row.get('raw_transcription') or row.get('transcription');raw=(row.get('audio') or {}).get('bytes')
     rid=str(row.get('id',ref))
     if rid in seen or not raw or not isinstance(ref,str) or not 4<=len(ref.split())<=20:continue
     try:
      t=target(ref);c=change(t)
     except ValueError:continue
     if not c:continue
     tmp=root/'input';tmp.write_bytes(raw)
     sid=str(len(samples));dest=root/'audio'/f'{sid}.f32'
     subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(tmp),'-ac','1','-ar','16000','-f','f32le',str(dest)],check=True)
     tmp.unlink()
     if not 64000<=dest.stat().st_size<=960000:dest.unlink();continue
     samples.append((sid,rid,ref,t,*c));seen.add(rid)
     if len(samples)==skip+count:break
    if len(samples)==skip+count:break
   if len(samples)==skip+count:break
  report['eligible_unique_before_exclusion']=len(samples)
  samples=samples[skip:]
  count=len(samples)
  report['actual_samples']=count
  print('Unique eligible after exclusion:',count,flush=True)
  assert count>=24,'Too few independent text IDs to support exploratory comparison'
  assert len({x[1] for x in samples})==count
  save()
  server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=d))
  thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
  base=f'http://127.0.0.1:{server.server_port}/'
  try:
   with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    ctx=browser.new_context(viewport={'width':393,'height':852},is_mobile=True,has_touch=True)
    external=[]
    def route(r):
     if r.request.url.startswith(base):r.continue_()
     else:external.append(r.request.url);r.abort()
    ctx.route('**/*',route)
    page=ctx.new_page()
    page.on('pageerror',lambda e: print('PAGE ERROR',e,flush=True))
    page.goto(base,wait_until='load')
    import time
    until=time.monotonic()+45
    while not page.evaluate('() => window.runtimeReady===true'):
     if time.monotonic()>until:raise TimeoutError('WASM runtime')
     page.wait_for_timeout(200)
    report['load_ms']=page.evaluate('() => window.italiaPrepare()')
    assert isinstance(report['load_ms'],(float,int)), 'No preparation timing returned'
    save()
    for sid,rid,ref,t,c,wi,pi,old,repl in samples:
     a=page.evaluate('([id,t])=>window.italiaAssess(id,t)',[sid,t])
     b=page.evaluate('([id,t])=>window.italiaAssess(id,t)',[sid,c])
     assert isinstance(a,dict) and isinstance(b,dict), ('Invalid return type',type(a).__name__,type(b).__name__)
     if a.get('status')!='experimental' or b.get('status')!='experimental':
      report['rows'].append({'id':rid,'result':'abstain','reason':'signal_rejected'});save();continue
     if a.get('warnings') or b.get('warnings') or a['words'][wi].get('omitted') or b['words'][wi].get('omitted'):
      report['rows'].append({'id':rid,'result':'abstain','reason':'warning_or_omission','expected':old,'artificial_reference':repl,'native_ms':a['ms'],'changed_ms':b['ms']});save();continue
     x=a['words'][wi]['phones'][pi];y=b['words'][wi]['phones'][pi]
     assert x['ipa']==old and y['ipa']==repl and all(math.isfinite(z['prob']) for z in [x,y])
     delta=x['prob']-y['prob']
     result='correct_reference_preferred' if delta>=.1 else 'wrong_reference_preferred' if delta<=-.1 else 'abstain'
     report['rows'].append({'id':rid,'expected':old,'artificial_reference':repl,'native_phone_score':x['prob'],'changed_phone_score':y['prob'],'result':result,'native_ms':a['ms'],'changed_ms':b['ms']})
     save()
    silence=page.evaluate('t=>window.italiaAssess("silence",t)',samples[0][3])
    assert silence['status']=='abstain_silence'
    assert not external,'External network request'
    report['no_external_requests']=True
    report['browser_inference_validated']=True
    report['summary']={k:sum(r['result']==k for r in report['rows']) for k in ('correct_reference_preferred','wrong_reference_preferred','abstain')}
    report['silence_rejected']=True
    report['summary']['total']=len(report['rows'])
    report['summary']['correct_all']=report['summary']['correct_reference_preferred']/count
    report['summary']['wrong_all']=report['summary']['wrong_reference_preferred']/count
    report['by_contrast']={k:{v:sum(r.get('expected','')+'/'+r.get('artificial_reference','')==k and r['result']==v for r in report['rows']) for v in ('correct_reference_preferred','wrong_reference_preferred','abstain')} for k in sorted({r.get('expected','')+'/'+r.get('artificial_reference','') for r in report['rows']})}
    times=sorted(r['native_ms'] for r in report['rows'] if 'native_ms' in r)
    report['timings_ms']={'median':statistics.median(times),'p90':times[math.ceil(.9*len(times))-1],'max':max(times)} if times else None
    report['exploratory_reference_discrimination_gate_met']=report['summary']['correct_all']>=.90 and report['summary']['wrong_all']<.05
    browser.close();save()
    print(json.dumps({k:v for k,v in report.items() if k!='rows'},indent=2))
    assert report['exploratory_reference_discrimination_gate_met'],'Exploratory gate not met; no production enablement'
  finally:server.shutdown();server.server_close();thread.join()
if __name__=='__main__':main()
