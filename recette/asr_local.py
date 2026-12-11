#!/usr/bin/env python3
"""Experimental offline WASM speech recognition on isolated localhost; not Android certification."""
import functools, hashlib, http.server, json, os, pathlib, shutil, subprocess, tempfile, threading, time, unicodedata, re
from huggingface_hub import HfApi, snapshot_download
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
MODEL='onnx-community/whisper-tiny'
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
  if(!audio.length||audio.length>192000) throw Error('audio length');
  const rms=Math.sqrt(audio.reduce((a,x)=>a+x*x,0)/audio.length);
  if(rms<.003)return {status:'rejected_silence'};
  const t=performance.now();
  const result=await asr(audio,{language,task:'transcribe',max_new_tokens:32,do_sample:false});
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
 for name,s in [('index.html',HTML),('lab.js',JS),('sw.js',SW)]: (root/name).write_text(s,encoding='utf-8')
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
    for id,lang,word in SAMPLES:
     result=page.evaluate('([id,lang]) => window.recognize(id,lang)',[id,lang])
     rows.append({'id':id,'expected':word,'actual':result.get('text'),'ms':result.get('ms'),'exact_normalized':norm(result.get('text') or '')==norm(word)})
    silence=page.evaluate("() => window.recognize('silence','italian')")
    report={'model':MODEL,'revision':revision,'modelFilesSha256':hashes,'pack_bytes':size,'load_ms':load_ms,'offline_server_stopped':True,'desktop_chromium_mobile_emulation':True,'physical_android_validated':False,'synthetic_only':True,'samples':rows,'silence':silence}
    pathlib.Path('resultat-asr-local.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(json.dumps(report,ensure_ascii=False,indent=2))
    assert silence['status']=='rejected_silence'
    assert all(r['exact_normalized'] for r in rows),'Synthetic ASR mismatch; do not activate in production'
    browser.close()
  finally:
   if not stopped: server.shutdown();server.server_close();thread.join()
if __name__=='__main__':main()
