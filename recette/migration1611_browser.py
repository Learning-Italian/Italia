import contextlib,functools,http.server,json,pathlib,shutil,tempfile,threading,time,subprocess
from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlsplit,unquote
import mimetypes,re,hashlib
R=pathlib.Path.cwd()
class RecipeServer(http.server.ThreadingHTTPServer):
 request_queue_size=256
 daemon_threads=True
class NoConditionalCache(http.server.SimpleHTTPRequestHandler):
 protocol_version='HTTP/1.1'
 def send_head(self):
  for key in ('If-Modified-Since','If-None-Match'):
   if key in self.headers:del self.headers[key]
  return super().send_head()
 def end_headers(self):
  self.send_header('Cache-Control','no-store')
  super().end_headers()
def until(fn,timeout=70):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  if fn():return
  time.sleep(.25)
 raise AssertionError('État attendu non atteint')
def run(browser,source,version):
 with tempfile.TemporaryDirectory() as d:
  root=pathlib.Path(d);site=root/'Italia';shutil.copytree(source,site)
  (root/'check.html').write_text('<!doctype html><title>Recette</title>')
  (site/'bootstrap-recipe.html').write_text('<!doctype html><title>Installation initiale isolée</title>')
  key=root/'local-key.pem';cert=root/'local-cert.pem'
  subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-keyout',str(key),'-out',str(cert),'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1'],check=True,capture_output=True)
  server=subprocess.Popen(['node',str(R/'recette/migration1611_https.cjs'),d,str(key),str(cert)],stdout=subprocess.PIPE,text=True)
  port=int(server.stdout.readline().strip());origin=f'https://127.0.0.1:{port}';base=origin+'/Italia/'
  c=browser.new_context(viewport={'width':393,'height':852},is_mobile=True,has_touch=True,ignore_https_errors=True)
  try:
   p=c.new_page();p.on('console',lambda msg:print('CONSOLE',msg.type,msg.text,flush=True) if msg.type in ('warning','error') else None);p.on('requestfailed',lambda req:print('FAILED_REQUEST',req.url,req.failure,flush=True));p.on('pageerror',lambda e:print('PAGE_ERROR',e,flush=True));c.on('serviceworker',lambda w:print('WORKER',w.url,flush=True));p.goto(base+'bootstrap-recipe.html',wait_until='domcontentloaded')
   cdp=c.new_cdp_session(p)
   cdp.on('ServiceWorker.workerErrorReported',lambda e:print('WORKER_ERROR',json.dumps(e),flush=True))
   cdp.on('ServiceWorker.workerVersionUpdated',lambda e:print('WORKER_STATE',json.dumps(e),flush=True))
   cdp.send('ServiceWorker.enable')
   # Seed the real historical cache, without exercising the broken fresh-install routine.
   # All old application files and the old worker's fetch/activate handlers are unchanged.
   original=(source/'service-worker.js').read_text()
   names=re.findall(r"'([^']+)'",re.search(r"const CORE=\[(.*?)\]\.map",original,re.S).group(1))
   names+=['data/'+n+'.json' for n in re.findall(r"'([^']+)'",re.search(r"const OPTIONAL=\[(.*?)\]\.map",original,re.S).group(1))]
   assert len(names)>=43
   assert p.evaluate('()=>isSecureContext && performance.getEntriesByType("navigation")[0].nextHopProtocol==="h2"')
   seeded=p.evaluate("""async names=>{const base=new URL('./',location.href).href;const cache=await caches.open('italia:'+base+':v1.5.2');for(const n of names){const u=new URL(n,base).href;const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error(n+': '+r.status);await cache.put(u,r);}return (await cache.keys()).length}""",names)
   assert seeded==len(names),(seeded,len(names))
   print('SEEDED_LEGACY_CACHE',seeded,'original_worker_sha256',hashlib.sha256(original.encode()).hexdigest(),flush=True)
   # The historical installation handler alone is replaced with a preseeded-cache check.
   # This fixture is not a release and is never deployed; the new worker is exact.
   install_start=original.index("self.addEventListener('install',")
   install_end=original.index('\n',install_start)
   fixture=original[:install_start]+"""self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);for(const p of CORE){if(!await cache.match(p))throw Error('Missing historical resource: '+p);}})()));"""+original[install_end:]
   assert original[install_end:]==fixture[fixture.index('\n',install_start):]
   (site/'service-worker.js').write_text(fixture)
   print('LEGACY_INSTALL_FIXTURE_ONLY',flush=True)
   p.evaluate("async()=>{const r=await navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'});return r.scope}")
   until(lambda:p.evaluate("async()=> (await navigator.serviceWorker.getRegistration())?.active?.state==='activated'"),45)
   p.goto(base,wait_until='domcontentloaded');expect(p.locator('footer')).to_contain_text('V'+version);expect(p.locator('#content h1')).to_have_text('Buongiorno !')
   try:until(lambda:p.evaluate('()=>!!navigator.serviceWorker.controller'),45)
   except AssertionError:
    print('OLD_REGISTRATION',p.evaluate('async()=>{const r=await navigator.serviceWorker.getRegistration();return {active:r?.active?.state,waiting:r?.waiting?.state,installing:r?.installing?.state,caches:await caches.keys()}}'),flush=True);raise
   print('OLD_CONTROLLER_OK',version,flush=True)
   snapshot=p.evaluate("""async()=>{const key='italia.progress.v1:'+new URL('./',location.href).pathname; const x=JSON.parse(localStorage.getItem(key)||'null')||fresh();x.positions=x.positions||{};x.positions[x.current]=1;const serialized=JSON.stringify(x);localStorage.setItem(key,serialized);localStorage.setItem('test-migration-sentinel','preserved');await caches.open('other-app-cache');await caches.open('italia:'+new URL('./',location.href).href+':v1.6.12');return {key,serialized}}""")
   # Reload old page so its real application reads the saved nonempty progression.
   p.reload(wait_until='domcontentloaded');expect(p.locator('#content h1')).to_have_text('Buongiorno !')
   assert p.evaluate('(k)=>localStorage.getItem(k)',snapshot['key'])==snapshot['serialized']
   shutil.copytree(R/'candidate1611',site,dirs_exist_ok=True)
   print('PUBLISH_FIXTURE',version,flush=True)
   p.evaluate('async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}')
   try:until(lambda:p.evaluate('async()=>!!(await navigator.serviceWorker.getRegistration()).waiting'),45)
   except AssertionError:
    print('REGISTRATION',p.evaluate('async()=>{const r=await navigator.serviceWorker.getRegistration();return {active:r?.active?.state,waiting:r?.waiting?.state,installing:r?.installing?.state,caches:await caches.keys()}}'),flush=True);raise
   print('WAITING_OK',version,flush=True)
   expect(p.locator('footer')).to_contain_text('V'+version)
   assert 'italia:'+base+':v'+version in p.evaluate('()=>caches.keys()')
   check=c.new_page();check.goto(origin+'/check.html');p.close()
   until(lambda:check.evaluate("""async base=>{const r=await navigator.serviceWorker.getRegistration(base);const k=await caches.keys();return r?.active?.state==='activated'&&k.includes('italia:'+base+':v1.6.11')&&!k.includes('italia:'+base+':v'+VERSION)}""".replace('VERSION',json.dumps(version)),base))
   page=c.new_page();page.goto(base,wait_until='domcontentloaded');expect(page.locator('footer')).to_contain_text('V1.6.11');expect(page.locator('#content h1')).to_have_text('Buongiorno !')
   result=page.evaluate("""async key=>({progress:localStorage.getItem(key),sentinel:localStorage.getItem('test-migration-sentinel'),caches:await caches.keys()})""",snapshot['key'])
   assert result['progress']==snapshot['serialized'] and result['sentinel']=='preserved'
   assert 'other-app-cache' in result['caches'] and 'italia:'+base+':v1.6.12' in result['caches']
   page.goto(base+'mise-a-jour.html');expect(page.locator('h1')).to_have_text('ITALIA — Mise à jour sécurisée');page.locator('#update').click();expect(page.locator('#open')).to_be_visible(timeout=20000)
   c.set_offline(True);page.goto(base,wait_until='domcontentloaded');page.locator('nav [data-route="library"]').tap();expect(page.get_by_role('heading',name='Bibliothèque',exact=True)).to_be_visible()
   print('PASS_LEGACY_CACHE_MIGRATION',version,'->1.6.11','nonempty_progress_preserved=True','foreign_future_caches_preserved=True','offline_library=True',flush=True)
  finally:c.close();server.terminate();server.wait(timeout=10)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--ignore-certificate-errors'])
 try:
  run(b,R/'old152','1.5.2')
 finally:b.close()
