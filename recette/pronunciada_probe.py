#!/usr/bin/env python3
"""Exploratory zero-fee acoustic evaluation. Not a learner grade or Android certification."""
import hashlib, json, math, time, tempfile, subprocess
from pathlib import Path
from pronunciada import Scorer, __version__
from gemma_acoustique import collect, NAME
PIN='8005a6295f2365088f6d562f9f613992b0091b73'
def inspect(scorer, path, text):
    start=time.monotonic()
    r=scorer.score(str(path),text)
    d=r.to_dict()
    ms=round((time.monotonic()-start)*1000,1)
    if d.get('lang')!='it' or not d.get('words') or not math.isfinite(float(d['prob'])):
        raise ValueError('Invalid Italian evidence')
    warnings=d.get('warnings',[])
    audio=d.get('audio') or {}
    usable=not warnings and not audio.get('retry_recommended') and all(not w.get('omitted') for w in d['words'])
    return {'prob':float(d['prob']),'usable':usable,'warnings':warnings,'phones':sum(len(w.get('phones',[])) for w in d['words']),'ms':ms}
def main():
    report={'source_revision':PIN,'version':__version__,'no_api_key':True,'native_gemma_only':True,'learner_validation':False,'android_validation':False,'browser_validation':False,'production_enabled':False,'rows':[]}
    out=Path('resultat-pronunciada.json')
    def save():out.write_text(json.dumps(report,indent=2,ensure_ascii=False,allow_nan=False),encoding='utf-8')
    scorer=Scorer('it')
    with tempfile.TemporaryDirectory() as d:
        path=Path(d)/'audio.wav'
        subprocess.run(['espeak-ng','-v','it','-s','145','-w',str(path),'Buongiorno, mi chiamo Marco.'],check=True)
        report['synthetic_smoke']=inspect(scorer,path,'Buongiorno, mi chiamo Marco.')
        save()
        samples,_,hashes=collect()
        report['source_sha256']=hashes
        # Fixed selection: vowel A, first repetition, all six consonants and six speakers.
        selected=[(n,b) for n,b in sorted(samples.items()) if (m:=NAME.fullmatch(n)) and m.group(1).upper()=='A' and m.group(4)=='1']
        assert len(selected)==72, f'Unexpected sample count {len(selected)}'
        for name,raw in selected:
            v,c,double,rep,speaker=NAME.fullmatch(name).groups()
            a=v.lower()+c.lower()+v.lower();b=v.lower()+2*c.lower()+v.lower()
            path.write_bytes(raw)
            row={'name':name,'speaker':speaker,'expected':int(bool(double)),'prediction':None}
            try:
                ra=inspect(scorer,path,a);rb=inspect(scorer,path,b)
                row.update(simple=ra,double=rb)
                # Whole-utterance scores are an exploratory proxy, NOT a calibrated
                # Italian duration classifier. The fixed margin is not fitted to GEMMA.
                if ra['usable'] and rb['usable'] and abs(ra['prob']-rb['prob'])>=.10:
                    row['prediction']=int(rb['prob']>ra['prob'])
            except (ValueError,RuntimeError) as e:
                row['error_type']=type(e).__name__
            report['rows'].append(row)
            save()
    n=len(report['rows'])
    correct=sum(r['prediction']==r['expected'] for r in report['rows'])
    wrong=sum(r['prediction'] is not None and r['prediction']!=r['expected'] for r in report['rows'])
    report['summary']={'n':n,'correct':correct,'wrong':wrong,'abstained':n-correct-wrong,'correct_all':correct/n,'wrong_all':wrong/n}
    save()
    print(json.dumps({k:v for k,v in report.items() if k!='rows'},indent=2,ensure_ascii=False))
    assert correct/n>=.90 and wrong/n<.05,'Exploratory native contrast criterion not met'
if __name__=='__main__':main()
