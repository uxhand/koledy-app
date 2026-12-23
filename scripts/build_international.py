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
KEYS={'C':(0,''),'G':(1,'F'),'D':(2,'FC'),'F':(-1,'B'),'Am':(0,'')}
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
def write_song(slug,title,composer,author,year,key,meter,bpm,notes,chords,phrases,verses,source,ref=None,chorus=None,language='en',dashed_slurs=(),rights=None):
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
                l=sub(pitch_nodes[ix+j],'lyric',number=str(v));sub(l,'syllabic',t[1]);sub(l,'text',t[0])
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
if __name__=='__main__':main()
