#!/usr/bin/env python3
"""Transcribe the two user-supplied MusicXML lead sheets for source-locked playback.
No new melody, chord changes, bass rhythm or percussion patterns are composed.
"""
import json, hashlib, xml.etree.ElementTree as ET
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"
STEP = dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)

def scalar(el, path, default=0):
    return int(el.findtext(path, str(default)))

def pitch(el):
    return (scalar(el,"octave")+1)*12 + STEP[el.findtext("step")] + scalar(el,"alter")

def parse_score(file):
    raw=file.read_bytes()
    root=ET.fromstring(raw)
    parts=root.findall("part")
    if len(parts)!=1: raise ValueError(f"{file}: expected a single supplied melody part")
    division=1
    time=0
    notes=[]
    harmonies=[]
    starts=[]
    for measure in parts[0].findall("measure"):
        starts.append(time)
        pos=time
        for child in measure:
            if child.tag=="attributes":
                division=scalar(child,"divisions",division)
            elif child.tag=="note":
                if child.find("chord") is not None or child.find("tie") is not None:
                    raise ValueError(f"{file}: unsupported ties/chord notes")
                duration=scalar(child,"duration")/division
                if duration>0 and child.find("pitch") is not None:
                    notes.append([pos,pos+duration,pitch(child.find("pitch"))])
                pos+=duration
            elif child.tag=="harmony":
                r=child.find("root")
                kind=child.findtext("kind")
                if kind not in ("major","minor","dominant"):
                    raise ValueError(f"{file}: unsupported chord type {kind}")
                root_pc=(STEP[r.findtext("root-step")]+scalar(r,"root-alter"))%12
                if child.find("degree") is not None or child.find("bass") is not None:
                    raise ValueError(f"{file}: unsupported degree/slash chord")
                harmonies.append((pos+scalar(child,"offset")/division,root_pc,kind))
            elif child.tag in ("backup","forward"):
                raise ValueError(f"{file}: unsupported polyphonic timing")
        time=pos
    starts.append(time)
    chords=[]; bass=[]
    for i,(start,root_pc,kind) in enumerate(harmonies):
        end=harmonies[i+1][0] if i+1<len(harmonies) else time
        if end<=start: continue
        # The supplied chord symbol is reduced to an ordinary close-position
        # triad (dominant seventh retains its written seventh). The bass is
        # the same chord root, separated into its own lower-octave track.
        base=48+root_pc
        intervals=[0,3 if kind=="minor" else 4,7]+([10] if kind=="dominant" else [])
        chords.extend([[start,end,base+n] for n in intervals])
        bass.append([start,end,36+root_pc])
    return {"sourceHash":hashlib.sha256(raw).hexdigest(),"duration":time,"measureStarts":starts,
            "tracks":{"melody":notes,"chords":chords,"bass":bass}}

scores={file:parse_score(DATA/file) for file in ("cicha-noc.musicxml","przybiezeli-do-betlejem.musicxml")}
(DATA/"backing"/"scores.js").write_text("/* Generated only from the two supplied MusicXML files. */\nwindow.BackingScores="+json.dumps(scores,ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf-8")
