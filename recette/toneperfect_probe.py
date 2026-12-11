#!/usr/bin/env python3
"""TonePerfect isolated feasibility probe. No production service, no learner verdict."""
import argparse, io, json, math, os, re, struct, time, urllib.error, urllib.request, uuid, wave
from pathlib import Path
BASE='https://api.toneperfect.app'
MAX=480100
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a,**k): return None
def call(path,body=None,headers=None):
    if path not in ('/v1/capabilities','/v1/lint','/v1/assess'): raise ValueError('Endpoint forbidden')
    req=urllib.request.Request(BASE+path,data=body,headers={'Accept':'application/json',**(headers or {})})
    with urllib.request.build_opener(NoRedirect()).open(req,timeout=25) as r:
        raw=r.read(1000001)
        if len(raw)>1000000: raise ValueError('Oversized response')
        data=json.loads(raw)
        if not isinstance(data,dict): raise ValueError('Invalid response')
        if r.headers.get('X-TonePerfect-Test','').lower()=='true':data['test']=True
        return data
def duration(raw):
    if len(raw)>MAX:raise ValueError('Maximum 15 s PCM audio')
    with wave.open(io.BytesIO(raw),'rb') as f:
        if (f.getnchannels(),f.getsampwidth(),f.getframerate(),f.getcomptype())!=(1,2,16000,'NONE'):raise ValueError('PCM16 mono 16 kHz required')
        n=f.getnframes();pcm=f.readframes(n)
    if not 4000<=n<=240000 or len(pcm)!=2*n:raise ValueError('Invalid duration')
    v=struct.unpack('<'+'h'*n,pcm)
    if math.sqrt(sum(x*x for x in v)/n)/32768<.003 or sum(abs(x)>=32440 for x in v)/n>.05:raise ValueError('Silence or clipping')
    return n/16000
def reference(text):
    if not isinstance(text,str) or not 1<=len(text.strip())<=300 or any(ord(c)<32 for c in text) or len(text.split())>30:raise ValueError('Invalid reference')
    return text.strip()
def request(raw,text,key,attempt):
    duration(raw);text=reference(text)
    if not re.fullmatch(r'tp_(?:live|test)_[A-Za-z0-9_-]{8,256}',key):raise ValueError('Missing or invalid server key')
    if not re.fullmatch(r'[A-Za-z0-9_-]{16,80}',attempt):raise ValueError('Invalid idempotency key')
    boundary='Italia'+uuid.uuid4().hex
    b=boundary.encode();chunks=[]
    for name,val in [('text',text),('language','it-IT'),('task','general')]:
        chunks.extend([b'--'+b+b'\r\n',f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode(),val.encode(),b'\r\n'])
    chunks.extend([b'--'+b+b'\r\nContent-Disposition: form-data; name="audio"; filename="take.wav"\r\nContent-Type: audio/wav\r\n\r\n',raw,b'\r\n--'+b+b'--\r\n'])
    return b''.join(chunks),{'Content-Type':'multipart/form-data; boundary='+boundary,'Authorization':'Bearer '+key,'Idempotency-Key':attempt}
def score(v):
    return float(v) if type(v) in (float,int) and math.isfinite(v) and 0<=v<=100 else None
def interpret(d,live=False):
    base={'provider':'TonePerfect','pedagogical_validation':False,'android_validation':False,'write_progress':False,'test_only':not live or d.get('test') is True}
    if d.get('test') is True or not live:return {**base,'status':'fixture_only'}
    if d.get('locale')!='it-IT' or d.get('status')!='completed' or d.get('assessable') is not True:return {**base,'status':'unassessed','reason':'not_completed_italian'}
    version=d.get('model_version')
    if not isinstance(version,str) or not version.strip() or len(version)>200:return {**base,'status':'unassessed','reason':'missing_model_version'}
    warnings=d.get('warnings',[])
    if not isinstance(warnings,list):return {**base,'status':'unassessed','reason':'unknown_warnings'}
    # Fail closed on any warnings, including unknown schemas, rather than miscorrect.
    if warnings:return {**base,'status':'unassessed','reason':'provider_warning','model_version':version}
    scores=d.get('scores')
    if not isinstance(scores,dict) or score(scores.get('pronunciation')) is None or score(scores.get('completeness')) is None:return {**base,'status':'unassessed','reason':'missing_scores'}
    words=d.get('words')
    if not isinstance(words,list) or not 1<=len(words)<=60:return {**base,'status':'unassessed','reason':'missing_word_evidence'}
    out=[]
    for w in words:
        if not isinstance(w,dict) or not isinstance(w.get('word'),str) or not w['word'].strip():return {**base,'status':'unassessed','reason':'invalid_word'}
        decision=w.get('decision')
        if decision not in ('review','uncertain','no_correction') or w.get('omission_suspected') is True or score(w.get('score')) is None:return {**base,'status':'unassessed','reason':'uncertain_or_partial_word'}
        phones=w.get('phones',[])
        if not isinstance(phones,list) or len(phones)>100:return {**base,'status':'unassessed','reason':'invalid_phone_evidence'}
        p=[]
        for x in phones:
            if not isinstance(x,dict):continue
            expected=x.get('expected');heard=x.get('heard')
            if not isinstance(expected,str) or not expected or len(expected)>24:continue
            p.append({'expected':expected,'heard_estimate':heard if isinstance(heard,str) and len(heard)<=24 else None,'score':score(x.get('score')),'experimental':True})
        out.append({'word':w['word'][:100],'provider_decision':decision,'score':score(w['score']),'phones':p})
    return {**base,'status':'experimental_acoustic_result','model_version':version,'pronunciation':score(scores['pronunciation']),'completeness':score(scores['completeness']),'words':out}
def capabilities():
    d=call('/v1/capabilities')
    langs=d.get('languages')
    if not isinstance(langs,list):raise ValueError('Invalid capability schema')
    it=next((x for x in langs if isinstance(x,dict) and x.get('locale')=='it-IT'),None)
    if not it or it.get('available') is not True:raise ValueError('Italian unavailable')
    return {'italian_available':True,'status':it.get('status'),'model_version':d.get('model_version'),'dimensions':it.get('dimensions'),'real_audio_assessed':False}
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--public-check',action='store_true');p.add_argument('--audio',type=Path);p.add_argument('--reference');p.add_argument('--output',type=Path);p.add_argument('--attempt');p.add_argument('--accept-transfer',action='store_true')
    a=p.parse_args()
    try:
        if a.public_check:
            report=capabilities()
            refs=['Buongiorno, mi chiamo Marco.','Io sono italiano.','Ho una penna.','Il nonno è a casa.','Il carro è rosso.']
            for text in refs:
                res=call('/v1/lint',json.dumps({'text':text,'language':'it-IT'},ensure_ascii=False).encode(),{'Content-Type':'application/json'})
                if res.get('ok') is not True:raise ValueError('Reference lint failed')
            report['lint_passed']=len(refs)
            print(json.dumps(report,ensure_ascii=False));return
        if not a.accept_transfer or not a.audio or not a.output or not a.reference or not a.attempt:p.error('Explicit audio transfer permission, audio, reference, output and attempt required.')
        if a.output.exists() or a.audio.stat().st_size>MAX:raise ValueError('Output exists or audio too large')
        raw=a.audio.read_bytes();key=os.environ.get('TONEPERFECT_API_KEY','')
        body,h=request(raw,a.reference,key,a.attempt)
        t=time.monotonic();d=call('/v1/assess',body,h)
        report=interpret(d,key.startswith('tp_live_'))
        report['request_seconds']=round(time.monotonic()-t,3)
        with a.output.open('x',encoding='utf-8') as f:json.dump(report,f,ensure_ascii=False,indent=2,allow_nan=False)
        print('Experimental report written. No learner evaluation.')
    except urllib.error.HTTPError as e:p.exit(1,f'TonePerfect HTTP {e.code}; no validated result.\n')
    except (OSError,ValueError,wave.Error,urllib.error.URLError):p.exit(1,'Network/configuration/audio/response error; no validated result.\n')
if __name__=='__main__':main()
