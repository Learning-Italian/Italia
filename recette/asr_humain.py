#!/usr/bin/env python3
"""Experimental offline WASM speech recognition on isolated localhost; not Android certification."""
import functools, hashlib, http.server, json, os, pathlib, shutil, subprocess, tempfile, threading, time, unicodedata, re
import pyarrow.parquet as pq
from huggingface_hub import hf_hub_download
from huggingface_hub import HfApi, snapshot_download
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
MODEL=os.environ.get('ITALIA_ASR_MODEL','onnx-community/whisper-base')
assert MODEL in ('onnx-community/whisper-base','onnx-community/whisper-small')
DATASET='google/fleurs'
HUMAN=[]
SAMPLES=[('it','italian','Buongiorno, mi chiamo Marco.'),('fr','french',"Bonjour, je m'appelle Marie."),('itcmd','italian','Ripeti.'),('frcmd','french','Pause.')]
HTML='''<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'"><title>Laboratoire vocal isolé</title></head><body><h1>Laboratoire vocal local</h1><script type="module" src="/lab.js"></script></body></html>'''
JS='''let asr;
window.prepare=async()=>{
 const t=performance.now();
 const {pipeline,env}=await import('/lib/asr-bundle.mjs');
 env.allowRemoteModels=false; env.allowLocalModels=true;
 env.localModelPath='/models/'; env.useBrowserCache=false;
 if(!env.backends?.onnx?.wasm)throw Error('Moteur WASM non initialisé');
 env.backends.onnx.wasm.wasmPaths='/lib/';
 env.backends.onnx.wasm.numThreads=1; env.backends.onnx.wasm.proxy=false;
 asr=await pipeline('automatic-speech-recognition','onnx-community/whisper-tiny',{device:'wasm',dtype:'q8'});
 return performance.now()-t;
};
window.recognize=async (id,language)=>{
  const raw=await (await fetch('/audio/'+id+'.f32')).arrayBuffer();
  const audio=new Float32Array(raw);
  if(!audio.length||audio.length>320000) throw Error('audio length');
  const rms=Math.sqrt(audio.reduce((a,x)=>a+x*x,0)/audio.length);
  if(rms<.003)return {status:'rejected_silence'};
  const t=performance.now();
  const result=await asr(audio,{language,task:'transcribe',max_new_tokens:128,do_sample:false});
  return {status:'transcribed',text:result.text,ms:performance.now()-t};
};
window.installPack=async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;};
'''
SW='''const CACHE='italia-lab-v1';
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const paths=await (await fetch('/pack.json',{cache:'no-store'})).json();
 const cache=await caches.open(CACHE);
 try{for(const path of paths){const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error(path);await cache.put(path,r);}
 await self.skipWaiting();}catch(e){await caches.delete(CACHE);throw e;}
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===self.location.origin)e.respondWith((async()=>{
 const c=await caches.open(CACHE);const r=await c.match(e.request);return r||new Response('Not in local pack',{status:503});
})());});
'''
def norm(s):
 return ' '.join(re.findall(r"[^\W_]+",unicodedata.normalize('NFKC',s).casefold(),re.UNICODE))
def prepare(root):
 (root/'lib').mkdir();(root/'audio').mkdir()
 bundle_entry=ROOT/'recette'/'bundle-entry.mjs'
 bundle_entry.write_text("export {pipeline, env} from '@huggingface/transformers';\n",encoding='utf-8')
 subprocess.run([str(ROOT/'node_modules/.bin/esbuild'),str(bundle_entry),'--bundle','--platform=browser','--format=esm','--target=es2022','--conditions=browser','--loader:.wasm=file','--asset-names=[name]','--outfile='+str(root/'lib/asr-bundle.mjs')],check=True)
 dist=ROOT/'node_modules/@huggingface/transformers/dist'
 assert (dist/'transformers.web.min.js').is_file(), list(dist.iterdir())
 for p in dist.iterdir():
  if p.is_file() and p.suffix in {'.js','.mjs','.wasm'}: shutil.copy2(p,root/'lib'/p.name)
 ort=ROOT/'node_modules/onnxruntime-web/dist'
 if ort.is_dir():
  for p in ort.iterdir():
   if p.is_file() and p.suffix in {'.mjs','.wasm'} and not (root/'lib'/p.name).exists(): shutil.copy2(p,root/'lib'/p.name)
 model=root/'models'/MODEL
 revision=HfApi().model_info(MODEL).sha
 assert re.fullmatch(r'[0-9a-f]{40}',revision)
 snapshot_download(MODEL,revision=revision,local_dir=model,allow_patterns=['*.json','onnx/encoder_model_quantized.onnx','onnx/decoder_model_merged_quantized.onnx'])
 for name in ['onnx/encoder_model_quantized.onnx','onnx/decoder_model_merged_quantized.onnx']: assert (model/name).is_file()
 shutil.rmtree(model/'.cache',ignore_errors=True)
 for id,lang,word in SAMPLES:
  subprocess.run(['espeak-ng','-v','it' if lang=='italian' else 'fr','-s','145','-w',str(root/'temp.wav'),word],check=True)
  subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(root/'temp.wav'),'-ac','1','-ar','16000','-f','f32le',str(root/'audio'/f'{id}.f32')],check=True)
 (root/'temp.wav').unlink()
 (root/'audio/silence.f32').write_bytes(bytes(16000*4))
 # Use actual recorded test split, separate from synthetic command examples.
 api=HfApi()
 dsrev='8e74c3a7c16ffd851ceb9d50012daa64122d6734'
 names=api.list_repo_files(DATASET,repo_type='dataset',revision=dsrev)
 for code,lang in [('fr_fr','french'),('it_it','italian')]:
  candidates=[n for n in names if n.startswith(code+'/test-') and n.endswith('.parquet')]
  if not candidates: raise RuntimeError('No pinned parquet test split: '+code)
  seen=set()
  for name in sorted(candidates):
   filename=hf_hub_download(DATASET,name,repo_type='dataset',revision=dsrev)
   table=pq.ParquetFile(filename)
   for batch in table.iter_batches(batch_size=16):
    for row in batch.to_pylist():
     ref=row.get('raw_transcription') or row.get('transcription')
     aud=row.get('audio') or {}
     raw=aud.get('bytes')
     if not isinstance(ref,str) or not raw or len(ref.split())<3: continue
     rid=str(row.get('id',ref))
     if rid in seen: continue
     tmp=root/'human_input'
     tmp.write_bytes(raw)
     sid='human_'+code+'_'+str(len(seen))
     dest=root/'audio'/f'{sid}.f32'
     subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(tmp),'-ac','1','-ar','16000','-f','f32le',str(dest)],check=True)
     tmp.unlink()
     if not 16000*4<=dest.stat().st_size<=320000*4:
      dest.unlink();continue
     seen.add(rid)
     HUMAN.append((sid,lang,ref))
     if len(seen)>=12: break
    if len(seen)>=12: break
   if len(seen)>=12: break
  if len(seen)!=12: raise RuntimeError('Insufficient human samples: '+code)
 for name,content in [('index.html',HTML),('lab.js',JS.replace('onnx-community/whisper-tiny',MODEL)),('sw.js',SW)]: (root/name).write_text(content,encoding='utf-8')
 paths=['/']+['/'+p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file() and p.name!='sw.js']
 (root/'pack.json').write_text(json.dumps(paths))
 hashes={p.relative_to(root).as_posix():hashlib.file_digest(p.open('rb'),'sha256').hexdigest() for p in model.rglob('*') if p.is_file()}
 return revision,hashes,sum(p.stat().st_size for p in root.rglob('*') if p.is_file())
def wait(page,expression,seconds=180):
 end=time.monotonic()+seconds
 while not page.evaluate(expression):
  if time.monotonic()>=end: raise TimeoutError(expression)
  page.wait_for_timeout(250)
def main():
 with tempfile.TemporaryDirectory() as d:
  root=pathlib.Path(d); revision,hashes,size=prepare(root)
  print('PACK',revision,size,flush=True)
  server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=d))
  thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
  base=f'http://127.0.0.1:{server.server_port}/'
  stopped=False
  try:
   with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    ctx=browser.new_context(viewport={'width':393,'height':852},is_mobile=True,has_touch=True,device_scale_factor=2)
    ctx.set_default_timeout(180000)
    def new_page():
     page=ctx.new_page()
     page.on('pageerror',lambda e: print('PAGE ERROR',e,flush=True))
     page.on('console',lambda m: print('BROWSER',m.type,m.text,flush=True) if m.type in ('error','warning') else None)
     return page
    page=new_page()
    page.goto(base);wait(page,"() => typeof window.installPack==='function'",20)
    page.evaluate('() => window.installPack()')
    wait(page,'() => Boolean(navigator.serviceWorker.controller)')
    # No model session is loaded before this point. Remove the server and use offline mode.
    page.close();server.shutdown();server.server_close();thread.join();stopped=True
    ctx.set_offline(True)
    page=new_page()
    page.goto(base,wait_until='domcontentloaded');wait(page,"() => typeof window.prepare==='function'",20)
    load_ms=page.evaluate('() => window.prepare()')
    rows=[]
    for id,lang,word in SAMPLES+HUMAN:
     result=page.evaluate('([id,lang]) => window.recognize(id,lang)',[id,lang])
     ref=norm(word).split();hyp=norm(result.get('text') or '').split()
     prev=list(range(len(hyp)+1))
     for i,x in enumerate(ref,1):
      cur=[i]
      for j,y in enumerate(hyp,1): cur.append(min(prev[j]+1,cur[-1]+1,prev[j-1]+(x!=y)))
      prev=cur
     rows.append({'id':id,'language':lang,'source':'human_fleurs_test' if id.startswith('human_') else 'synthetic','expected':word,'actual':result.get('text'),'status':result.get('status'),'ms':result.get('ms'),'word_errors':prev[-1],'reference_words':len(ref),'exact_normalized':bool(ref) and ref==hyp})
     pathlib.Path('resultat-asr-local.json').write_text(json.dumps({'model':MODEL,'revision':revision,'complete':False,'samples':rows},ensure_ascii=False,indent=2))
    silence=page.evaluate("() => window.recognize('silence','italian')")
    report={'model':MODEL,'revision':revision,'modelFilesSha256':hashes,'pack_bytes':size,'load_ms':load_ms,'offline_server_stopped':True,'desktop_chromium_mobile_emulation':True,'physical_android_validated':False,'complete':True,'human_dataset':DATASET,'human_dataset_revision':'8e74c3a7c16ffd851ceb9d50012daa64122d6734','samples':rows,'silence':silence}
    report['by_language']={lang:{'samples':len(g),'exact':sum(r['exact_normalized'] for r in g),'wer':sum(r['word_errors'] for r in g)/sum(r['reference_words'] for r in g),'rejected':sum(r['status']!='transcribed' for r in g),'max_ms':max((r['ms'] for r in g if isinstance(r['ms'],(int,float))),default=None)} for lang in ('french','italian') if (g:=[r for r in rows if r['source']=='human_fleurs_test' and r['language']==lang])}
    pathlib.Path('resultat-asr-local.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(json.dumps(report,ensure_ascii=False,indent=2))
    assert silence['status']=='rejected_silence'
    assert len(HUMAN)==24
    assert all(v['wer']<=.05 and v['exact']/v['samples']>=.95 for v in report['by_language'].values()),'Human benchmark below threshold; do not activate in production'
    assert all(r['exact_normalized'] for r in rows if r['source']=='synthetic'),'Synthetic commands mismatch; do not activate'
    browser.close()
  finally:
   if not stopped: server.shutdown();server.server_close();thread.join()
if __name__=='__main__':main()
