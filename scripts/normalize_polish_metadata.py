"""Normalize Polish score headers only. Keep the written music byte-for-byte.

Credits are for the underlying song, not the user-supplied arrangement.
Uncertain historical attributions are explicitly qualified. Bibliographic
sources are stored in the score alongside its original provenance.
"""
from pathlib import Path
import copy
import re
import sys
import xml.etree.ElementTree as ET

DATA=Path(__file__).resolve().parents[1]/"public"/"data"
LIB="https://bibliotekapiosenki.pl/utwory/"
EDU="https://zpe.gov.pl/a/oj-maluski---koledy-i-pastoralki-rola-tradycji-w-zyciu-ludzi/Dr7aZNcIU"
TRAD="Melodia tradycyjna"
UNKNOWN="Autor słów nieznany"
# composer, lyricist, attribution source(s), optional explanatory note
CREDITS={
    "a-wczora-z-wieczora":(TRAD,UNKNOWN,LIB+"A_wczora_z_wieczora/tekst","Tekst ze zbioru Jana Żabczyca \"Symfonije anielskie\" (1630); autorstwo niepewne."),
    "ach-ubogi":("Piotr Studziński",UNKNOWN,LIB+"Ach_ubogi_zlobie","Autor współcześnie śpiewanej melodii."),
    "aniol-pasterzom-mowil":(TRAD,UNKNOWN,LIB+"Aniol_pasterzom_mowil",""),
    "bog-sie-rodzi":("Melodia tradycyjna (polonez)","Franciszek Karpiński",LIB+"Bog_sie_rodzi","Autor melodii nieznany."),
    "bracia-patrzcie-jeno":("Dąbrowski (przyp.)","Franciszek Karpiński (przyp.)",LIB+"Bracia_patrzcie_jeno; https://www.polskatradycja.pl/piesni/koledy/bracia-patrzcie-jeno.html","Melodię przypisuje Dąbrowskiemu śpiewnik Siedleckiego (1908); autorstwo tekstu nie jest pewne."),
    "cicha-noc":("Franz Xaver Gruber","Joseph Mohr; tłum. Piotr Maszyński","https://franciszkanie.pl/cicha-noc-koledy/","Polskie tłumaczenie śpiewane w tej wersji."),
    "do-szopy":(TRAD,UNKNOWN,LIB+"Do_szopy_hej_pasterze",""),
    "dzisiaj-w-betlejem":(TRAD,UNKNOWN,LIB+"Dzisiaj_w_Betlejem",""),
    "gdy-sie-chrystus-rodzi":(TRAD,UNKNOWN,LIB+"Gdy_sie_Chrystus_rodzi",""),
    "gdy-sliczna-panna":(TRAD,UNKNOWN,LIB+"Gdy_sliczna_Panna",""),
    "gore-gwiazda-jezusowi":(TRAD,UNKNOWN,LIB+"Gore_gwiazda_Jezusowi",""),
    "hej-w-dzien-narodzenia":(TRAD,UNKNOWN,LIB+"Hej_w_dzien_Narodzenia",""),
    "jezus-malusienki":(TRAD,UNKNOWN,EDU,""),
    "jezusa-narodzonego":("ks. Franciszek Walczyński (wg źródła)","Szymon Keller (wg źródła)","https://giszowiec.org/piesn/jezusa-narodzonego/; "+LIB+"Jezusa_narodzonego","Zachowano autorstwo podane w dostarczonym zapisie. W innych wydaniach występują odmienne atrybucje, m.in. Stefan Surzyński (muzyka) i Stefan Bortkiewicz (tekst)."),
    "lulajze-jezuniu":(TRAD,UNKNOWN,LIB+"Lulajze_Jezuniu_%28koleda%29",""),
    "medrcy-swiata":("ks. Zygmunt Odelgiewicz","Stefan Bortkiewicz (S. B.)",LIB+"Medrcy_swiata; https://www.hymnary.org/hymn/SE2002/109","W dawnych śpiewnikach autor tekstu odnotowany inicjałami S. B."),
    "mizerna-cicha":("Jan Karol Gall","Teofil Lenartowicz",LIB+"Mizerna_cicha_stajenka",""),
    "narodzil-sie-jezus-chrystus":("Stefan Surzyński (przyp.)",UNKNOWN,LIB+"Narodzil_sie_Jezus_Chrystus","Atrybucja muzyki według wydania lubelskiego (1935); istnieją starsze warianty melodii."),
    "o-gwiazdo-betlejemska":("Alojzy Orszulok (przyp.)","ks. Zygmunt Odelgiewicz (przyp.)","https://www.koledypolskie.pl/koleda/o-gwiazdo-betlejemska/; https://ivanvrublevskyi.com/lib/m7q8um/O-Gwiazdo-Betlejemska-ly00xdc9.pdf","Autorstwo niepewne; inne źródła przypisują również muzykę Zygmuntowi Odelgiewiczowi."),
    "oj-maluski":("Melodia tradycyjna (góralska)",UNKNOWN,LIB+"Oj_maluski_maluski; "+EDU,""),
    "pojdzmy-wszyscy-do-stajenki":(TRAD,UNKNOWN,LIB+"Pojdzmy_wszyscy_do_stajenki",""),
    "przybiezeli-do-betlejem":(TRAD,UNKNOWN,LIB+"Przybiezeli_do_Betlejem",""),
    "skrzypi-woz":("Danny Novak","Piotr Ignacy Janik-Janczerski","https://www.jangok.pl/produkt/skrzypi-woz-ze-spiewem/; https://www.youtube.com/watch?v=64TNwPY37rw","Utwór autorski, nie anonimowa melodia tradycyjna. ISWC T-909.452.650-8; status praw do publikacji i opracowania nie był weryfikowany."),
    "tryumfy-krola-niebieskiego":(TRAD,UNKNOWN,LIB+"Triumfy_Krola_Niebieskiego",""),
    "w-zlobie-lezy":("Melodia tradycyjna (polonez)","Piotr Skarga (przyp.)",LIB+"W_zlobie_lezy; https://www.ckpide.eu/pl/aktualnosci/wydarzenia/6571-historia-polskich-koled","Autorstwo tekstu niepewne. Melodia ma warianty historyczne; biblioteka odnotowuje także atrybucję Izydora Konstantego Chwaliboga w jednym z wydań."),
    "wesola-nowine":("Józef Wygrzewalski",UNKNOWN,LIB+"Wesola_nowine_%28Wesola_nowine_bracia_sluchajcie%29",""),
    "wsrod-nocnej-ciszy":(TRAD,UNKNOWN,LIB+"Wsrod_nocnej_ciszy_%28koleda%29",""),
    "z-narodzenia-pana":(TRAD,UNKNOWN,LIB+"Z_narodzenia_Pana",""),
}

def replace_header(data, name):
    text=data.decode("utf-8")
    cut=text.index("<part-list")
    start=re.search(r"<score-partwise\b[^>]*>",text)
    assert start and start.end()<cut, name
    # Parse existing header with the same root; the part-list and all music are
    # intentionally excluded from serialization.
    root=ET.fromstring(text[:cut]+"</score-partwise>",parser=ET.XMLParser(target=ET.TreeBuilder(insert_comments=True)))
    title=root.findtext("work/work-title") or root.findtext("movement-title")
    assert title,name
    work=root.find("work")
    if work is None:
        work=ET.Element("work")
        root.insert(0,work)
    wt=work.find("work-title")
    if wt is None: wt=ET.SubElement(work,"work-title")
    wt.text=title
    for node in root.findall("movement-title"):
        assert not node.text or node.text.strip()==title.strip(),(name,node.text,title)
        root.remove(node)
    # OSMD uses the work title and creators in the same format as the foreign
    # catalogue. Remove redundant printed credits, not arbitrary credit text.
    for credit in root.findall("credit"):
        types={x.text for x in credit.findall("credit-type")}
        words=[(x.text or "").strip() for x in credit.findall("credit-words")]
        if types and types.issubset({"title","composer","lyricist"}):
            root.remove(credit)
        elif words==[title]: root.remove(credit)
    ident=root.find("identification")
    if ident is None:
        ident=ET.Element("identification")
        i=list(root).index(work)+1
        while i<len(root) and root[i].tag in ("movement-number","movement-title"): i+=1
        root.insert(i,ident)
    for creator in ident.findall("creator"):
        if creator.get("type") in ("composer","lyricist"):
            ident.remove(creator)
    composer,lyricist,source,note=CREDITS[name]
    for i,(role,value) in enumerate((("composer",composer),("lyricist",lyricist))):
        creator=ET.Element("creator",{"type":role});creator.text=value;ident.insert(i,creator)
    misc=ident.find("miscellaneous")
    if misc is None:misc=ET.SubElement(ident,"miscellaneous")
    for field in misc.findall("miscellaneous-field"):
        if field.get("name") in ("attribution-source","attribution-note"):misc.remove(field)
    ET.SubElement(misc,"miscellaneous-field",{"name":"attribution-source"}).text=source
    if note:ET.SubElement(misc,"miscellaneous-field",{"name":"attribution-note"}).text=note
    ET.indent(root,space="  ")
    children="".join(ET.tostring(c,encoding="unicode") for c in root)
    # Root opening, declaration/DOCTYPE, and entire part-list/part are unchanged.
    header=text[:start.end()]+"\n  "+children.rstrip()+"\n  "
    new=(header+text[cut:]).encode("utf-8")
    parsed=ET.fromstring(new)
    assert parsed.findtext("work/work-title")==title and parsed.find("movement-title") is None
    assert parsed.findtext("identification/creator[@type='composer']")==composer
    assert parsed.findtext("identification/creator[@type='lyricist']")==lyricist
    assert new[new.index(b"<part-list"):]==data[data.index(b"<part-list"):]
    return new

def main():
    files=sorted(p for p in DATA.glob("*.musicxml") if not p.name.startswith("intl-"))
    assert {p.stem for p in files}==set(CREDITS)
    for path in files:
        old=path.read_bytes();new=replace_header(old,path.stem)
        if "--check" in sys.argv:assert new==old,path
        elif new!=old:path.write_bytes(new)
    print(f"{len(files)} Polish scores checked: one title, composer and lyricist, music data untouched")

if __name__=="__main__":main()
