import base64,hashlib,json,re,shutil,subprocess,sys,zipfile,zlib
from pathlib import Path
R=Path.cwd()
def sha(b):return hashlib.sha256(b).hexdigest()
def tree(p):return sha(''.join(f'{x.relative_to(p).as_posix()}\0{sha(x.read_bytes())}\n' for x in sorted(p.rglob('*')) if x.is_file()).encode())
def write(p,b):p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
old=R/'old169';new=R/'candidate1611'
zpath=R/'ITALIA_1.6.9_Sources_et_tests.zip'
assert sha(zpath.read_bytes())=='b06c61cb2c317f16e814f9fd123538fb561a23b4744c9df2286fe520be222462'
with zipfile.ZipFile(zpath) as z:
 for name in z.namelist():
  p=Path(name)
  if (len(p.parts)==1 and (p.suffix in ('.js','.css','.html','.json') or name=='.nojekyll')) or p.parts[0] in ('assets','data','icons'):
   if not name.endswith('/'):write(old/p,z.read(name))
assert tree(old)=='bf77bfa292e240cb78ac17311db061af01946d50257c86397d8286cff9695409'
shutil.copytree(old,new)
patch=base64.b64decode((R/'recette/migration-1611-patch.b64').read_text())
assert sha(patch)=='bb154e7cc620d1c599a9ad0d50ff1739e51bfe76f6dbd19995ec6ba83db52e53','patch integrity'
for name,(expected,ops) in json.loads(zlib.decompress(patch)).items():
 p=new/name;s=p.read_text() if p.exists() else ''
 if name=='service-worker.js':s=re.sub(r'^const HASHES=.*?;$','const HASHES={};',s,flags=re.M)
 for i,j,b in reversed(ops):s=s[:i]+b+s[j:]
 assert sha(s.encode())==expected,name
 write(p,s.encode())
bank=R/'bank';report=json.loads((bank/'rapport.json').read_text());entries=[]
for c in report['clips']:
 b=(bank/(c['id']+'.wav')).read_bytes();assert sha(b)==c['sha256']
 a=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i','pipe:0','-c:a','libmp3lame','-b:a','48k','-f','mp3','pipe:1'],input=b)
 entries.append({'lang':c['language']+'-'+c['language'].upper(),'text':c['text'],'seconds':c['duration_s'],'base64':base64.b64encode(a).decode(),'sha256':sha(a)})
text="'use strict';\n// Kokoro-82M, ff_siwis and if_sara; see assets/giulia-audio-licences.txt.\n(function(g){const entries="+json.dumps(entries,ensure_ascii=False,separators=(',',':'))+";if(typeof module!=='undefined'&&module.exports)module.exports=entries;else g.ItaliaGiuliaAudioData=entries;})(globalThis);\n"
write(new/'giulia-audio-data.js',text.encode())
write(new/'assets/giulia-audio-licences.txt',('Audio synthesized with Kokoro-82M, revision '+report['revision']+'; voices ff_siwis and if_sara. Converted to MP3; volume harmonized in source bank. Synthetic speech not independently approved by native listeners. No use as a graded phonetic reference.\n\n'+(bank/'source-README.md').read_text()+'\n\n'+(bank/'source-VOICES.md').read_text()).encode())
# The release's exact files must match the independently computed fingerprint.
# If encoder differs, the test is explicitly a migration fixture, not an exact release.
s=(new/'service-worker.js').read_text()
names=re.findall(r"'([^']+)'",re.search(r"const CORE=\[(.*?)\]\.map",s,re.S).group(1))
hashes={name:sha((new/('index.html' if name=='./' else name)).read_bytes()) for name in names}
s=s.replace('const HASHES={};','const HASHES='+json.dumps(hashes,separators=(',',':'))+';',1)
write(new/'service-worker.js',s.encode())
actual=tree(new);exact=actual=='16f18b99a34648a30bb1f7c0a0938ee7b3173584de08708009bbde55b0c2da4a'
out={'tree_sha256':actual,'exact_release':exact,'audio_sha256':hashes['giulia-audio-data.js'],'worker_sha256':sha(s.encode()),'core_files':len(hashes)}
print('CANDIDATE_IDENTITY',json.dumps(out),flush=True)
(R/'migration-identity.json').write_text(json.dumps(out))
