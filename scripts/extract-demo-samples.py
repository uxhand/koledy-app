#!/usr/bin/env python3
"""Extract unchanged PCM from the existing GPL-2 TimGM6mb SoundFont.
No synthesized notes or newly composed musical material are created.
Supply the original TimGM6mb.sf2 as the first argument.
"""
import base64, json, struct, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
source=Path(sys.argv[1] if len(sys.argv)>1 else "/usr/share/sounds/sf2/TimGM6mb.sf2")
raw=source.read_bytes()
chunks={}
def walk(start,end):
    while start+8<=end:
        token,length=struct.unpack_from("<4sI",raw,start);a=start+8;b=a+length
        if token in (b"RIFF",b"LIST"):walk(a+4,b)
        else:chunks[token.decode()]=raw[a:b]
        start=b+(length%2)
walk(0,len(raw))
def rows(name,fmt):return list(struct.iter_unpack(fmt,chunks[name]))
ph=rows("phdr","<20sHHHIII");pb=rows("pbag","<HH");pg=rows("pgen","<Hh");ih=rows("inst","<20sH");ib=rows("ibag","<HH");ig=rows("igen","<Hh");sh=rows("shdr","<20sIIIIIBbHH")
def zones(head,bag,g,at,op,ix):
    glob={}
    for i in range(head[at][ix],head[at+1][ix]):
        z=dict(g[bag[i][0]:bag[i+1][0]])
        if op not in z:glob.update(z)
        else:yield {**glob,**z}
def within(z,k):
    lohi=z.get(43,0x7f00)
    return (lohi&255)<=k<=((lohi>>8)&255)
programs={
    "Fortepian":(0,[48,60,72,84]),"Rhodes":(4,[48,60,72]),"Organy":(19,[48,60,72]),
    "Gitara":(24,[48,60,72]),"Kontrabas":(32,[36,48]),"Gitara basowa":(33,[36,48]),
    "Synth Bass":(38,[36,48]),"Skrzypce":(40,[60,72,84]),"Obój":(68,[60,72,84]),
    "Flet":(73,[60,72,84]),
    "Harfa":(46,[48,60,72]),"Smyczki":(48,[48,60,72]),
}
samples={};patches={}
for name,(program,keys) in programs.items():
    patch=[];at=next(i for i,h in enumerate(ph[:-1]) if h[1]==program and h[2]==0)
    for k in keys:
        choices=[]
        for z in zones(ph,pb,pg,at,41,3):
            if not within(z,k):continue
            for zz in zones(ih,ib,ig,z[41],53,1):
                if not within(zz,k):continue
                velocity=zz.get(44,0x7f00)
                if not (velocity&255)<=80<=((velocity>>8)&255):continue
                ix=zz[53];sample=sh[ix]
                sample_name,start,end,loop0,loop1,rate,root,correction,link,typ=sample
                if not 0<rate or end<=start:continue
                key=str(ix)
                if key not in samples:
                    samples[key]={"rate":rate,"pcm":base64.b64encode(chunks["smpl"][start*2:end*2]).decode(),"loop0":loop0-start,"loop1":loop1-start}
                # SoundFont overridingRootKey, coarse & fine tuning, correction.
                # Preserve the sample's actual key mapping, not its filename.
                root=zz.get(58,root)
                tune=(z.get(51,0)+zz.get(51,0))*100+z.get(52,0)+zz.get(52,0)+correction
                choices.append({"sample":key,"root":root,"tune":tune,"loop":bool(zz.get(54,0)&1)})
        if not choices:continue
        # Keep the primary recorded sample for this anchor; extra layered
        # zones are intentionally omitted for the small demo bank.
        patch.append({"anchor":k,**(choices[-1] if program==19 else choices[0])})
    if not patch:raise ValueError(name)
    patches[name]=patch
used={z["sample"] for patch in patches.values() for z in patch}
samples={k:v for k,v in samples.items() if k in used}
out={"source":"TimGM6mb.sf2","license":"GPL-2.0-only","samples":samples,"patches":patches}
target=ROOT/"public/data/backing/instruments.json"
target.write_text(json.dumps(out,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
print(len(samples),"PCM samples;",len(patches),"instruments;",target.stat().st_size,"bytes")
