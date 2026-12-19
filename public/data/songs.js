const R=`[D]Lulajże, Jezuniu, [G]lulajże, [A]lulaj
[D]A Ty Go, Matulu, [G]w płaczu [A]utulaj`;
const K=[
{id:"a",t:"Wśród nocnej ciszy",k:"G",l:`#1 zwr.
[G]Wśród nocnej [D]ciszy głos się roz[G]chodzi
[G]Wstańcie, pasterze, [D]Bóg się wam [G]rodzi
Czym [C]prędzej się [G]wybierajcie
Do Be[D]tlejem po[G]spieszajcie
Przywi[D]tać [G]Pana
Przywi[D]tać [G]Pana
#2 zwr.
[G]Poszli, znaleźli [D]Dzieciątko w [G]żłobie
[G]Z wszystkimi znaki [D]danymi [G]sobie
Jako [C]Bogu cześć [G]Mu dali
A wi[D]tając zawo[G]łali
Z wielkiej [D]rado[G]ści
Z wielkiej [D]rado[G]ści
#3 zwr.
[G]Ach, witaj, Zbawco, [D]z dawna żą[G]dany
[G]Wiele tysięcy [D]lat wyglą[G]dany
Na [C]Ciebie [G]króle, prorocy
Cze[D]kali, a Tyś tej [G]nocy
Nam się [D]obja[G]wił
Nam się [D]obja[G]wił`.split("\n")},
{id:"b",t:"Bóg się rodzi",k:"Am",l:`#1 zwr.
[Am]Bóg się rodzi, [E]moc truchleje
[Am]Pan niebiosów [E]obnażony
[Am]Ogień krzepnie, [Dm]blask ciemnieje
[E]Ma granice [Am]Nieskończony
[Am]Wzgardzony, okryty [E]chwałą
[Am]Śmiertelny Król nad [E]wiekami
[Dm]A Słowo [Am]Ciałem się [E]stało
[Am]I mieszkało [E]między [Am]nami
#2 zwr.
[Am]Cóż masz, Niebo, [E]nad ziemiany?
[Am]Bóg porzucił [E]szczęście twoje
[Am]Wszedł między lud [Dm]ukochany
[E]Dzieląc z nim trudy i [Am]znoje
[Am]Niemało cierpiał, [E]niemało
[Am]Żeśmy byli winni [E]sami
[Dm]A Słowo [Am]Ciałem się [E]stało
[Am]I mieszkało [E]między [Am]nami
#3 zwr.
[Am]W nędznej szopie [E]urodzony
[Am]Żłób Mu za kolebkę [E]dano!
[Am]Cóż jest, czym był [Dm]otoczony?
[E]Bydło, pasterze i [Am]siano
[Am]Ubodzy, was to [E]spotkało
[Am]Witać Go przed [E]bogaczami!
[Dm]A Słowo [Am]Ciałem się [E]stało
[Am]I mieszkało [E]między [Am]nami
#4 zwr.
[Am]Podnieś rękę, [E]Boże Dziecię!
[Am]Błogosław ojczyznę [E]miłą
[Am]W dobrych radach, w [Dm]dobrym bycie
[E]Wspieraj jej siłę swą [Am]siłą
[Am]Dom nasz i majętność [E]całą
[Am]I wszystkie wioski z [E]miastami
[Dm]A Słowo [Am]Ciałem się [E]stało
[Am]I mieszkało [E]między [Am]nami`.split("\n")},
{id:"c",t:"Lulajże, Jezuniu",k:"D",l:`#1 zwr.
[D]Lulajże, Jezuniu, [G]moja [A]perełko
[D]Lulaj, ulubione [G]me [A]pieścidełko
#Refren
${R}
#2 zwr.
[D]Zamknijże znużone [G]płaczem po[A]wieczki
[D]Utulże zemdlone [G]łkaniem u[A]steczki
#Refren
${R}
#3 zwr.
[D]Lulajże, piękniuchny [G]nasz Anio[A]łeczku
[D]Lulajże, wdzięczniuchny [G]świata Kwia[A]teczku
#Refren
${R}
#4 zwr.
[D]Lulajże, różyczko [G]najozdo[A]bniejsza
[D]Lulajże, lilijko [G]najprzyjem[A]niejsza
#Refren
${R}
#5 zwr.
[D]Lulajże, przyjemna [G]oczom gwiaz[A]deczko
[D]Lulajże, najśliczniejsze [G]świata sło[A]neczko
#Refren
${R}`.split("\n")},
{id:"d",t:"Dzisiaj w Betlejem",k:"D",l:`#1 zwr.
[D]Dzisiaj w Betlejem, dzisiaj w [A]Betlejem wesoła no[D]wina,
[D]Że Panna czysta, że Panna [A]czysta porodziła [D]Syna.
#Refren
[D]Chrystus się rodzi, [A]nas oswobodzi
[D]Anieli grają, [A]króle witają
[D]Pasterze śpiewają, [A]bydlęta klękają
[D]Cuda, cuda [A]ogłaszają!`.split("\n")},
{id:"e",t:"Ach, ubogi żłobie",k:"C",l:`#1 zwr.
[C]Ach ubogi [Am]żłobie,
[C]cóż ja widzę w [G]tobie?
[C]Droższy widok, niż ma [F]niebo,
w [G]maleńkiej [C]Osobie.
[C]Droższy widok, niż ma [F]niebo,
w [G]maleńkiej [C]Osobie.
#2 zwr.
[C]Zbawicielu [Am]drogi,
[C]takżeś to u[G]bogi?
[C]Zamieniłeś chwałę [F]nieba
na [G]nędzne [C]barłogi.
[C]Zamieniłeś chwałę [F]nieba
na [G]nędzne [C]barłogi.`.split("\n")}
];

// Metadata: editorial starting tempos, not verified performance editions.
const SONG_META={
 a:{bpm:92,meter:[4,4]},b:{bpm:108,meter:[3,4]},
 c:{bpm:76,meter:[3,4]},d:{bpm:124,meter:[2,4]},
 e:{bpm:84,meter:[3,4]}
};
for(const song of K){
 Object.assign(song,SONG_META[song.id],{
 category:"kolęda tradycyjna",
 harmony:{status:"unverified",source:null,reviewer:null,reviewedAt:null,notation:"ChordPro"}
 });
}

// New editorial arrangements; not verified against a score.
K.push(...[
  {
    "id": "f",
    "t": "Cicha noc",
    "k": "C",
    "bpm": 76,
    "meter": [
      3,
      4
    ],
    "l": [
      "#1 zwr.",
      "[C]Cicha noc, święta noc,",
      "[G7]Pokój niesie [C]ludziom wszem,",
      "[F]A u żłóbka Matka [C]Święta",
      "[F]Czuwa sama uśmiech[C]nięta",
      "[G7]Nad Dzieciątka [C]snem,",
      "[C/G]Nad Dzie[G7]ciątka [C]snem.",
      "#2 zwr.",
      "[C]Cicha noc, święta noc,",
      "[G7]Pastuszkowie [C]od swych trzód",
      "[F]Biegną wielce zadzi[C]wieni,",
      "[F]Za anielskim głosem [C]pieni,",
      "[G7]Gdzie się spełnił [C]cud,",
      "[C/G]Gdzie się [G7]spełnił [C]cud."
    ],
    "category": "kolęda tradycyjna",
    "harmony": {
      "status": "draft",
      "source": null,
      "reviewer": null,
      "reviewedAt": null,
      "notation": "ChordPro",
      "arrangement": "Autorskie opracowanie robocze",
      "coverage": "wybrane zwrotki"
    }
  },
  {
    "id": "g",
    "t": "Przybieżeli do Betlejem",
    "k": "G",
    "bpm": 132,
    "meter": [
      2,
      4
    ],
    "l": [
      "#1 zwr.",
      "[G]Przybieżeli do Betlejem [D7]pasterze,",
      "[G]Grając skocznie Dzieciąteczku [D7]na lirze.",
      "#Refren",
      "[G]Chwała na wysokości,",
      "[C]Chwała na wyso[G]kości,",
      "[D7]A pokój na [G]ziemi.",
      "#2 zwr.",
      "[G]Oddawali swe ukłony [D7]w pokorze,",
      "[G]Tobie z serca ochotnego, [D7]o Boże!",
      "#Refren",
      "[G]Chwała na wysokości,",
      "[C]Chwała na wyso[G]kości,",
      "[D7]A pokój na [G]ziemi."
    ],
    "category": "kolęda tradycyjna",
    "harmony": {
      "status": "draft",
      "source": null,
      "reviewer": null,
      "reviewedAt": null,
      "notation": "ChordPro",
      "arrangement": "Autorskie opracowanie robocze",
      "coverage": "wybrane zwrotki"
    }
  },
  {
    "id": "h",
    "t": "Pójdźmy wszyscy do stajenki",
    "k": "D",
    "bpm": 116,
    "meter": [
      2,
      4
    ],
    "l": [
      "#1 zwr.",
      "[D]Pójdźmy wszyscy do stajenki,",
      "[A7]Do Jezusa i Pa[D]nienki.",
      "[D]Powitajmy Maleńkiego",
      "[G]I Maryję [A7]Matkę [D]Jego.",
      "#2 zwr.",
      "[D]Witaj, Jezu ukochany,",
      "[A7]Od patriarchów cze[D]kany,",
      "[D]Od proroków ogłoszony,",
      "[G]Od narodów [A7]upra[D]gniony."
    ],
    "category": "kolęda tradycyjna",
    "harmony": {
      "status": "draft",
      "source": null,
      "reviewer": null,
      "reviewedAt": null,
      "notation": "ChordPro",
      "arrangement": "Autorskie opracowanie robocze",
      "coverage": "wybrane zwrotki"
    }
  },
  {
    "id": "i",
    "t": "Gdy się Chrystus rodzi",
    "k": "G",
    "bpm": 96,
    "meter": [
      4,
      4
    ],
    "l": [
      "#1 zwr.",
      "[G]Gdy się Chrystus rodzi",
      "[D7]I na świat przy[G]chodzi,",
      "[G]Ciemna noc w jasności",
      "[D7]Promienistej [G]brodzi.",
      "[C]Aniołowie się ra[G]dują,",
      "[Am]Pod niebiosy [D7]wyśpiewują:",
      "#Refren",
      "[G]Gloria, [D7]gloria, [G]gloria",
      "[C]In ex[G/D]celsis [D7]De[G]o."
    ],
    "category": "kolęda tradycyjna",
    "harmony": {
      "status": "draft",
      "source": null,
      "reviewer": null,
      "reviewedAt": null,
      "notation": "ChordPro",
      "arrangement": "Autorskie opracowanie robocze",
      "coverage": "wybrane zwrotki"
    }
  },
  {
    "id": "j",
    "t": "Jezus malusieńki",
    "k": "Am",
    "bpm": 76,
    "meter": [
      3,
      4
    ],
    "l": [
      "#1 zwr.",
      "[Am]Jezus malusieńki [E7]leży wśród sta[Am]jenki,",
      "[Dm]Płacze z zimna, nie dała Mu [E7]Matusia su[Am]kienki.",
      "#2 zwr.",
      "[Am]Bo uboga była, [E7]rąbek z głowy [Am]zdjęła,",
      "[Dm]W który Dziecię owinąwszy, [E7]siankiem Je o[Am]kryła."
    ],
    "category": "kolęda tradycyjna",
    "harmony": {
      "status": "draft",
      "source": null,
      "reviewer": null,
      "reviewedAt": null,
      "notation": "ChordPro",
      "arrangement": "Autorskie opracowanie robocze",
      "coverage": "wybrane zwrotki"
    }
  },
  {
    "id": "k",
    "t": "Mizerna, cicha",
    "k": "C",
    "bpm": 80,
    "meter": [
      3,
      4
    ],
    "l": [
      "#1 zwr.",
      "[C]Mizerna, cicha, [G7]stajenka [C]licha,",
      "[F]Pełna niebieskiej [C]chwały.",
      "[C]Oto leżący, [G7]przed nami [C]śpiący",
      "[F]W promieniach [G7]Jezus [C]mały."
    ],
    "category": "kolęda tradycyjna",
    "harmony": {
      "status": "draft",
      "source": null,
      "reviewer": null,
      "reviewedAt": null,
      "notation": "ChordPro",
      "arrangement": "Autorskie opracowanie robocze",
      "coverage": "wybrane zwrotki"
    }
  },
  {
    "id": "l",
    "t": "W żłobie leży",
    "k": "D",
    "bpm": 108,
    "meter": [
      3,
      4
    ],
    "l": [
      "#1 zwr.",
      "[D]W żłobie leży, któż pobieży",
      "[A7]Kolędować Małe[D]mu?",
      "[D]Jezusowi Chrystusowi,",
      "[A7]Dziś nam narodzone[D]mu.",
      "[G]Pastuszkowie, przyby[D]wajcie,",
      "[G]Jemu wdzięcznie przygry[D]wajcie,",
      "[A7]Jako Panu nasze[D]mu."
    ],
    "category": "kolęda tradycyjna",
    "harmony": {
      "status": "draft",
      "source": null,
      "reviewer": null,
      "reviewedAt": null,
      "notation": "ChordPro",
      "arrangement": "Autorskie opracowanie robocze",
      "coverage": "wybrane zwrotki"
    }
  },
  {
    "id": "m",
    "t": "Anioł pasterzom mówił",
    "k": "G",
    "bpm": 92,
    "meter": [
      4,
      4
    ],
    "l": [
      "#1 zwr.",
      "[G]Anioł pasterzom [D7]mówił:",
      "[G]Chrystus się nam na[D7]rodził",
      "[G]W Betlejem, nie bardzo [C]podłym mieście,",
      "[G]Narodził się w u[D7]bóstwie,",
      "[C]Pan wszego [D7]stwo[G]rzenia."
    ],
    "category": "kolęda tradycyjna",
    "harmony": {
      "status": "draft",
      "source": null,
      "reviewer": null,
      "reviewedAt": null,
      "notation": "ChordPro",
      "arrangement": "Autorskie opracowanie robocze",
      "coverage": "wybrane zwrotki"
    }
  },
  {
    "id": "n",
    "t": "Do szopy, hej pasterze",
    "k": "C",
    "bpm": 112,
    "meter": [
      2,
      4
    ],
    "l": [
      "#1 zwr.",
      "[C]Do szopy, hej pasterze,",
      "[G7]Do szopy, bo tam [C]cud!",
      "[C]Syn Boży w żłobie leży,",
      "[G7]By zbawić ludzki [C]ród.",
      "#Refren",
      "[F]Śpiewajcie, anio[C]łowie,",
      "[G7]Pasterze, grajcie [C]Mu,",
      "[F]Kłaniajcie się, kró[C]lowie,",
      "[G7]Nie budźcie Go ze [C]snu."
    ],
    "category": "kolęda tradycyjna",
    "harmony": {
      "status": "draft",
      "source": null,
      "reviewer": null,
      "reviewedAt": null,
      "notation": "ChordPro",
      "arrangement": "Autorskie opracowanie robocze",
      "coverage": "wybrane zwrotki"
    }
  },
  {
    "id": "o",
    "t": "Oj, maluśki, maluśki",
    "k": "G",
    "bpm": 88,
    "meter": [
      3,
      4
    ],
    "l": [
      "#1 zwr.",
      "[G]Oj, maluśki, maluśki, maluśki",
      "[D7]Jako ręka[G]wicka,",
      "[G]Alboli tyz jakoby, jakoby",
      "[D7]Kawałecek [G]smycka.",
      "#Refren",
      "[G]Śpiewajcie i grajcie Mu,",
      "[D7]Małemu, małe[G]mu."
    ],
    "category": "pastorałka",
    "harmony": {
      "status": "draft",
      "source": null,
      "reviewer": null,
      "reviewedAt": null,
      "notation": "ChordPro",
      "arrangement": "Autorskie opracowanie robocze",
      "coverage": "wybrane zwrotki"
    }
  }
]);
