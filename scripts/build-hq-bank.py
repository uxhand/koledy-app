"""Pack user-selected openly licensed isolated single-note recordings.
Requires original source files and plan (see source manifest), FFmpeg, numpy/scipy.
No new musical material is generated."""
import base64, hashlib, json, pathlib, subprocess, sys
import numpy as np
from scipy.signal import correlate, find_peaks

source=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.hq-source')
dest=pathlib.Path('public/data/backing/hq')
dest.mkdir(parents=True,exist_ok=True)
plan=json.loads((source/'plan.json').read_text())
names={'flute':'Flet','rhodes':'Rhodes','contrabass':'Kontrabas','strings':'Smyczki','guitar':'Gitara','harp':'Harfa','piano':'Fortepian','organ':'Organy','glockenspiel':'Dzwonki','violin':'Skrzypce','pizzicato':'Pizzicato','electricbass':'Gitara basowa'}
# Allow incremental additions without re-encoding unrelated instrument banks.
manifest_path=dest/'manifest.json'
sources_path=dest/'sources.json'
manifest=json.loads(manifest_path.read_text()) if manifest_path.exists() else {'version':1,'instruments':{}}
previous=json.loads(sources_path.read_text()) if sources_path.exists() else []
included={p['instrument'] for p in plan}
assert included <= set(names)

for key,name in names.items():
    if key not in included: continue
    rate=44100 if key in ['piano','glockenspiel','violin','pizzicato'] else 32000
    patch=[]; data=bytearray()
    for item in sorted((p for p in plan if p['instrument']==key),key=lambda p:p['pitch']):
        path=source/(item['id']+'.'+item['ext'])
        raw=path.read_bytes()
        assert hashlib.sha1(('blob %s\0'%len(raw)).encode()+raw).hexdigest()==item['sha']
        # Keep the actual stereo sound of the ensemble, flute, harp and guitar.
        ch=2 if key in ['strings','flute','harp','guitar','piano','glockenspiel','violin','pizzicato'] else 1
        a=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-ac',str(ch),'-ar',str(rate),'-f','f32le','-']),dtype=np.float32).reshape(-1,ch).copy()
        mono=a.mean(axis=1)
        rms=np.sqrt(np.convolve(mono[:rate*2]**2,np.ones(320)/320,mode='same'))
        onset=int(np.where(rms>max(rms)*.10)[0][0]); cut=max(0,onset-int(.022*rate))
        # Estimate tuning in the stable portion, excluding the transient.
        expected=440*2**((item['pitch']-69)/12); period=rate/expected; pitches=[]
        for t in [.15,.3,.5,1.0]:
            b=mono[onset+int(t*rate):onset+int((t+.20)*rate)]
            if len(b)<rate*.17:continue
            b=b-b.mean(); c=correlate(b,b,mode='full')[len(b)-1:]; peaks=find_peaks(c)[0]
            near=[k for k in peaks if period*.95<k<period*1.05]
            if not near:continue
            k=max(near,key=lambda k:c[k])
            if c[k]/c[0]<.5:continue
            dk=.5*(c[k-1]-c[k+1])/(c[k-1]-2*c[k]+c[k+1])
            pitches.append(69+12*np.log2(rate/(k+dk)/440))
        tune=int(round((item['pitch']-np.median(pitches))*100)) if pitches else 0
        if key=='glockenspiel':
            # Bell partials are inharmonic; use the measured fundamental peak.
            b=mono[onset+int(.1*rate):onset+int(1.0*rate)]
            spectrum=np.abs(np.fft.rfft(b*np.hanning(len(b)),n=262144))
            lo=max(1,int(expected*.96*262144/rate)); hi=int(expected*1.04*262144/rate)
            k=lo+int(np.argmax(spectrum[lo:hi+1]))
            dk=.5*(spectrum[k-1]-spectrum[k+1])/(spectrum[k-1]-2*spectrum[k]+spectrum[k+1])
            tune=int(round(1200*np.log2(expected/((k+dk)*rate/262144))))
        tune=max(-35,min(35,tune))
        sustain=key in ('flute','strings','organ','violin')
        a=a[cut:cut+int((6.0 if key=='piano' else 5.5 if sustain else 5.0)*rate)]
        # Match near-peak RMS, retaining the natural envelope and tone.
        rms_block=np.sqrt(np.mean(a[:min(len(a),rate*2)].reshape(-1,ch)**2,axis=1))
        power=np.sqrt(np.convolve(rms_block**2,np.ones(rate//10)/(rate//10),mode='valid'))
        target={'flute':.12,'strings':.11,'contrabass':.12,'rhodes':.13,'guitar':.12,'harp':.12,'piano':.13,'organ':.115,'glockenspiel':.09,'violin':.12,'pizzicato':.12,'electricbass':.13}[key]
        factor=min(target/max(float(np.max(power)),1e-8),.78/max(float(np.max(np.abs(a))),1e-8))
        a*=factor
        a[:min(len(a),rate//200)]*=np.linspace(0,1,min(len(a),rate//200))[:,None]
        loop0=loop1=0
        if sustain and len(a)>3*rate:
            # Join two portions of this same recording with a short crossfade.
            # Sustain starts well after the recorded attack.
            l0=int(1.3*rate); l1=min(int(4.5*rate),len(a)-int(.15*rate)); fade=int(.12*rate)
            w=np.linspace(0,1,fade)[:,None]
            a[l1-fade:l1]=a[l1-fade:l1]*(1-w)+a[l0-fade:l0]*w
            loop0=l0/rate; loop1=l1/rate
        fade=min(len(a),int(rate*.10)); a[-fade:]*=np.linspace(1,0,fade)[:,None]
        mp3=subprocess.check_output(['ffmpeg','-v','error','-f','f32le','-ar',str(rate),'-ac',str(ch),'-i','-','-c:a','libmp3lame','-b:a','160k' if key in ['piano','glockenspiel','violin','pizzicato'] else '112k' if ch==2 else '96k' if key=='electricbass' else '80k','-f','mp3','-'],input=a.astype('<f4').tobytes())
        # Test that each encoded recording decodes before packaging.
        decoded=subprocess.check_output(['ffmpeg','-v','error','-i','pipe:0','-f','f32le','-'],input=mp3)
        assert len(decoded)>0 and len(mp3)>1000
        patch.append({'anchor':item['pitch'],'root':item['pitch'],'tune':tune,'loop':bool(loop1),'sample':'hq-'+item['id'],'offset':len(data),'length':len(mp3),'loop0':loop0,'loop1':loop1,'recorded':True})
        data.extend(mp3)
        print(name,item['pitch'],'tune',tune,'bytes',len(mp3),flush=True)
    file=key+'.bin'; (dest/file).write_bytes(data)
    manifest['instruments'][name]={'file':file,'zones':patch}
    print(name,len(data),'bytes',flush=True)
if 'glockenspiel' in included:
    # Replace the harp, rather than adding another downloaded bank.
    manifest['instruments'].pop('Harfa',None)
    (dest/'harp.bin').unlink(missing_ok=True)
    previous=[p for p in previous if p['instrument']!='harp']
    plan=[p for p in plan if p['instrument']!='harp']
    # Uncompressed, short excerpts of the same CC0 isolated recordings are
    # available as a fallback if the HQ format fails to decode.
    legacy_path=dest.parent/'instruments.json'
    legacy=json.loads(legacy_path.read_text())
    zones=manifest['instruments']['Dzwonki']['zones']
    package=(dest/'glockenspiel.bin').read_bytes()
    fallback=[]
    for z in zones:
        if z['anchor'] not in (79,91,103):continue
        pcm=subprocess.check_output(['ffmpeg','-v','error','-i','pipe:0','-ac','1','-ar','22050','-t','1.6','-af','afade=t=out:st=1.5:d=0.1','-f','s16le','-'],input=package[z['offset']:z['offset']+z['length']])
        sample='fallback-'+z['sample']
        legacy['samples'][sample]={'rate':22050,'pcm':base64.b64encode(pcm).decode(),'loop0':0,'loop1':0}
        fallback.append({k:z[k] for k in ('anchor','root','tune','loop')}|{'sample':sample,'recorded':True})
    legacy['patches']['Dzwonki']=fallback
    legacy.setdefault('additionalSources',{})['Dzwonki']={'source':'VSCO 2 Community Edition / Versilian Studios and contributors','license':'CC0-1.0','url':'https://github.com/sgossner/VSCO-2-CE'}
    legacy_path.write_text(json.dumps(legacy,ensure_ascii=False,separators=(',',':'))+'\n')
if 'pizzicato' in included:
    # Preserve a short PCM fallback of the exact same plucked cello recordings.
    legacy_path=dest.parent/'instruments.json'
    legacy=json.loads(legacy_path.read_text())
    zones=manifest['instruments']['Pizzicato']['zones']
    package=(dest/'pizzicato.bin').read_bytes()
    fallback=[]
    for z in zones:
        pcm=subprocess.check_output(['ffmpeg','-v','error','-i','pipe:0','-ac','1','-ar','22050','-t','1.1','-af','afade=t=out:st=1.0:d=0.1','-f','s16le','-'],input=package[z['offset']:z['offset']+z['length']])
        sample='fallback-'+z['sample']
        legacy['samples'][sample]={'rate':22050,'pcm':base64.b64encode(pcm).decode(),'loop0':0,'loop1':0}
        fallback.append({k:z[k] for k in ('anchor','root','tune','loop')}|{'sample':sample,'recorded':True})
    legacy['patches']['Pizzicato']=fallback
    legacy.setdefault('additionalSources',{})['Pizzicato']={'source':'VSCO 2 Community Edition / Versilian Studios and contributors','license':'CC0-1.0','url':'https://github.com/sgossner/VSCO-2-CE'}
    legacy_path.write_text(json.dumps(legacy,ensure_ascii=False,separators=(',',':'))+'\n')
(dest/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n')
(dest/'sources.json').write_text(json.dumps([p for p in previous if p['instrument'] not in included]+plan,ensure_ascii=False,indent=2)+'\n')
