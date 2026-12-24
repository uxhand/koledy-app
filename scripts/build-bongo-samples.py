"""Trim and level-match two existing CC0 VSCO single bongo hits."""
import base64, hashlib, io, json, pathlib, re, subprocess, sys, wave
import numpy as np
source=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.bongos')
plan=json.loads((source/'plan.json').read_text())
html=pathlib.Path('public/index.html').read_text()
with wave.open(io.BytesIO(base64.b64decode(re.search(r'const JAN64="([^"]+)"',html)[1])),'rb') as w:
    old=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768*.35
    n=int(w.getframerate()*.02)
    target=float(np.sqrt(np.max(np.convolve(old*old,np.ones(n)/n,mode='valid'))))
rate=24000; samples={}
for item in plan:
    path=source/(item['id']+'.wav')
    raw=path.read_bytes()
    assert hashlib.sha1(('blob %s\0'%len(raw)).encode()+raw).hexdigest()==item['sha']
    a=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar',str(rate),'-f','f32le','-']),dtype=np.float32).copy()
    energy=np.sqrt(np.convolve(a*a,np.ones(120)/120,mode='same'))
    onset=int(np.where(energy>max(energy)*.06)[0][0]); start=max(0,onset-120)
    a=a[start:start+int(.35*rate)]
    a[:48]*=np.linspace(0,1,48);a[-480:]*=np.linspace(1,0,480)
    n=int(rate*.02);rms=float(np.sqrt(np.max(np.convolve(a*a,np.ones(n)/n,mode='valid'))))
    a*=min(target/rms,.38/float(np.max(abs(a))))
    print(item['id'],'peak',round(float(np.max(abs(a))),3),'20ms RMS',round(float(np.sqrt(np.max(np.convolve(a*a,np.ones(n)/n,mode='valid')))),3))
    samples[item['id']]=base64.b64encode(np.rint(a*32767).astype('<i2').tobytes()).decode('ascii')
out={'rate':rate,'samples':samples,'sources':plan}
pathlib.Path('public/data/bongos.js').write_text('/* Isolated CC0 VSCO 2 CE (VSCO 1 percussion) bongo recordings. Trimmed and level-matched. */\nwindow.SeengBongos='+json.dumps(out,separators=(',',':'))+';\n')
