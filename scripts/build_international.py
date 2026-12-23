"""Initial set of original lead-sheet arrangements of public-domain carols.

The melodies and historic words are traditional/public-domain; the simple
harmonizations, tempo choices and syllable placement are created for this app.
A slash in a note length means a fraction of a quarter-note; lower case pitch
letters indicate octave 5 (upper case octave 4). Each | is a real barline.
Each lyric phrase is explicitly underlaid, with _ denoting a melisma.
"""
from pathlib import Path
from fractions import Fraction as F
import re
from xml.etree import ElementTree as E

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/data'
DIV=8
KEYS={'C':(0,''),'G':(1,'F'),'D':(2,'FC'),'F':(-1,'B'),'Am':(0,''),'Em':(1,'F')}
DUR={F(1,4):('16th',0),F(1,2):('eighth',0),F(3,4):('eighth',1),F(1):('quarter',0),F(3,2):('quarter',1),F(2):('half',0),F(3):('half',1),F(4):('whole',0),F(6):('whole',1)}
def sub(p,t,v=None,**attrs):
    q=E.SubElement(p,t,attrs)
    if v is not None:q.text=str(v)
    return q
def note_spec(s):
    m=re.fullmatch(r"([A-Ga-gz])([#b]?)(,?)(?::([0-9./]+))?(~?)",s)
    assert m,s
    p,alter,low,num,tie=m.groups()
    return p,alter,low,F(num or 1),bool(tie)
def harmony(m,c,offset):
    root,kind=re.fullmatch(r"([A-G][#b]?)(m|7|dim)?",c).groups()
    h=sub(m,'harmony');rt=sub(h,'root');sub(rt,'root-step',root[0])
    if len(root)>1:sub(rt,'root-alter',1 if root[1]=='#' else -1)
    sub(h,'kind',{'m':'minor','7':'dominant','dim':'diminished',None:'major'}[kind])
    if offset:sub(h,'offset',int(offset*DIV))
def lyric_tokens(s):
    result=[];continuing=False
    for word in s.split():
        if word=='_':result.append(None);continue
        ended=not word.endswith('-')
        ss=[x for x in word.split('-') if x]
        for i,t in enumerate(ss):
            first=i==0 and not continuing
            last=i==len(ss)-1 and ended
            result.append((t,'single' if first and last else 'begin' if first else 'end' if last else 'middle'))
        continuing=not ended
    return result
def write_song(slug,title,composer,author,year,key,meter,bpm,notes,chords,phrases,verses,source,ref=None,chorus=None,language='en',dashed_slurs=(),rights=None,elision_spaces=False):
    bars=[b.split() for b in notes.strip().split('|')]
    chordbars=chords.strip().split('|')
    assert len(bars)==len(chordbars),(slug,len(bars),len(chordbars))
    root=E.Element('score-partwise',version='3.1')
    work=sub(root,'work');sub(work,'work-title',title)
    ident=sub(root,'identification');sub(ident,'creator',composer,type='composer');sub(ident,'creator',author,type='lyricist')
    sub(ident,'rights',rights or f'Public-domain underlying melody and historical lyrics ({year}); original lead-sheet arrangement for Koledy App.')
    misc=sub(ident,'miscellaneous');sub(misc,'miscellaneous-field',source,name='source');sub(misc,'miscellaneous-field',language,name='language')
    partlist=sub(root,'part-list');sp=sub(partlist,'score-part',id='P1');sub(sp,'part-name','Voice')
    part=sub(root,'part',id='P1');pitch_nodes=[];pending_tie=None;measure_len=F(meter[0]*4,meter[1])
    for i,(bar,cc) in enumerate(zip(bars,chordbars)):
        spec=[note_spec(x) for x in bar]
        total=sum(x[3] for x in spec)
        assert 0<total<=measure_len,(slug,i+1,total,measure_len)
        m=sub(part,'measure',number=str(i+1))
        if total!=measure_len:m.set('implicit','yes')
        if i==0:
            at=sub(m,'attributes');sub(at,'divisions',DIV);k=sub(at,'key');sub(k,'fifths',KEYS[key][0]);sub(k,'mode','minor' if key.endswith('m') else 'major')
            t=sub(at,'time');sub(t,'beats',meter[0]);sub(t,'beat-type',meter[1]);clef=sub(at,'clef');sub(clef,'sign','G');sub(clef,'line',2)
            d=sub(m,'direction',placement='above');dt=sub(d,'direction-type');met=sub(dt,'metronome');sub(met,'beat-unit','quarter');sub(met,'per-minute',bpm);sub(d,'sound',tempo=str(bpm))
        if i==ref:
            d=sub(m,'direction',placement='above');sub(sub(d,'direction-type'),'words','Refren')
        changes={}
        for ch in cc.split():
            c,_,at=ch.partition('@');changes[F(at or 0)]=c
        cur=F(0)
        for p,a,low,dur,tie_start in spec:
            if cur in changes:harmony(m,changes.pop(cur),0)
            n=sub(m,'note');tie_stop=pending_tie is not None
            if tie_stop:assert pending_tie==(p,a,low),(slug,i,p,pending_tie)
            pending_tie=(p,a,low) if tie_start else None
            if p=='z':sub(n,'rest')
            else:
                q=sub(n,'pitch');sub(q,'step',p.upper())
                alter=1 if a=='#' else -1 if a=='b' else (1 if KEYS[key][0]>0 and p.upper() in KEYS[key][1] else -1 if KEYS[key][0]<0 and p.upper() in KEYS[key][1] else 0)
                if alter:sub(q,'alter',alter)
                sub(q,'octave',(5 if p.islower() else 4)-(1 if low else 0));pitch_nodes.append(n)
            sub(n,'duration',int(dur*DIV))
            if tie_stop:sub(n,'tie',type='stop')
            if tie_start:sub(n,'tie',type='start')
            sub(n,'voice',1)
            typ,dots=DUR[dur];sub(n,'type',typ)
            for _ in range(dots):sub(n,'dot')
            if tie_stop or tie_start:
                no=sub(n,'notations')
                if tie_stop:sub(no,'tied',type='stop')
                if tie_start:sub(no,'tied',type='start')
            cur+=dur
        assert not changes,(slug,i+1,changes)
    assert pending_tie is None,slug
    assert sum(phrases)==len(pitch_nodes),(slug,sum(phrases),len(pitch_nodes))
    def assign(v,lines,start=0,lens=phrases):
        assert len(lens)==len(lines),(slug,v,len(lens),len(lines))
        ix=start
        for line,count in zip(lines,lens):
            ts=lyric_tokens(line)
            assert len(ts)==count,(slug,v,line,len(ts),count)
            last=max(i for i,t in enumerate(ts) if t)
            for j,t in enumerate(ts):
                if t is None:continue
                l=sub(pitch_nodes[ix+j],'lyric',number=str(v));sub(l,'syllabic',t[1]);sub(l,'text',t[0].replace('_',' ') if elision_spaces else t[0])
                if j==last:sub(l,'end-line')
            ix+=count
    if chorus:
        verse_lens=phrases[:len(verses[0])]
        chorus_lens=phrases[len(verses[0]):]
        assert ref is not None
        assert sum(verse_lens)==sum(len([n for n in m.findall('note') if n.find('pitch') is not None]) for m in part.findall('measure')[:ref]),slug
        for v,lines in enumerate(verses,1):assign(v,lines,lens=verse_lens)
        assign(1,chorus,start=sum(verse_lens),lens=chorus_lens)
    else:
        for v,lines in enumerate(verses,1):assign(v,lines)
    # A dashed slur can indicate an optional melisma for only some verses.
    for number,(start,end) in enumerate(dashed_slurs,1):
        assert 0<=start<end<len(pitch_nodes),slug
        for ix,kind in ((start,'start'),(end,'stop')):
            n=pitch_nodes[ix]
            no=n.find('notations')
            if no is None:
                no=E.Element('notations')
                first_lyric=n.find('lyric')
                if first_lyric is None:n.append(no)
                else:n.insert(list(n).index(first_lyric),no)
            attrs={'number':str(number),'type':kind}
            if kind=='start':attrs['line-type']='dashed'
            sub(no,'slur',**attrs)
    sub(sub(part[-1],'barline',location='right'),'bar-style','light-heavy')
    E.indent(root,space='  ')
    path=OUT/('intl-'+slug+'.musicxml')
    E.ElementTree(root).write(path,encoding='UTF-8',xml_declaration=True)
    print(path.name,len(bars),'bars',len(verses),'verses')

def main():
    # Gruber / Mohr, Young translation. 3/4, two measures per long phrase.
    write_song('silent-night','Silent Night','Franz Xaver Gruber','Joseph Mohr; English: John Freeman Young','1818/1859','C',[3,4],78,
      'G:1.5 A:.5 G | E:3 | G:1.5 A:.5 G | E:3 | d:2 d | B:3 | c:2 c | G:3 | A:2 A | c:1.5 B:.5 A | G:1.5 A:.5 G | E:3 | A:2 A | c:1.5 B:.5 A | G:1.5 A:.5 G | E:3 | d:2 d | f:1.5 d:.5 B | c:3 | e:2 z | c G E | G:1.5 F:.5 D | C:3~ | C:2 z',
      'C|C|C|C|G7|G7|C|C|F|F|C|C|F|F|C|C|G7|G7|C|Am|C|G7|C|C',[4,4,3,3,9,9,7,8],[
      ['Si- _ lent night,','Ho- _ ly night,','All is calm,','All is bright,','Round yon Vir- _ gin Moth-er and child,','Ho-ly In-fant so ten-der and mild,','Sleep in heav-en-ly peace, _','Sleep _ in heav-en-ly peace. _'],
      ['Si- _ lent night,','Ho- _ ly night,','Shep-herds quake','At the sight;','Glo-ries stream _ from heav-en a-far,','Heav-en-ly hosts sing Al-le-lu-ia,','Christ the Sav-ior is born! _','Christ _ the Sav-ior is born! _'],
      ['Si- _ lent night,','Ho- _ ly night,','Son of God,','Love’s pure light,','Ra-diant beams _ from Thy ho-ly face,','With the dawn of re-deem-ing grace, _','Je-sus Lord at Thy birth, _','Je-sus Lord at Thy _ birth. _']
      ],'Hymnal and Order of Service (1901), no. 29; traditional STILLE NACHT melody, own lead sheet.')
    # The traditional Welsh melody, English words by Thomas Oliphant (1862).
    write_song('deck-the-halls','Deck the Halls','Traditional Welsh (Nos Galan)','Thomas Oliphant','1862','D',[4,4],112,
      'A:1.5 G:.5 F E | D E F D | E:.5 F:.5 G:.5 E:.5 F:1.5 E:.5 | D C D:2 | A:1.5 G:.5 F E | D E F D | E:.5 F:.5 G:.5 E:.5 F:1.5 E:.5 | D C D:2 | E:1.5 F:.5 G E | F:1.5 G:.5 A E | F:.5 G:.5 A B:.5 c:.5 d | c B A:2 | A:1.5 G:.5 F E | D E F D | B:.5 B:.5 B:.5 B:.5 A:1.5 G:.5 | F E D:2',
      'D|D|A7 D@2|D A7@1 D@2|D|Bm|A7 D@2|D A7@1 D@2|A7|D|D G@2|A7|D|D|G D@2|D A7@1 D@2',[8,9,8,9,8,9,8,9],[
      ['Deck the halls with boughs of hol-ly,','Fa la la la la la la la la!','’Tis the sea-son to be jol-ly,','Fa la la la la la la la la!','Don we now our gay ap-par-el,','Fa la la la la la la la la!','Troll the an-cient Yule-tide car-ol,','Fa la la la la la la la la!'],
      ['See the blaz-ing Yule be-fore us,','Fa la la la la la la la la!','Strike the harp and join the chor-us,','Fa la la la la la la la la!','Fol-low me in mer-ry meas-ure,','Fa la la la la la la la la!','While I tell of Yule-tide treas-ure,','Fa la la la la la la la la!'],
      ['Fast a-way the old year pass-es,','Fa la la la la la la la la!','Hail the new, ye lads and lass-es,','Fa la la la la la la la la!','Sing we joy-ous all to-geth-er,','Fa la la la la la la la la!','Heed-less of the wind and weath-er,','Fa la la la la la la la la!']
      ],'Historic Nos Galan melody; Thomas Oliphant, Welsh Melodies (1862); own harmony.')
    # MUELLER: G-major melody, harmony and lyric variants transcribed from
    # the user's four-system reference score. No chord is printed on the pickup.
    write_song('away-in-a-manger','Away in a Manger','James R. Murray (MUELLER)','Anonymous; John T. McFarland (v. 3 traditionally attributed)','1885–1892','G',[3,4],96,
      'd | d:1.5 c:.5 B | B A G | G F E | D:2 D | D:1.5 E:.5 D | D A F | E D G | B:2 d | d:1.5 c:.5 B | B A G | G F E | D:2 D | c:1.5 B:.5 A | B A G | A E F | G:2',
      '|G|G|C|G|D7|D7|G|G|G|G|C|G|D7|G|Am D7@2|G',[11,11,11,11],[
      ['A-way in a man-ger, no crib for a bed,','The lit-tle Lord Je-sus laid down His sweet head.','The stars in the sky _ looked down where He lay,','The lit-tle Lord Je-sus a-sleep on the hay.'],
      ['The cat-tle are low-ing, the Ba-by a-wakes,','But lit-tle Lord Je-sus, no cry-ing He makes.','I love Thee, Lord Je-sus, look down from the sky,','And stay by my cra-dle till morn-ing is nigh.'],
      ['Be near me, Lord Je-sus, I ask Thee to stay,','Close by me for-ev-er, and love me, I pray.','Bless all the dear chil-dren in Thy ten-der care,','And take us to heav-en to live with Thee there.']
      ],'MUELLER (James R. Murray); melody, chords, and three lyric variants transcribed from the user-supplied reference score.',dashed_slurs=((26,27),),rights='Public-domain underlying melody and historic text; reference arrangement supplied by user, transcribed for Koledy App.')
    # Tempus adest floridum, 1582; J. M. Neale's 1853 verses.
    write_song('good-king-wenceslas','Good King Wenceslas','Traditional (Tempus adest floridum)','John Mason Neale','1582/1853','G',[4,4],112,
      'G G G A | G G D:2 | E D E F | G:2 G:2 | G G G A | G G D:2 | E D E F | G:2 G:2 | d c B A | B A G:2 | E D E F | G:2 G:2 | D D E F | G G A:2 | d c B A | G:2 c:2 | G:4',
      'G|G|C D7@2|G|G|G|C D7@2|G|G D@2|G|C D7@2|G|D7|G D7@2|G D7@2|G C@2|G',[7,6,7,6,7,6,7,7],[
      ['Good King Wen-ces-las looked out,','On the feast of Ste-phen,','When the snow lay round a-bout,','Deep and crisp and e-ven;','Bright-ly shone the moon that night,','Though the frost was cru-el,','When a poor man came in sight,','Gath-’ring win-ter fu- _ el.'],
      ['Hith-er page and stand by me,','If thou know’st it, tell-ing,','Yon-der peas-ant, who is he?','Where and what his dwell-ing?','Sire, he lives a good league hence,','Un-der-neath the moun-tain,','Right a-gainst the for-est fence,','By Saint Ag-nes’ foun- _ tain.'],
      ['Bring me flesh and bring me wine,','Bring me pine logs hith-er,','Thou and I will see him dine,','When we bear them thith-er.','Page and mon-arch forth they went,','Forth they went to-geth-er,','Through the rude wind’s wild la-ment,','And the bit-ter weath- _ er.'],
      ['Sire, the night is dark-er now,','And the wind blows strong-er,','Fails my heart, I know not how,','I can go no long-er.','Mark my foot-steps, good my page,','Tread thou in them bold-ly,','Thou shalt find the win-ter’s rage','Freeze thy blood less cold- _ ly.'],
      ['In his mas-ter’s steps he trod,','Where the snow lay dint-ed;','Heat was in the ver-y sod','Which the saint had print-ed.','There-fore, Chris-tian men, be sure,','Wealth or rank pos-sess-ing,','Ye who now will bless the poor,','Shall your-selves find bless- _ ing.']
      ],'Piae Cantiones (1582); J. M. Neale, Carols for Christmas-Tide (1853); own harmony.')
    # O Tannenbaum: historic German stanza set, not a modern translation.
    write_song('o-tannenbaum','O Tannenbaum','Traditional German','Ernst Anschütz','1824','D',[3,4],110,
      'A, | D:.75 D:.25 D E | F:.75 F:.25 F:1.5 F:.5 | E:.5 F:.5 G C | E D A, | D:.75 D:.25 D E | F:.75 F:.25 F:1.5 F:.5 | E:.5 F:.5 G C | E D z:.5 A:.5 | A:.5 F:.5 B:1.5 A:.5 | A:.5 G:.5 G:1.5 G:.5 | G:.5 E:.5 A:1.5 G:.5 | G:.5 F:.5 F A, | D:.75 D:.25 D E | F:.75 F:.25 F:1.5 F:.5 | E:.5 F:.5 G C | E D',
      'D|D|D|A7|D|D|D|A7|D|D|G|A7|D|D|D|A7|D',[8,7,8,7,8,8,8,7],[
      ['O Tan-nen-baum, o Tan-nen-baum,','Wie treu sind dei-ne Blät-ter!','O Tan-nen-baum, o Tan-nen-baum,','Wie treu sind dei-ne Blät-ter!','Du grünst nicht nur zur Som-mer-zeit,','Nein, auch im Win-ter, wenn es schneit.','O Tan-nen-baum, o Tan-nen-baum,','Wie treu sind dei-ne Blät-ter!'],
      ['O Tan-nen-baum, o Tan-nen-baum,','Du kannst mir sehr ge-fal-len!','O Tan-nen-baum, o Tan-nen-baum,','Du kannst mir sehr ge-fal-len!','Wie oft hat nicht zur Weih-nachts-zeit','Ein Baum von dir mich hoch er-freut!','O Tan-nen-baum, o Tan-nen-baum,','Du kannst mir sehr ge-fal-len!'],
      ['O Tan-nen-baum, o Tan-nen-baum,','Dein Kleid will mich was leh-ren:','O Tan-nen-baum, o Tan-nen-baum,','Dein Kleid will mich was leh-ren:','Die Hoff-nung und Be-stän-dig-keit','Gibt Trost und Kraft zu je-der Zeit.','O Tan-nen-baum, o Tan-nen-baum,','Dein Kleid will mich was leh-ren:']
      ],'Ernst Anschütz (1824); traditional German melody; own harmony.',language='de')
    # Standard Mendelssohn/Cummings melody; historical Wesley words.
    write_song('hark-the-herald','Hark! The Herald Angels Sing','Felix Mendelssohn; adapted by William H. Cummings','Charles Wesley','1739/1856','G',[4,4],106,
      'D G G:1.5 F:.5 | G B B A | d d d:1.5 c:.5 | B A B:2 | D G G:1.5 F:.5 | G B B A | d A A:1.5 G:.5 | F E D:2 | d d d G | c B B A | d d d G | c B B A | e e e d | c B c:2 | A B:.5 c:.5 d:1.5 G:.5 | G A B:2 | e e e d | c B c:2 | A B:.5 c:.5 d:1.5 G:.5 | G A G:2',
      'G D7@2|G D7@2|G C@2|D7 G@2|G D7@2|G|D7|D7|G|C D7@2|G|C D7@2|C|Am|D7 G@2|C D7@1 G@2|C|Am|D7 G@2|C D7@1 G@2',[8,7,8,7,8,8,7,8,7,8],[
      ['Hark! the her-ald an-gels sing, _','Glo-ry to the new-born King!','Peace on earth and mer-cy mild, _','God and sin-ners rec-on-ciled!','Joy-ful, all ye na-tions rise; _','Join the tri-umph of the skies; _','With th’an-gel-ic host pro-claim,','Christ is _ born in Beth-le-hem!'],
      ['Christ, by high-est heav’n a-dored, _','Christ, the ev-er-last-ing Lord!','Late in time be-hold Him come, _','Off-spring of the Vir-gin’s womb.','Veiled in flesh the God-head see; _','Hail th’in-car-nate De-i-ty; _','Pleased as man with us to dwell,','Je-sus _ our Im-man-u-el.'],
      ['Hail the heav’n-born Prince of Peace! _','Hail the Sun of Right-eous-ness!','Light and life to all He brings, _','Ris’n with heal-ing in His wings.','Mild He lays His glo-ry by, _','Born that we no more may die, _','Born to raise us from the earth,','Born to _ give us sec-ond birth.']
      ],'Wesley (1739), Mendelssohn (1840), Cummings (1856); public-domain hymn MENDELSSOHN, own harmony.',ref=16,chorus=['Hark! the her-ald an-gels sing,','Glo-ry _ to the new-born King!'])
    # Familiar traditional tune; simple sing-along choice, one verse and complete chorus.
    write_song('jingle-bells','Jingle Bells','James Lord Pierpont','James Lord Pierpont','1857','G',[4,4],124,
      'D B A G | D:3 D:.5 D:.5 | D B A G | E:4 | E c B A | F:3 z | d d c A | B:4 | D B A G | D:3 z | D B A G | E:3 z | E c B A | d d d d | e d c A | G:4 | B B B:2 | B B B:2 | B d G:1.5 A:.5 | B:4 | c c c:1.5 c:.5 | c B B B:.5 B:.5 | B A A B | A:2 d:2 | B B B:2 | B B B:2 | B d G:1.5 A:.5 | B:4 | c c c:1.5 c:.5 | c B B B:.5 B:.5 | d d c A | G:2 z:2',
      'G|G|G|C|Am|D7|D7|G|G|G|G|C|Am|G|D7|G|G|G|G|G|C|G|A7|D7|G|G|G|G|C|G|D7|G',[5,7,5,5,5,5,7,6,6,5,7,8,6,5,7,7],[
      ['Dash-ing through the snow,','In a one horse o-pen sleigh,','O’er the fields we go,','Laugh-ing all the way,','Bells on bob-tail ring,','Mak-ing spir-its bright,','Oh what fun it is to sing','A sleigh-ing song to-night!']
      ],'James Lord Pierpont, The One Horse Open Sleigh (1857); commonly sung melody, own harmony.',ref=16,chorus=['Jin-gle bells, jin-gle bells,','Jin-gle all the way!','Oh what fun it is to ride','In a one horse o-pen sleigh, hey!','Jin-gle bells, jin-gle bells,','Jin-gle all the way!','Oh what fun it is to ride','In a one horse o-pen sleigh!'])
    # Traditional English tune. At the chorus anacrusis, retain both partial measures.
    write_song('we-wish-you','We Wish You a Merry Christmas','Traditional English','Traditional English','Traditional','G',[3,4],142,
      'D | G G:.5 A:.5 G:.5 F:.5 | E C E | A A:.5 B:.5 A:.5 G:.5 | F D D | B B:.5 c:.5 B:.5 A:.5 | G E D:.5 D:.5 | E A F | G:2 | D | G G G | F:2 F | G F E | D:2 A | B A G | d D D:.5 D:.5 | E A F | G:2',
      'D7|G|C|Am|D7|G|Em|Am D7@2|G|D7|G|D7|C|D7|G|D7|Am D7@2|G',[8,8,8,6,10,12],[
      ['We wish you a mer-ry Christ-mas,','We wish you a mer-ry Christ-mas,','We wish you a mer-ry Christ-mas,','And a hap-py New Year!'],
      ['Oh bring us some fig-gy pud-ding,','Oh bring us some fig-gy pud-ding,','Oh bring us some fig-gy pud-ding,','And a cup of good cheer.'],
      ['We won’t go un-til we get some,','We won’t go un-til we get some,','We won’t go un-til we get some,','So bring some out right here.']
      ],'Traditional West Country English carol; traditional stanza set; own harmony.',ref=9,chorus=['Good tid-ings we bring to you and your kin,','Good tid-ings for Christ-mas and a hap-py New Year!'])
    # ANTIOCH, Lowell Mason (1836); the descending melismas are explicit.
    write_song('joy-to-the-world','Joy to the World','Lowell Mason (ANTIOCH)','Isaac Watts','1719/1836','D',[2,4],116,
      'd c:.75 B:.25 | A:1.5 G:.5 | F E | D:1.5 A:.5 | B:1.5 B:.5 | c:1.5 c:.5 | d:2~ | d:1.5 d:.5 | d:.5 c:.5 B:.5 A:.5 | A:.75 G:.25 F:.5 d:.5 | d:.5 c:.5 B:.5 A:.5 | A:.75 G:.25 F:.5 F:.5 | F:.5 F:.5 F:.5 F:.25 G:.25 | A:1.5 G:.25 F:.25 | E:.5 E:.5 E:.5 E:.25 F:.25 | G:1.5 F:.25 E:.25 | D:.5 d:1 B:.5 | A:.75 G:.25 F:.5 G:.5 | F E | D:2',
      'D|D|D A7@1|D|G|A7|D|D|D|D|D|D|D|D|A7|A7|D|D|D A7@1|D',[8,7,16,7,8,12],[
      ['Joy to the world, the Lord is come;','Let earth re-ceive her King; _','Let ev-’ry _ heart _ _ _ pre-pare _ Him _ room, _ _','And heav-en and na-ture sing,','And _ heav-en and na-ture sing,','And _ heav-en, and heav- _ en, and na-ture sing.'],
      ['Joy to the earth, the Sav-ior reigns;','Let men their songs em-ploy; _','While fields and _ floods, _ _ _ rocks, hills _ and _ plains, _ _','Re-peat _ the sound-ing joy,','Re- _ peat _ the sound-ing joy,','Re- _ peat, re-peat, _ the _ sound-ing _ joy.'],
      ['No more let sins and sor-rows grow,','Nor thorns in-fest the ground; _','He comes to _ make _ _ _ His bless- _ ings _ flow, _ _','Far as _ the curse is found,','Far _ as _ the curse is found,','Far _ as, far as, _ the _ curse _ is found.'],
      ['He rules the world with truth and grace,','And makes the na-tions prove _','The glo-ries _ of _ _ _ His right- _ eous- _ ness, _ _','And won-ders of His love, _','And _ won-ders of His love, _','And _ won-ders, won-ders _ of _ His _ love.']
      ],'Isaac Watts, Psalms of David (1719); Lowell Mason, ANTIOCH (1836); own harmony.')
    # ADESTE FIDELES (John Wade, 18th century); English Oakeley text.
    write_song('o-come-all-ye-faithful','O Come, All Ye Faithful','Attributed to John Francis Wade','Frederick Oakeley, translation','1751/1841','G',[4,4],110,
      'G | G:2 D G | A:2 D:2 | B A B c | B:2 A G | G:2 F E | F G A B | F:2 E:1.5 D:.5 | D:3 z | d:2 c B | c:2 B:2 | A B G A | F:1.5 E:.5 D | G | G F G A | G:2 D B | B A B c | B:2 A B | c B A G | F:2 G c | B:2 A:1.5 G:.5 | G:3',
      'G|G|D7|G C@3|G|Em|D7|D7|D|G|C G@2|D7|D7|G|G D7@1 G@2 D7@3|G|G D7@1 G@2 D7@3|G|C G@1 D7@2|D7 G@2 C@3|G D7@2|G',[12,12,12,7,7,12],[
      ['O come, all ye faith-ful, joy-ful and tri-um-phant,','O come ye, O come ye to Beth-le-hem, _ _','Come and be-hold Him, born the King of an-gels; _'],
      ['Sing, choirs _ of an-gels, sing in ex-ul-ta-tion,','Sing, all ye cit-i-zens of heav-en a-bove; _','Glo-ry to God, all glo-ry in the high-est; _'],
      ['Yea, Lord, _ we greet Thee, born this hap-py morn-ing,','Je-sus, to Thee be all glo-ry giv-en; _ _','Word of the Fa-ther, now in flesh ap-pear-ing; _']
      ],'ADESTE FIDELES, Wade (1751), Oakeley (1841); own harmony.',ref=13,chorus=['O come, let us a-dore Him,','O come, let us a-dore Him,','O come, let us a-dore Him, Christ the Lord! _ _'])
    more_carols()
    final_carols()

# Additional historical carols. Melodic transcriptions have their source in
# each MusicXML file; harmonies and syllabic alignment are prepared here.
def more_carols():
    write_song('angels-we-have-heard','Angels We Have Heard on High','Traditional French (GLORIA)','Traditional French; English: James Chadwick','1855/1862','G',[4,4],100,
      'B B B d | d:1.5 c:.5 B:2 | B A B d | B:1.5 A:.5 G:2 | B B B d | d:1.5 c:.5 B:2 | B A B d | B:1.5 A:.5 G:2 | d:2 e:.5 d:.5 c:.5 B:.5 | c:2 d:.5 c:.5 B:.5 A:.5 | B:2 c:.5 B:.5 A:.5 G:.5 | A:1.5 F:.5 D:2 | G A B c | B:2 A:2 | d:2 e:.5 d:.5 c:.5 B:.5 | c:2 d:.5 c:.5 B:.5 A:.5 | B:2 c:.5 B:.5 A:.5 G:.5 | A:1.5 F:.5 D:2 | G A B c | B:2 A:2 | G:4',
      'G|C G@2|G D@1 G@2|G D7@3/2 G@2|Em|C G@2|G D@1 G@2|G D7@3/2 G@2|G Em@2|Am D7@2|G C@2|D7|G D@1 G@2 C@3|G D7@2|G Em@2|Am D7@2|G C@2|D7|G D@1 G@2 C@3|G D7@2|G',
      [7,7,7,7,24,25],[
      ['An-gels we have heard on high,','Sweet-ly sing-ing o’er the plains,','And the moun-tains in re-ply','Ech-o-ing their joy-ous strains.'],
      ['Shep-herds, why this ju-bi-lee?','Why your joy-ous strains pro-long?','What the glad-some tid-ings be','Which in-spire your heav’n-ly song?'],
      ['Come to Beth-le-hem and see','Him whose birth the an-gels sing;','Come, a-dore on bend-ed knee,','Christ the Lord, the new-born King.'],
      ['See Him in a man-ger laid,','Whom the choirs of an-gels praise;','Ma-ry, Jo-seph, lend your aid,','While our hearts in love we raise.']
      ],'Traditional French GLORIA; James Chadwick (1862); melody checked against Douglas D. Anderson public-domain ABC transcription, Angels_We_Have_Heard_On_High, John Chambers ABC collection (abcnotation.com).',ref=8,chorus=['Glo- _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ ri-a, in ex-cel-sis De-o!','Glo- _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ ri-a, in ex-cel-sis De- _ o!'])
    write_song('god-rest-ye-merry','God Rest Ye Merry, Gentlemen','Traditional English','Traditional English','1833','Am',[4,4],108,
      'A, | A, E E D | C B, A, G, | A, B, C D | E:3 A, | A, E E D | C B, A, G, | A, B, C D | E:2 z E | F D E F | G A E D | C A, B, C | D:2 | C D | E:2 F E | E D C B, | A,:2 C:.5 B,:.5 A, | D:2 C D | E F G A | E D C B, | A,:3',
      'Am|Am Dm@3|Am E7@1 Am@2 G@3|Am G@1 C@2 Dm@3|E7 Am@3|Am Dm@3|Am E7@1 Am@2 G@3|Am G@1 C@2 Dm@3|E7|Dm|G Am@2|Am E7@2 Am@3|Dm|Dm|Am Dm@2 Am@3|Am G@1 C@2 E7@3|Am|Dm|Am F@1 G@2 Am@3|Am Dm@1 Am@2 E7@3|Am',
      [8,6,8,6,8,6,10,4,11],[
      ['God rest ye mer-ry, gen-tle-men,','Let noth-ing you dis-may,','For Je-sus Christ our Sav- _ iour','Was born up-on this day,','To save us all from Sa-tan’s pow’r,','When we were gone a-stray.'],
      ['From God our heav’n-ly Fa- _ ther','A bless-ed an-gel came;','And un-to cer-tain shep- _ herds','Brought tid-ings of the same,','How that in Beth-le-hem was born','The Son of God by name.'],
      ['The shep-herds at those tid- _ ings','Re-joic-ed much in mind,','And left their flocks a-feed- _ ing','In tem-pest, storm and wind,','And went to Beth-le-hem straight-way','This bless-ed Babe to find.'],
      ['But when to Beth-le-hem they came,','Where-at this In-fant lay,','They found Him in a man- _ ger','Where ox-en feed on hay;','His moth-er Ma-ry kneel- _ ing','Un-to the Lord did pray.'],
      ['Now to the Lord sing prais- _ es','All you with-in this place,','And with true love and broth-er-hood','Each oth-er now em-brace;','This ho-ly tide of Christ- _ mas','All oth-er doth de-face.']
      ],'Traditional English carol, William Sandys, Christmas Carols Ancient and Modern (1833); familiar melody cross-checked against Sing, Dance and Play ABC transcription; own harmony.',ref=13,chorus=['O tid-ings of com-fort and _ _ joy,','com-fort and joy,','O tid-ings of com-fort and _ _ _ joy.'])
    write_song('first-noel','The First Noel','Traditional English','Traditional English','1833','D',[3,4],96,
      'F:.5 E:.5 | D:1.5 E:.5 F:.5 G:.5 | A:2 B:.5 c:.5 | d c B | A:2 B:.5 c:.5 | d c B | A B c | d A G | F:2 F:.5 E:.5 | D:1.5 E:.5 F:.5 G:.5 | A:2 B:.5 c:.5 | d c B | A:2 B:.5 c:.5 | d c B | A B c | d A G | F:2 | F:.5 E:.5 | D:1.5 E:.5 F:.5 G:.5 | A:2 d:.5 c:.5 | B:2 B | A:3 | d c B | A B c | d A G | F:2',
      'D|D|D|Bm G@2|D|G|D A7@2|D A7@2|D|D|D|Bm G@2|D|G|D A7@2|D A7@2|D|D|D|D|G|D|Bm G@2|D A7@2|D A7@2|D',
      [13,12,13,12,12,10],[
      ['The _ first _ No-el the an-gel did _ _ say,','Was to cer-tain poor shep-herds in fields as they lay;','In _ fields _ where _ they lay _ keep-ing their sheep,','On a cold win-ter’s night _ that was _ so deep.'],
      ['They _ looked _ up _ and saw _ _ a _ star,','Shin-ing in the East _ be-yond them _ _ far,','And _ to _ the _ earth it _ gave _ great light,','And so it con-tin-ued both day and _ _ night.'],
      ['And _ by _ the _ light of _ that _ same star,','Three wise men came from coun-try far _ _ _ _,','To _ seek _ for _ a King _ was their in-tent,','And to fol-low the star wher-ev-er it _ went.'],
      ['This _ star _ drew _ nigh to _ the north- _ west,','O’er _ Beth-le-hem it took _ its _ _ rest.','And _ there _ it _ did both _ stop _ and stay,','Right o-ver the place where _ Je-sus _ _ lay.'],
      ['Then _ en- _ tered _ in those _ wise _ men three,','Full rev-’rent-ly up-on their _ bend-ed _ knee,','And _ of- _ fered _ there in _ His _ pres-ence,','Their gold and myrrh and frank-in- _ cense. _ _ _'],
      ['Then _ let _ us _ all with _ one _ ac-cord,','Sing prais-es to our heav’n-ly _ Lord. _ _ _,','That _ hath _ made _ heav’n and _ earth _ of naught,','And with His blood man-kind _ hath _ _ _ bought.']
      ],'Traditional English carol, Sandys (1833); traditional melody cross-checked against First Noel [D,w], Thornton Rose ABC transcription, John Chambers collection; own harmony.',ref=17,chorus=['No-el, _ _ No- _ el, No- _ el, No-el,','Born is the King _ of Is-ra- _ el.'])
    # Greensleeves, common traditional minor variant. The verse and refrain
    # are written out with the verse's anacrusis as a separate partial bar.
    write_song('what-child-is-this','What Child Is This?','Traditional English (Greensleeves)','William Chatterton Dix','16th century/1865','Em',[6,8],132,
      'E:.5 | G A:.5 B:.75 c:.25 B:.5 | A F:.5 D:.75 E:.25 F:.5 | G E:.5 E:.75 D:.25 E:.5 | F:1.5 B,:1 E:.5 | G A:.5 B:.75 c:.25 B:.5 | A F:.5 D:.75 E:.25 F:.5 | G:.75 F:.25 E:.5 D#:.5 D#:1 | E:1.5 E:1.5 | d:1.5 d:.75 c:.25 B:.5 | A F:.5 D:.75 E:.25 F:.5 | G E:.5 E:.75 D:.25 E:.5 | F:1 D#:.5 B,:1.5 | d:1.5 d:.75 c:.25 B:.5 | A F:.5 D:.75 E:.25 F:.5 | G:.75 F:.25 E:.5 D#:.5 D#:1 | E:1.5 E:1',
      'Em|Em|D|Em|B7 Em@5/2|Em|D|Em B7@3/2|Em|G|D|Em|B7|G|D|Em B7@3/2|Em',
      [11,7,11,7,9,8,9,7],[
      ['What Child is this, _ who laid to rest, _ _','On Ma-ry’s lap is sleep-ing?','Whom an-gels greet _ with an-thems sweet, _ _','While shep-herds watch are keep-ing?'],
      ['Why lies He in _ such mean es-tate, _ _','Where ox and ass are feed-ing?','Good Chris-tian, fear, _ for sin-ners here, _ _','The si-lent Word is plead-ing.'],
      ['So bring Him in- _ cense, gold, and myrrh, _ _','Come peas-ant, King, to own Him;','The King of kings _ sal-va-tion brings, _ _','Let lov-ing hearts en-throne Him.']
      ],'Greensleeves, traditional English melody; William Chatterton Dix (1865). Traditional melody checked against John Chambers ABC collection What Child Is This? (Greensleeves); own harmony.',ref=9,chorus=['This, this _ is Christ the King, _ _','Whom shep-herds guard and an-gels sing;','Haste, haste _ to bring Him laud, _ _','The Babe, the Son of Ma-ry.'])
    write_song('once-in-royal-davids-city','Once in Royal David’s City','Henry John Gauntlett (IRBY)','Cecil Frances Alexander','1848/1849','C',[4,4],96,
      'G B c:1.5 c:.5 | c:.5 B:.5 c:.5 d:.5 d c | c e g:1.5 e:.5 | e:.5 d:.5 c:.5 B:.5 c:2 | G B c:1.5 c:.5 | c:.5 B:.5 c:.5 d:.5 d c | c e g:1.5 e:.5 | e:.5 d:.5 c:.5 B:.5 c:2 | a a g:1.5 c:.5 | f f e e | a a g:1.5 e:.5 | e:.5 d:.5 c:.5 B:.5 c:2',
      'C|C G7@3/2 C@3|C|C G7@3/2 C@2|C|C G7@3/2 C@3|C|C G7@3/2 C@2|F|F C@2|F C@2|C G7@3/2 C@2',
      [10,9,10,9,8,9],[
      ['Once in roy-al Da- _ vid’s _ ci-ty,','Stood a low-ly cat- _ tle _ shed,','Where a moth-er laid _ her _ Ba-by','In a man-ger for _ His _ bed:','Ma-ry was that moth-er mild, _','Je-sus Christ, her lit- _ tle _ child.'],
      ['He came down to earth _ from _ heav-en,','Who is God and Lord _ of _ all,','And His shel-ter was _ a _ sta-ble,','And His cra-dle was _ a _ stall;','With the poor, and mean, and low-ly,','Lived on earth our Sav-iour _ ho-ly.'],
      ['And through all His won- _ drous _ child-hood,','He would hon-our and _ o- _ bey,','Love and watch the low- _ ly _ maid-en,','In whose gen-tle arms _ He _ lay:','Chris-tian chil-dren all must be _','Mild, o-be-di-ent, good _ as He.'],
      ['For He is our child- _ hood’s _ pat-tern;','Day by day, like us, _ He _ grew;','He was lit-tle, weak, _ and _ help-less,','Tears and smiles, like us _ He _ knew;','And He cares when we are sad, _','And He shares when we _ are _ glad.'],
      ['And our eyes at last _ shall _ see Him,','Through His own re-deem- _ ing _ love;','For that Child so dear _ and _ gen-tle','Is our Lord in heav’n _ a- _ bove,','And He leads His chil-dren on _','To the place where He _ is _ gone.'],
      ['Not in that poor low- _ ly _ sta-ble,','With the ox-en stand- _ ing _ by,','We shall see Him; but _ in _ heav-en,','Set at God’s right hand _ on _ high;','When like stars His chil-dren crowned _','All in white shall wait _ a- _ round.']
      ],'Cecil Frances Alexander (1848); Henry John Gauntlett, IRBY (1849). Melody checked against Once In Royal David’s City (Dmaj), John Chambers ABC collection; transposed and harmonized independently.')
    # Traditional FOREST GREEN melody (not a copy of the twentieth-century
    # Vaughan Williams harmonization); English text by Phillips Brooks.
    write_song('o-little-town-of-bethlehem','O Little Town of Bethlehem','Traditional English (FOREST GREEN)','Phillips Brooks','1868; traditional tune','G',[4,4],88,
      'D | G G G A | B:.5 A:.5 B:.5 c:.5 d B | c B:.5 G:.5 A A | G:3 D | G G G A | B:.5 A:.5 B:.5 c:.5 d B | c B:.5 G:.5 A A | G:3 G:.5 B:.5 | d:1.5 e:.5 d:.5 c:.5 B:.5 A:.5 | G:.5 A:.5 B:.5 c:.5 d D | G B A G | D:2 z D | G G G A | B:.5 A:.5 B:.5 c:.5 d B | c B:.5 G:.5 A A | G:3',
      'G|G|G|C D7@2|G|G|G|C D7@2|G|G|C G@2|G D7@2|D7|G|G|C D7@2|G',
      [10,7,10,7,13,6,10,7],[
      ['O lit-tle town of Beth- _ le- _ hem,','How still _ we see thee lie!', 'A-bove thy deep and dream- _ less _ sleep,','The si- _ lent stars go by.','Yet _ in thy dark _ streets _ shin- _ _ _ eth','The ev-er-last-ing Light;','The hopes and fears of all _ the _ years','Are met _ in thee to-night.'],
      ['For Christ is born of Ma- _ ry, _ _','And gath- _ ered all a-bove,','While mor-tals sleep, the an- _ gels _ keep','Their watch of won-der-ing love.','O _ morn-ing stars _ to- _ geth- _ _ _ er,','Pro-claim the ho-ly birth,','And prais-es sing to God _ the _ King,','And peace _ to men on earth.'],
      ['How si-lent-ly, how si- _ lent- _ ly,','The won- _ drous gift is giv’n!','So God im-parts to hu- _ man _ hearts','The bless- _ ings of His heav’n.','No _ ear may hear _ His _ com- _ _ _ ing,','But in this world of sin,','Where meek souls will re-ceive _ Him _ still,','The dear _ Christ en-ters in.'],
      ['O ho-ly Child of Beth- _ le- _ hem,','De-scend _ to us, we pray;','Cast out our sin and en- _ ter _ in,','Be born _ in us to-day.','We _ hear the Christ- _ mas _ an- _ _ _ gels','The great glad tid-ings tell;','O come to us, a-bide _ with _ us,','Our Lord _ Em-man-u-el!']
      ],'Phillips Brooks (1868). Traditional English FOREST GREEN melody compared with ABC tune index; no borrowing of the Vaughan Williams harmonization.')
    write_song('ding-dong-merrily','Ding Dong! Merrily on High','Thoinot Arbeau (Branle de l’Official)','George Ratcliffe Woodward','1589/1924','G',[4,4],112,
      'G G A:.5 G:.5 F:.5 E:.5 | D:3 D | E G G F | G:2 G:2 | G G A:.5 G:.5 F:.5 E:.5 | D:3 D | E G G F | G:2 G:2 | d:1.5 c:.5 B:.5 c:.5 d:.5 B:.5 | c:1.5 B:.5 A:.5 B:.5 c:.5 A:.5 | B:1.5 A:.5 G:.5 A:.5 B:.5 G:.5 | A:1.5 G:.5 F:.5 G:.5 A:.5 F:.5 | G:1.5 F:.5 E:.5 F:.5 G:.5 E:.5 | F:1.5 E:.5 D D | E G G F | G:4',
      'G D7@2|D7|C G@1 D7@3|G|G D7@2|D7|C G@1 D7@3|G|G|Am D7@2|G|D7|Em C@2|D7|C G@1 D7@3|G',
      [7,7,7,7,39],[
      ['Ding dong! mer-ri-ly on high,','In heav’n the bells are ring-ing;','Ding dong! ver-i-ly the sky','Is riv’n with an-gel sing-ing.'],
      ['E’en so here be-low, be-low,','Let stee-ple bells be swung-en,','And i-o, i-o, i-o,','By priest and peo-ple sung-en.'],
      ['Pray you, du-ti-ful-ly prime','Your ma-tin chime, ye ring-ers;','May you beau-ti-ful-ly rhyme','Your eve-time song, ye sing-ers.']
      ],'Arbeau, Orchésographie (1589), Branle de l’Official; Woodward, The Cambridge Carol Book (1924). Traditional tune checked against ABC notation; own harmony.',ref=8,chorus=['Glo- _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ _ ri-a, Ho-san-na in ex-cel-sis!'])
    write_song('i-saw-three-ships','I Saw Three Ships','Traditional English','Traditional English','1833','G',[6,8],156,
      'D:.5 | G G:.5 A B:.5 | d B:.5 A c:.5 | B G:.5 G B:.5 | A F:.5 D D:.5 | G G:.5 A B:.5 | d B:.5 A c:.5 | B G:.5 G:.5 A:.5 B:.5 | A:1.5 G',
      'D7|G|G D7@3/2|G|D7|G|G D7@3/2|G|D7 G@3/2',
      [8,8,8,8],[
      ['I saw three ships come sail-ing in,','On Christ-mas Day, on Christ-mas Day;','I saw three ships come sail-ing in,','On Christ-mas Day in the morn-ing.'],
      ['And what was in those ships all three,','On Christ-mas Day, on Christ-mas Day?','And what was in those ships all three,','On Christ-mas Day in the morn-ing?'],
      ['Our Sav-iour Christ and His La-dy,','On Christ-mas Day, on Christ-mas Day;','Our Sav-iour Christ and His La-dy,','On Christ-mas Day in the morn-ing.'],
      ['Pray, whith-er sailed those ships all three,','On Christ-mas Day, on Christ-mas Day?','Pray, whith-er sailed those ships all three,','On Christ-mas Day in the morn-ing?'],
      ['O they sailed in-to Beth-le-hem,','On Christ-mas Day, on Christ-mas Day;','O they sailed in-to Beth-le-hem,','On Christ-mas Day in the morn-ing.'],
      ['And all the bells on earth shall ring,','On Christ-mas Day, on Christ-mas Day;','And all the bells on earth shall ring,','On Christ-mas Day in the morn-ing.'],
      ['And all the souls on earth shall sing,','On Christ-mas Day, on Christ-mas Day;','And all the souls on earth shall sing,','On Christ-mas Day in the morn-ing.'],
      ['Then let us all re-joice a-main,','On Christ-mas Day, on Christ-mas Day;','Then let us all re-joice a-main,','On Christ-mas Day in the morn-ing.']
      ],'Traditional English, Sandys (1833); English Carol Book (1913), melody compared to Douglas D. Anderson public-domain ABC transcription I_Saw_Three_Ships_4, transposed from A-flat; own harmony.')
    # French carol, verses first then the refrain, so that the app can repeat
    # it without duplicating text. The familiar chorus can also be played alone.
    write_song('il-est-ne','Il est né, le divin enfant','Traditional French','Traditional French','19th century','G',[4,4],128,
      'B c d c:.5 B:.5 | c e d:2 | B c d e:.5 d:.5 | c B B A | B c d c:.5 B:.5 | c e d:2 | B c d e:.5 d:.5 | c B A:2 | D G G B:.5 G:.5 | D G G:2 | G G:.5 A:.5 B c:.5 B:.5 | A G A:.5 F:.5 D | D G G B:.5 G:.5 | D G G:2 | G G:.5 A:.5 B c:.5 B:.5 | A d G:2',
      'G|C G@2|G|C G@1 D7@2|G|C G@2|G|C G@1 D7@2|G|G|G|D7|G|G|G|D7 G@2',
      [8,9,8,8,8,11,8,9],[
      ['De-puis plus de qua-tre mille ans','Nous le pro-met-taient les pro-phè-tes,','De-puis plus de qua-tre mille ans','Nous at-ten-dions cet heu-reux temps.'],
      ['Ah! qu’il est beau, qu’il est char-mant,','Ah! que ses grâ-ces sont par-fai-tes!','Ah! qu’il est beau, qu’il est char-mant,','Qu’il est doux, ce di-vin En-fant!'],
      ['Ô Jé-sus, Roi tout puis-sant, _','Si pe-tit En-fant que vous ê-tes,','Ô Jé-sus, Roi tout puis-sant, _','Ré-gnez sur nous en-tiè-re-ment.']
      ],'Traditional French carol, 19th century; Hymnary Cyber Hymnal 13973 (public-domain text), https://hymnary.org/hymn/CYBER/13973; traditional melody cross-checked against ABC tune index; own harmony.',ref=8,chorus=['Il est né, le di-vin En-fant,','Jou-ez haut-bois, _ ré-son-nez mu-set-tes!','Il est né, le di-vin En-fant,','Chan-tons tous son a-vè-ne- _ ment!'],language='fr')
    write_song('es-ist-ein-ros','Es ist ein Ros entsprungen','Traditional German (ES IST EIN ROS)','Traditional German; Michael Praetorius','1599/1609','F',[2,4],84,
      'c:2 | c c | d c | c:2 | A:2 | B:2 | A G | G F~ | F E | F:2 | c:2 | c c | d c | c:2 | A:2 | B:2 | A G | G F~ | F E | F:2 | z A | G E | F D | C:.5 D:.5 E | z c | c c | d c | c:2 | A:2 | B:2 | A G | G F | F E | F:2',
      'F|F|Bb F@1|C|Dm|Bb|F C@1|C F@1|Bb C@1|F|F|F|Bb F@1|C|Dm|Bb|F C@1|C F@1|Bb C@1|F|F@1|C|Dm|C|F@1|F|Bb F@1|C|Dm|Bb|F C@1|C F@1|Bb C@1|F',
      [7,8,7,8,8,7,8],[
      ['Es ist ein Ros ent-sprun-gen,','aus ei-ner Wur-zel _ _ zart,','wie uns die Al-ten sun-gen,','von Jes-se kam die _ _ Art,','und hat ein Blüm-lein _ _ bracht','mit-ten im kal-ten Win-ter,','wohl zu der hal-ben _ _ Nacht.'],
      ['Das Rös-lein, das ich mei-ne,','da-von Je-sa-jas _ _ sagt,','hat uns ge-bracht al-lei-ne','Ma-rie, die rei-ne _ _ Magd,','aus Got-tes ew-gem _ _ Rat','hat sie ein Kind ge-bo-ren','wohl zu der hal-ben _ _ Nacht.'],
      ['Das Rö-se-lein so klei-ne,','das duf-tet uns so _ _ süß,','mit sei-nem hel-len Schei-ne','ver-treibt’s die Fin-ster- _ nis. _','Wahr Mensch und wah-rer _ _ Gott,','hilft uns aus al-lem Lei-de,','ret-tet von Sünd und _ _ Tod.']
      ],'Geistliche Kirchengesänge, Cologne (1599); Historical three-stanza selection, Friedrich Layriz (1844), https://www.liederlexikon.de/lieder/es_ist_ein_ros_entsprungen/editiond/. Traditional melody compared to John Chambers ABC tune EsIstEinRosEntsprungen; own harmony.',language='de')

def final_carols():
    # Historical Dwight text, Adam's CANTIQUE DE NOËL. 6/8 quarter BPM 78.
    write_song('o-holy-night','O Holy Night','Adolphe Adam','Placide Cappeau; English: John Sullivan Dwight','1847/1855','D',[6,8],78,
      'F:1.5 F F:.5 | A:1.5~ A A:.5 | B B:.5 G B:.5 | d:3 | A A:.5 F E:.5 | D:1.5 F G:.5 | A:1.5 G E:.5 | D:3~ | D:2 z | F:1.5 F F:.5 | A:1.5~ A A:.5 | B B:.5 G B:.5 | d:3 | A A:.5 G# F:.5 | c:1.5 A B:.5 | c:1.5 d c:.5 | F:3~ | F:1.5 z A:.5 | A:1.5 B:1.5 | E:1.5 A:1.5 | B A:.5 d F:.5 | B:1.5 A A:.5 | A:1.5 B:1.5 | E:1.5 A:1.5 | B A:.5 d F:.5 | A:1.5~ A z:.5 | d:3~ | d z:.5 c B:.5 | c:3~ | c z:.5 c:1.5 | e:3~ | e:.5 z:.5 B:.5 B B:.5 | d:3 | d:1.5 z d:.5 | f:3 | e:1.5~ e A:.5 | d:3~ | d z:.5 c B:.5 | A:3~ | A:.5 z:.5 A:.5 B A:.5 | A:3~ | A z:.5 d:1.5 | e:3~ | e z:.5 A:1.5 | f:3~ | f:1.5 e:1.5 | d:1.5~ d z:.5 | c:1.5 d e:.5 | d:3~ | d:2 z',
      'D|D|G|D|D|D|A7|D|D|D|D|G|D|D E7@3/2|F#m|C#7|F#m|F#m|A7|A7|G|D|A7|A7|G|D|Bm|Bm|F#m|F#m|Em|Em|Bm|Bm|D|A7|D|G|D|A7|D|D|A7|A7|D|D|D|A7|D|D',
      [12,11,12,11,11,11,14,16,14],[[
      'O ho-ly night! _ The stars are bright-ly shin-ing,',
      'It is the night of our dear Sav-iour’s birth. _',
      'Long lay the world _ in sin and er-ror pin-ing,',
      'Till He ap-peared and the soul felt its worth. _',
      'A thrill of hope, the wear-y world re-joi-ces,',
      'For yon-der breaks a new and glo-rious morn. _',
      'Fall _ on your knees! _ O hear _ the an-gel voi-ces!',
      'O night di- _ _ vine, _ O night when _ Christ was born! _ _',
      'O night, _ O ho- _ ly night, _ O night di-vine! _'
      ],[
      'Led by the light _ of faith se-rene-ly beam-ing,',
      'With glow-ing hearts by His cra-dle we stand. _',
      'So led by light _ of a star sweet-ly gleam-ing,',
      'Here came the wise men from O-ri-ent land. _',
      'The King of kings lay thus in low-ly man-ger,',
      'In all our tri-als born to be our friend. _',
      'He _ knows our need; _ to_our weak- _ ness is no stran-ger.',
      'Be-hold your _ King, be- _ fore Him low- _ ly bend! _ _ _',
      'Be-hold _ your King, _ be-fore _ Him low-ly bend! _'
      ],[
      'Tru-ly He taught _ us to love one an-oth-er;',
      'His law is love and His gos-pel is peace. _',
      'Chains shall He break, _ for the slave is our broth-er,',
      'And in His name all op-pres-sion shall cease. _',
      'Sweet hymns of joy in grate-ful cho-rus raise we;',
      'Let all with-in us praise His ho-ly name. _',
      'Christ _ is the Lord! _ O praise _ His name for-ev-er!',
      'His pow’r and _ glo-ry _ ev-er-more _ pro-claim! _ _ _',
      'His pow’r _ and glo- _ ry ev- _ er-more pro-claim! _'
      ]],'Adam (1847), Dwight (1855); historical tune, ABC transcription O Holy Night in D; independent lead sheet.')

    write_song('the-holly-and-the-ivy','The Holly and the Ivy','Traditional English','Traditional English','1911 collection','G',[3,4],110,
      'G | G:.5 G:.5 G e | d B:1.5 G:.5 | G:.5 G:.5 G e | d d d:.5 c:.5 | B:.5 A:.5 G B:.5 B:.5 | E:.5 E:.5 D G:.5 A:.5 | B:.5 c:.5 B A | G:2 z:.5 | G:.5 | G:.5 G:.5 G e | d B G:.5 G:.5 | G:.5 G:.5 G e | d:2 d:.5 c:.5 | B:.5 A:.5 G B | E:.5 E:.5 D G:.5 A:.5 | B:.5 c:.5 B A | G:2',
      'G|G|G|G|G|G|C G@1 D7@2|G D7@2|G|G|G|G|G|G|G|C G@1 D7@2|G D7@2|G',
      [7,7,9,8,7,7,9,7],[
      ['The hol-ly and the i-vy,','When they are both full grown, _','Of all the trees that are in the wood,','The hol-ly bears _ the _ crown.'],
      ['The hol-ly bears a blos-som,','As white as li-ly flow’r, _','And Ma-ry bore sweet Je-sus Christ, _','To be our sweet Sav- _ _ iour.'],
      ['The hol-ly bears a ber-ry,','As red as an-y blood, _','And Ma-ry bore sweet Je-sus Christ, _','To do poor sin-ners _ _ good.'],
      ['The hol-ly bears a prick-le,','As sharp as an-y thorn, _','And Ma-ry bore sweet Je-sus Christ, _','On Christ-mas Day in the _ morn.'],
      ['The hol-ly bears a bark, _','As bit-ter as an-y gall,','And Ma-ry bore sweet Je-sus Christ, _','For to re-deem us _ _ all.']
      ],'Traditional English, Cecil Sharp collection (1911), melody from the historical Gloucestershire tradition; own harmony.',ref=9,
      chorus=['The ris-ing of the _ sun,','And the run-ning of the deer,','The play-ing of the mer-ry or-gan,','Sweet sing-ing in the _ choir.'])

    write_song('coventry-carol','Coventry Carol','Traditional English','Traditional English','1591','Am',[3,4],80,
      'A A G# | A:2 c | B:2 A | G#:3 | A B c | d B | A:2 e | d:2 c | B:2 c | B:1.5 B:.5 A | G#:3 | A G# A | d B | c#:2 z | A A G# | A:2 c | B:1.5 B:.5 A:.5 A:.5 | G#:3 | A B c | d B | A:2 e | d:1.5 d:.5 c:.5 c:.5 | B:3 | A G# A | d B | c#:3',
      'Am E7@2|Am|E7|E7|Am|Dm E7@1|Am|Dm|G|E7|E7|Am E7@1 Am@2|Dm E7@1|A|Am E7@2|Am|E7|E7|Am|Dm E7@1|Am|Dm|E7|Am E7@1 Am@2|Dm E7@1|A',
      [8,6,9,6,10,12,6],[
      ['O sis-ters two, how may we do','For to pre-serve this day','This poor young-ling for whom we do sing','Bye, bye, lul-ly, lul-lay?'],
      ['Her-od the king, in his rag-ing,','Char-gèd he hath this day','His men of might, in his own sight, _','All young chil-dren to slay.'],
      ['That woe is me, poor child, for thee,','And ev-er mourn and say:','For thy part-ing nei-ther say nor sing,','Bye, bye, lul-ly, lul-lay.']
      ],'Coventry Pageant of the Shearmen and Tailors (1591 manuscript); historical tune, short 2/4 bars retained in 3/4 lead sheet; own harmony.',ref=14,
      chorus=['Lul-ly, lul-la, thou lit-tle ti-ny child,','Bye, bye, lul-ly, lul-lay, thou lit-tle ti-ny child,','Bye, bye, lul-ly, lul-lay.'])

    write_song('in-the-bleak-midwinter','In the Bleak Midwinter','Gustav Holst (CRANHAM)','Christina Rossetti','1872/1906','F',[4,4],76,
      'A:1.5 B:.5 c A | G:2 F z | G:1.5 A:.5 G D | G:3 z | A:1.5 B:.5 c A | G G F z | G A G:1.5 F:.5 | F:3 z | B:1.5 A:.5 B c | d d A z | c A G F | E:3 z | A:1.5 B:.5 c A | G:2 F z | G A G:1.5 F:.5 | F:4',
      'F|C F@2|C Gm@3|C|F|C F@2|C F@7/2|F|Bb|Dm|F C@2|C|F|C F@2|C F@7/2|F',
      [6,5,7,5,7,5,6,5],[
      ['In the bleak mid-win-ter','Fros-ty wind made moan,','Earth stood hard as i- _ ron,','Wa-ter like a stone;','Snow had fal-len, snow on snow,','Snow _ on _ snow,','In the bleak mid-win-ter','Long _ a- _ go.'],
      ['An-gels and arch-an-gels','May have ga-thered there,','Cher-u-bim and ser-a-phim','Thronged _ the _ air;','But on-ly His moth-er _','In her maid-en bliss','Wor-shipped the Be-lov-ed','With _ a _ kiss.'],
      ['What _ can I give Him,','Poor _ as I am?','If I were a shep- _ herd,','I would bring a lamb;','If I were a wise man, _','I would do my part;','Yet what can I give Him?','Give _ my _ heart.']
      ],'Rossetti (1872); Holst, CRANHAM, English Hymnal (1906). Selected historical verses; own harmony.')

    write_song('go-tell-it-on-the-mountain','Go Tell It on the Mountain','Traditional African-American spiritual','Traditional; John Wesley Work collection','1907','D',[4,4],108,
      'D | F A A B | A F:2 D | E E D E | F:3 D | F A A B | A F:2 D | E E D B, | A,:2 G:2 | F:2 F:.75 E:.25 D:.75 B,:.25 | A,:2 D:2 | E:.5 E D:.5 E D | F A B A | F:2 F:.75 E:.25 D:.75 B,:.25 | A,:2 D:1.5 E:.5 | F F E:.75 D:.25 E | D:3',
      'D|D|D|A7|D|D|D|A7|A7|D|D|A7|D G@2|D|D|D A7@2|D',
      [7,6,7,7,7,9,7,7],[
      ['While shep-herds kept their watch-ing,','O’er si-lent flocks by night,','Be-hold through-out the heav-ens,','There shone a ho-ly light. _'],
      ['The shep-herds feared and trem-bled,','When lo! a-bove the earth','Rang out the an-gel cho-rus','That hailed our Sav-iour’s birth. _'],
      ['Down in a low-ly man-ger','The hum-ble Christ was born,','And God sent us sal-va-tion','That bless-ed Christ-mas morn. _']
      ],'Traditional African-American spiritual, Work, Folk Songs of the American Negro (1907); traditional melody; own harmony.',ref=9,
      chorus=['Go tell it on the moun-tain,','O-ver the hills and ev- _ ery-where,','Go tell it on the moun-tain,','That Je-sus Christ _ is born.'])

    write_song('o-du-froehliche','O du fröhliche','Traditional (O SANCTISSIMA)','Johannes Daniel Falk; Heinrich Holzschuher','1816/1826','C',[4,4],104,
      'G:2 A:2 | G:1.5 F:.5 E F | G:2 A:2 | G:1.5 F:.5 E F | G:2 G:2 | A:2 B c | B:2 A:2 | G:4 | D:1.5 E:.5 D E | F:1.5 G:.5 F:2 | E:1.5 F:.5 E F | G:1.5 A:.5 G:2 | c B A G | c A G F | E:2 D:2 | C:4',
      'C F@2|C F@3|C F@2|C F@3|C|F G7@2 C@3|G7|C|G7|F|C|C|C|F|C G7@2|C',
      [6,6,8,7,7,11],[
      ['O du fröh- _ li-che,','O du se- _ li-ge,','Gna-den-brin-gen-de Weih-nachts-zeit!','Welt _ ging ver-lo- _ ren,','Christ _ ist ge-bo- _ ren:','Freu- _ e, freu- _ e dich, o Chris-ten-heit!'],
      ['O du fröh- _ li-che,','O du se- _ li-ge,','Gna-den-brin-gen-de Weih-nachts-zeit!','Christ _ ist er-schie- _ nen,','Uns _ zu ver-süh- _ nen:','Freu- _ e, freu- _ e dich, o Chris-ten-heit!'],
      ['O du fröh- _ li-che,','O du se- _ li-ge,','Gna-den-brin-gen-de Weih-nachts-zeit!','Himm-li-sche Hee- _ _ re,','Jauch-zen dir Eh- _ _ re:','Freu- _ e, freu- _ e dich, o Chris-ten-heit!']
      ],'Traditional O Sanctissima tune, Falk (1816) and Holzschuher (1826); historical German carol; own harmony.',language='de')

    write_song('tu-scendi-dalle-stelle','Tu scendi dalle stelle','Alfonso Maria de’ Liguori','Alfonso Maria de’ Liguori','1754','C',[6,8],120,
      'G:.5 | G A:.5 G F:.5 | F:.5 E:2 D:.5 | E:.5 F:.5 G:.5 G:.5 F:.5 E:.5 | D:1.5~ D E:.5 | D E:.5 F E:.5 | D:1.5 A:1.5 | G:.5 A:.5 G:.5 F:.5 E:.5 D:.5 | E:1.5~ E E:.5 | D E:.5 F E:.5 | D:1.5 A:1.5 | G:.5 A:.5 G:.5 F:.5 E:.5 D:.5 | C:1.5 E:.5 F:.5 G:.5 | F F:.5 D:.5 E:.5 F:.5 | E E:.5 E:.5 F:.5 G:.5 | F F:.5 D:.5 E:.5 F:.5 | E:1.5~ E D:.5 | E:.5 F:.5 G:.5 G:.5 F:.5 E:.5 | D:1.5~ D E:.5 | D E:.5 F E:.5 | D:1.5 A:1.5 | G:.5 A:.5 G:.5 F:.5 E:.5 D:.5 | E:1.5~ E E:.5 | D E:.5 F E:.5 | D:1.5 A:1.5 | G:.5 A:.5 G:.5 F:.5 E:.5 D:.5 | C:3',
      'C|C G7@3/2|C|C|G7|G7|Dm|G7|C|G7|Dm|G7|C|F|C|F|C|C|G7|G7|Dm|G7|C|G7|Dm|G7|C',
      [16,15,14,10,10,9,15,14],[
      ['Tu scen-di dal-le stel-le, o Re _ del cie- _ _ lo, _','E vie-ni_in u-na grot-ta_al fred- _ do_al ge- _ _ lo; _','E vie-ni_in u-na grot-ta_al fred- _ do_al ge- _ _ lo;','O _ Bam-bi-no mi-o Di-vi-no,','I-o ti ve-do qui a tre-mar, _','O Di-o be-a- _ _ to! _','Ah, quan-to ti co-stò l’a-ver- _ mi_a-ma- _ _ to! _','Ah, quan-to ti co-stò l’a-ver- _ mi_a-ma- _ _ to!'],
      ['A te, che sei del mon-do_il Cre-a- _ to- _ _ _ re, _','Man-ca-no pan-ni_e fuo-co, o _ mio Si- _ gno-re! _','Man-ca-no pan-ni_e fuo-co, o _ mio Si- _ gno-re!','Ca- _ ro_e-let-to Par-go- _ let-to,','Quan-to que-sta po-ver- _ _ tà _','Più m’in-na- _ _ _ mo-ra, _','Giac-ché ti fe-ce_a-mor po-ve- _ ro_an-co- _ _ ra! _','Giac-ché ti fe-ce_a-mor po-ve- _ ro_an-co- _ _ ra!']
      ],'Alfonso Maria de’ Liguori (1754); traditional Italian melody transposed to C, own harmony.',language='it',elision_spaces=True)

    write_song('fum-fum-fum','Fum, Fum, Fum','Traditional Catalan','Traditional Catalan','19th century','Am',[2,4],132,
      'A:.75 G#:.25 A:.5 c:.5 | B:.5 A:.5 G:.5 E:.5 | A G# | A z | A:.75 G#:.25 A:.5 c:.5 | B:.5 A:.5 G:.5 E:.5 | A G# | A z:.5 B:.25 B:.25 | c:.5 c:.5 B:.5 B:.5 | c:.5 G:.5 G:.5 G:.5 | c:.5 c:.5 B:.5 B:.5 | c z:.5 B:.25 B:.25 | d:.5 c:.5 B:.5 A:.5 | G:.5 E:.5 | A:.75 G#:.25 A:.5 c:.5 | B:.5 A:.5 G:.5 E:.5 | A G# | A z',
      'Am|G C@1|Am E7@1|Am|Am|G C@1|Am E7@1|Am|C G@1|C|C G@1|C|Dm G@1|C|Am|G C@1|Am E7@1|Am',
      [8,3,8,3,7,8,8,8,3],[
      ['El vint‑-i‑-cinc de de-sem-bre,','Fum, fum, fum,','El vint‑-i‑-cinc de de-sem-bre,','Fum, fum, fum,','Ha nas-cut un mi-nyo-net','Ros i blan-quet, ros i blan-quet;','Fill de la Ver-ge Ma-ri-a,','És nat en u-na_es-ta-bli-a.','Fum, fum, fum.'],
      ['A-llà dalt de la mun-ta-nya,','Fum, fum, fum,','A-llà dalt de la mun-ta-nya,','Fum, fum, fum,','Si n’hi ha dos pas-to-rets','A-bri-ga-dets, a-bri-ga-dets;','Amb la pell i la sa-mar-ra,','Men-gen ous i bo-ti-far-ra.','Fum, fum, fum.'],
      ['Déu nos do_u-nes San-tes Fes-tes,','Fum, fum, fum,','Déu nos do_u-nes San-tes Fes-tes,','Fum, fum, fum,','Fa-ci fred, fa-ci ca-lor,','Se-rà_el mi-llor, se-rà_el mi-llor,','De Je-sús fent gran me-mò-ria,','Per-què_ens vul-gui dalt la Glò-ria,','Fum, fum, fum.'],
      ],'Traditional Catalan nadala; traditional melody and Catalan text; own harmony, mixed short measure retained.',language='ca',elision_spaces=True)

    # The Ukrainian folk tune only, not the English Carol of the Bells text
    # or a transcription of the Leontovych choral arrangement.
    shchedryk=[
      'Ще-дрик, ще-дрик, ще-дрі-воч-ка,','При-ле-ті-ла лас-ті-воч-ка,','Ста-ла со-бі ще-бе-та-ти,','Гос-по-да-ря ви-кли-ка-ти:',
      'Вий-ди, вий-ди, гос-по-да-рю,','По-ди-ви-ся на ко-ша-ру,','Там о-веч-ки по-ко-ти-лись,','А яг-нич-ки на-ро-ди-лись.',
      'В_те-бе то-вар весь хо-ро-ший,','Бу-деш ма-ти мір-ку гро-шей.','Хоч не гро-ші, то по-ло-ва,','В_те-бе жін-ка чор-но-бро-ва.',
      'Ще-дрик, ще-дрик, ще-дрі-воч-ка,','При-ле-ті-ла лас-ті-воч-ка.'
      ]
    write_song('shchedryk','Shchedryk (Щедрик)','Traditional Ukrainian folk melody','Traditional Ukrainian','Traditional; collected before 1916','Em',[3,4],120,
      ' | '.join(['G:.5 F:.5 G E']*(2*len(shchedryk))),
      '|'.join(['Em','Em','C','Em','G','Em','C','Em']*3+['Em','Em','C','Em']),
      [8]*len(shchedryk),[shchedryk],'Traditional Ukrainian New Year shchedrivka, folk ostinato and historical Ukrainian text. Independent monophonic lead sheet, not the English song or four-part arrangement.',language='uk',elision_spaces=True)

    write_song('in-dulci-jubilo','In dulci jubilo','Traditional German/Latin','Traditional German/Latin','14th century','G',[6,8],132,
      'G:.5 | G G:.5 B c:.5 | d e:.5 d d:.5 | G G:.5 B c:.5 | d e:.5 d d:.5 | d e:.5 d c:.5 | B A:.5 G G:.5 | A A:.5 B A:.5 | G A:.5 B B:.5 | d e:.5 d c:.5 | B A:.5 G G:.5 | A A:.5 B A:.5 | G A:.5 B B:.5 | E E:.5 F:.5 E:.5 F:.5 | G:1.5 d:1.5 | B B:.5 A:.5 G:.5 A:.5 | G:1.5~ G',
      'G|G|G|G|G|G|G|D7|G|G|G|D7|G|Em D7@3/2|G|G D7@2|G',
      [8,8,8,8,8,8,8,7],[
      ['In dul-ci ju-bi- _ _ lo,','Nun sin-get und seid _ _ froh!','Un-sers Her-zens Won- _ _ ne','Leit in prae-se- _ _ pi-o,','Und leuch-tet als die Son- _ ne','Ma-tris in gre- _ _ mi-o,','Al-pha es et _ _ _ O!','Al-pha es et _ O! _'],
      ['O Je-su par-vu- _ _ le,','Nach dir ist mir so _ _ weh!','Tröst mir mein Ge-mü- _ _ te,','O pu-er op- _ _ ti-me,','Durch al-le dei-ne Gü- _ te,','O prin-ceps glo- _ _ ri-ae,','Tra-he me post _ _ _ te!','Tra-he me post _ te! _'],
      ['O pa-tris ca-ri- _ _ tas,','O na-ti le-ni- _ _ tas!','Wir wä-ren all ver-lo- _ ren','Per nos-tra cri- _ _ mi-na,','So hat er uns er-wor- _ ben','Coe-lo-rum gau- _ _ di-a,','Ei-a wä-ren wir _ _ da!','Ei-a wä-ren wir da! _'],
      ['U-bi sunt gau-di- _ _ a,','Nir-gends mehr denn _ _ _ da!','Da die En-gel sin- _ _ gen,','O no-va can- _ _ ti-ca,','Und die Schel-len klin- _ _ gen','In Re-gis cu- _ _ ri-a,','Ei-a wä-ren wir _ _ da!','Ei-a wä-ren wir da! _']
      ],'Medieval German-Latin macaronic carol, historical traditional melodic form; own harmony.',language='de')

if __name__=='__main__':main()
