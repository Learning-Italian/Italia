import unittest,sys,io,wave,struct,math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import toneperfect_probe as P
def audio(silent=False):
    f=io.BytesIO()
    with wave.open(f,'wb') as w:
        w.setparams((1,2,16000,0,'NONE','not compressed'))
        w.writeframes(struct.pack('<8000h',*[0 if silent else int(3000*math.sin(i*.1)) for i in range(8000)]))
    return f.getvalue()
def fixture():
    return {'locale':'it-IT','status':'completed','assessable':True,'model_version':'example-not-real','scores':{'pronunciation':80,'completeness':100},'words':[{'word':'penna','decision':'review','score':70,'phones':[{'expected':'n','heard':'n','score':60}]}]}
class Probe(unittest.TestCase):
    def test_request(self):
        body,h=P.request(audio(),'Ho una penna.','tp_test_dummy123456','attempt_1234567890')
        self.assertIn(b'name="language"\r\n\r\nit-IT',body)
        self.assertNotIn(b'tp_test_',body)
        self.assertEqual(h['Idempotency-Key'],'attempt_1234567890')
    def test_invalid_audio(self):
        with self.assertRaises(ValueError):P.duration(audio(True))
    def test_invalid_key(self):
        with self.assertRaises(ValueError):P.request(audio(),'ciao','bad','attempt_1234567890')
    def test_fixture_not_live(self):
        d=fixture();d['test']=True
        self.assertEqual(P.interpret(d,True)['status'],'fixture_only')
        self.assertEqual(P.interpret(fixture(),False)['status'],'fixture_only')
    def test_warning_abstain(self):
        d=fixture();d['warnings']=['content_mismatch_suspected']
        self.assertEqual(P.interpret(d,True)['status'],'unassessed')
    def test_missing_model_abstain(self):
        d=fixture();del d['model_version']
        self.assertEqual(P.interpret(d,True)['status'],'unassessed')
    def test_partial_abstain(self):
        d=fixture();d['words'][0]['decision']='partial'
        self.assertEqual(P.interpret(d,True)['status'],'unassessed')
    def test_experimental_only(self):
        d=P.interpret(fixture(),True)
        self.assertEqual(d['status'],'experimental_acoustic_result')
        self.assertFalse(d['write_progress']);self.assertFalse(d['pedagogical_validation'])
        self.assertTrue(d['words'][0]['phones'][0]['experimental'])
    def test_invalid_score(self):
        d=fixture();d['scores']['pronunciation']=float('nan')
        self.assertEqual(P.interpret(d,True)['status'],'unassessed')
    def test_invalid_locale(self):
        d=fixture();d['locale']='fr-FR'
        self.assertEqual(P.interpret(d,True)['status'],'unassessed')
if __name__=='__main__':unittest.main()
