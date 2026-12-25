"""Generate the song catalogue from the checked-in MusicXML scores.
Run: python3 scripts/sync_musicxml.py (or --check to verify).
Lyrics and chord events come from MusicXML, not a second hand-written catalogue.
The three original scores omit syllabic tags; word-break hints are used only
when their letters exactly match those of the source phrase.
"""
import json, re, sys, hashlib
from bisect import bisect_left, bisect_right
from pathlib import Path
from fractions import Fraction
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'public/data'
IDS = dict(zip(
    'wsrod-nocnej-ciszy bog-sie-rodzi lulajze-jezuniu dzisiaj-w-betlejem ach-ubogi cicha-noc przybiezeli-do-betlejem pojdzmy-wszyscy-do-stajenki gdy-sie-chrystus-rodzi jezus-malusienki mizerna-cicha w-zlobie-lezy aniol-pasterzom-mowil do-szopy oj-maluski'.split(),
    'abcdefghijklmno'))
BPM = dict(zip('abcdefghijklmno',[92,108,76,124,84,75,132,116,96,76,80,108,92,112,88]))
BPM['gdy-sliczna-panna'] = 45
DEFAULT_SUBDIVISION = {'gdy-sliczna-panna':'eighth'}
MAJ = ['Cb','Gb','Db','Ab','Eb','Bb','F','C','G','D','A','E','H','F#','C#']
MIN = ['Ab','Eb','Bb','F','C','G','D','A','E','H','F#','C#','G#','D#','A#']
SUFFIX = {'major':'','minor':'m','dominant':'7','minor-seventh':'m7','diminished':'dim','diminished-seventh':'dim7','augmented':'aug'}
HINTS = json.loads((ROOT/'scripts/legacy-word-breaks.json').read_text())
# Some parts use different lyrics in the repeated section. These are form
# boundaries in the source, not a replacement of any lyric or chord.
WRITTEN_REF = {'ach-ubogi':4, 'skrzypi-woz':8, 'gdy-sliczna-panna':8}
WRITTEN_REPEAT = {'ach-ubogi':8,'skrzypi-woz':16}
WORD_HINTS = json.loads((ROOT/'scripts/word-breaks.json').read_text())
def note_name(e,prefix):
    step=e.findtext(prefix+'-step')
    alter=int(e.findtext(prefix+'-alter','0'))
    return ('H' if step=='B' and not alter else step)+('#'*max(0,alter) or 'b'*max(0,-alter))
def chord(h):
    name=note_name(h.find('root'),'root')+SUFFIX[h.findtext('kind')]
    bass=h.find('bass')
    if bass is not None:name+='/'+note_name(bass,'bass')
    return name

def parse(path):
    doc=ET.parse(path).getroot()
    assert doc.tag=='score-partwise' and len(doc.findall('part'))==1,path
    measures=doc.findall('part/measure')
    fifths=int(doc.findtext('.//key/fifths','0'));mode=doc.findtext('.//key/mode','major')
    key=(MIN if mode=='minor' else MAJ)[fifths+7]+('m' if mode=='minor' else '')
    meter=[int(doc.findtext('.//time/'+x)) for x in ['beats','beat-type']]
    ident=IDS.get(path.stem,path.stem)
    catalog='international' if path.stem.startswith('intl-') else 'pl'
    if doc.find('.//key/mode') is None:
        key={'jezus-malusienki':'Am','gdy-sliczna-panna':'G','gore-gwiazda-jezusowi':'Gm'}.get(path.stem,key)
    tempo=next((float(s.get('tempo')) for s in doc.findall('.//sound') if s.get('tempo')),None)
    bpm=round(tempo/(1.5 if meter==[6,8] else 1)) if tempo else BPM.get(ident,90)
    verses=sorted({int(l.get('number','1')) for l in doc.findall('.//lyric')})
    div=1; starts=[Fraction(0)]; events=[]; patterns=[]; forward=None; repeat=None; end_lines=set()
    for i,m in enumerate(measures):
        cur=Fraction(0); es=[]; owners=set()
        d=m.findtext('attributes/divisions')
        if d:div=int(d)
        for e in m:
            if e.tag=='harmony':
                es.append((cur+Fraction(int(e.findtext('offset','0')),div),0,chord(e)))
            elif e.tag=='note':
                for l in e.findall('lyric'):
                    num=int(l.get('number','1'));owners.add(num)
                    if l.find("end-line") is not None:end_lines.add((i,cur,num))
                    es.append((cur,1,(num,l.findtext('syllabic'),l.findtext('text',''))))
                if e.find('chord') is None:cur+=Fraction(int(e.findtext('duration','0')),div)
            elif e.tag=='backup':cur-=Fraction(int(e.findtext('duration','0')),div)
            elif e.tag=='forward':cur+=Fraction(int(e.findtext('duration','0')),div)
        for r in m.findall('barline/repeat'):
            if r.get('direction')=='forward':forward=i
            else:
                assert repeat is None and int(r.get('times','2'))==2,path
                repeat=(forward or 0,i+1)
        assert cur>0,(path,i)
        starts.append(starts[-1]+cur)
        events.append(sorted(es,key=lambda e:(e[0],e[1])))
        patterns.append(owners)
    n=len(measures)
    # Suffix with shared lyric 1 (and occasionally a distinct last verse) is
    # a refrain. An explicit repeat/section takes precedence over inference.
    shared=next((i for i in range(1,n) if all(len(p)<len(verses) for p in patterns[i:]) and 1 in patterns[i] and len(verses)>1 and any(len(p)>1 for p in patterns[:i]) and all(p <= {1,verses[-1]} for p in patterns[i:]) and n-i>=3),None)
    section=next((i for i,m in enumerate(measures) if any('refren' in (w.text or '').lower() for w in m.findall('direction/direction-type/words'))),None)
    ref=WRITTEN_REF.get(path.stem,repeat[0] if repeat else section if section is not None else shared)
    if repeat:assert repeat[1]==n,(path,repeat)
    if ref is not None:assert 0<ref<n,(path,ref)
    line_text=[]; block_meta=[]; lyric_verses=[]
    for v in verses:
        # Only use verse 1 in the shared refrain where that verse is really
        # printed; never borrow words for an isolated missing syllable.
        wanted=[v if v in p else (1 if shared is not None and i>=shared and 1 in p else v) for i,p in enumerate(patterns)]
        lyric_verses.append(wanted)
        # When syllabic tags are incorrect, a whitespace-only hint can
        # repair word boundaries. Reject any discrepancy in source letters.
        current_events = [list(es) for es in events]
        if path.stem in WORD_HINTS:
            hint=WORD_HINTS[path.stem][verses.index(v)]
            words=re.findall(r'[^\W_]+',hint)
            word_starts=set();word_ends=set();length=0
            for word in words:
                word_starts.add(length);length+=len(word);word_ends.add(length)
            actual=''.join(val[2] for j,es in enumerate(events) for _,typ,val in es if typ==1 and val[0]==wanted[j])
            letters=lambda text: ''.join(x.lower() for x in text if x.isalnum())
            assert letters(actual)==letters(hint),(path.stem,v,letters(actual),letters(hint))
            offset=0
            for j,es in enumerate(current_events):
                for i,(onset,typ,val) in enumerate(es):
                    if typ==1 and val[0]==wanted[j]:
                        num,_,text=val
                        last=offset+len(letters(text))
                        syll=('single' if last in word_ends else 'begin') if offset in word_starts else ('end' if last in word_ends else 'middle')
                        es[i]=(onset,typ,(num,syll,text))
                        offset=last
        second=WRITTEN_REPEAT.get(path.stem)
        for label,start,end in [('Zwrotka '+str(v),0,ref or n)]+([('Refren',ref,second or n)] if ref is not None else [])+([('Refren (powt.)',second,n)] if second is not None else []):
            line_text.append('#'+label)
            line_meta=[]
            # Explicit MusicXML end-line marks are authoritative. Where a
            # phrase begins inside a measure, retain its exact quarter-note
            # start/end instead of rounding to the next bar.
            timed=[(starts[j]+onset,typ,val,j,onset) for j in range(start,end)
                   for onset,typ,val in current_events[j] if typ==0 or val[0]==wanted[j]]
            sung=[(t,j,onset,val) for t,typ,val,j,onset in timed if typ==1]
            if any((j,onset,val[0]) in end_lines for t,j,onset,val in sung):
                assert sung and (sung[-1][1],sung[-1][2],sung[-1][3][0]) in end_lines, (path,v,label)
                cuts=[starts[start]]
                for i,(t,j,onset,val) in enumerate(sung[:-1]):
                    if (j,onset,val[0]) in end_lines:
                        cuts.append(sung[i+1][0])
                cuts.append(starts[end])
                assert all(a<b for a,b in zip(cuts,cuts[1:])),(path,v,cuts)
                for a,b in zip(cuts,cuts[1:]):
                    pieces=[];prev=None
                    for t,typ,val,j,onset in timed:
                        if not a<=t<b:continue
                        if typ==0:pieces.append('['+val+']')
                        else:
                            _,syll,text=val
                            if prev in ('single','end') and syll in ('single','begin'):pieces.append(' ')
                            pieces.append(text.replace('_',' ').strip())
                            prev=syll
                    line_text.append(''.join(pieces).strip())
                    line_meta.append([bisect_right(starts,a)-1,bisect_left(starts,b),float(a),float(b)])
                block_meta.append({'verse':v,'lines':line_meta,'ref':label.startswith('Refren'),'optional':second is not None and start==second})
                continue
            # Group readable phrases, holding each for the real duration of
            # its measures (including pickup and instrumental bars).
            a=start
            span=4 if ident=='f' else 2 if ident in ('e','n') else 4 if meter[0]==2 else 2
            chord_count=0; expected_chords=0; actual_lyrics=[]; expected_lyrics=[]
            for j in range(start,end):
                expected_chords+=sum(typ==0 for _,typ,_ in events[j])
                expected_lyrics.extend(value[2] for _,typ,value in current_events[j] if typ==1 and value[0]==wanted[j])
            while a<end:
                b=min(end,a+span)
                if ident not in ('e','f','n'):
                    while b<end:
                        ls=[value for j in range(a,b) for _,typ,value in current_events[j] if typ==1 and value[0]==wanted[j]]
                        if not ls or ls[-1][1] in ('single','end'):break
                        b+=1
                ev=[(typ,val) for j in range(a,b) for _,typ,val in current_events[j] if typ==0 or val[0]==wanted[j]]
                hint=None
                if ident in HINTS:
                    offset=(v-1)*({'e':4,'f':6,'n':8}[ident])+a//span
                    if ident=='e' and a>=8:offset-=2
                    hint=HINTS[ident][offset]
                # Chords can occur between syllables or on a rest. Keep
                # every event and its ordering, even consecutive chords.
                pieces=[]; prev=None; chars=0; hint_letters=''; breaks={}
                if hint:
                    for ch in hint:
                        if ch.isalnum():hint_letters+=ch
                        else:breaks[len(hint_letters)]=breaks.get(len(hint_letters),'')+ch
                    actual=''.join(val[2] for typ,val in ev if typ==1)
                    assert re.sub(r'\W','',actual).lower()==hint_letters.lower(),(ident,v,a,actual,hint)
                for typ,val in ev:
                    if typ==0:
                        pieces.append('['+val+']');chord_count+=1
                    else:
                        _,syll,text=val;actual_lyrics.append(text)
                        if hint:
                            # Match each letter, using the old text only for
                            # casing, spaces and punctuation absent in XML.
                            for ch in text:
                                if not ch.isalnum():continue
                                pieces.append(breaks.get(chars,'')+hint_letters[chars]);chars+=1
                        else:
                            if prev in ('single','end') and syll in ('single','begin'):pieces.append(' ')
                            pieces.append(text.replace('_',' ').strip())
                        prev=syll
                if hint:pieces.append(breaks.get(chars,''))
                rendered=''.join(pieces).strip()
                line_text.append(rendered)
                line_meta.append([a,b])
                a=b
            assert chord_count==expected_chords and actual_lyrics==expected_lyrics,(path,v,label)
            block_meta.append({'verse':v,'lines':line_meta,'ref':label.startswith('Refren'),'optional':second is not None and start==second})
    return dict(id=ident,t=doc.findtext('work/work-title') or doc.findtext('movement-title'),k=key,meter=meter,bpm=bpm,
                catalog=catalog,language=doc.findtext("identification/miscellaneous/miscellaneous-field[@name='language']") or 'pl',score=path.name,sourceHash=hashlib.sha256(path.read_bytes()).hexdigest(),measureStarts=[float(t) for t in starts],
                lyricVerses=lyric_verses,verseNumbers=verses,refStart=ref,defaultRepeat=bool(repeat or path.stem in WRITTEN_REPEAT),
                writtenRepeat=path.stem in WRITTEN_REPEAT,l=line_text,form=block_meta,
                harmony={'status':'musicxml','source':path.name,'notation':'MusicXML'},
                **({'defaultSubdivision':DEFAULT_SUBDIVISION[ident]} if ident in DEFAULT_SUBDIVISION else {}))

def main():
    songs=sorted((parse(p) for p in DATA.glob('*.musicxml')),key=lambda s:s['id'])
    assert len({s['id'] for s in songs})==len(songs)
    assert sum(s['catalog']=='pl' for s in songs)==28
    assert all(s['catalog'] in ('pl','international') for s in songs)
    output='// Generated by scripts/sync_musicxml.py. Do not edit by hand.\nconst K = '+json.dumps(songs,ensure_ascii=False,separators=(',',':'))+';\n'
    path=DATA/'songs.js'
    if '--check' in sys.argv:
        assert path.read_text()==output, 'Run scripts/sync_musicxml.py to refresh catalogue'
    else:path.write_text(output)
    print(f'{len(songs)} scores, {sum(len(s["verseNumbers"]) for s in songs)} verses, {sum(len(s["measureStarts"])-1 for s in songs)} written measures')
if __name__=='__main__':main()
