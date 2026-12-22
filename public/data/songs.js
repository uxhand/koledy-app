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
{id:"b",t:"Bóg się rodzi",k:"C",l:["#1 zwr.","[C]Bóg się rodzi, [F]moc truchleje: [C]Pan niebiosów ob[G]nażony,","[C]Ogień krzepnie, [F]blask ciemnieje, [C]ma granice Nie[G]skończony;","[G]Wzgardzony, o[C]kryty chwałą, [F]śmiertelny Król [C]nad wiekami","[F]A Słowo Cia[C]łem się stało [F]i mieszkało [G]między [C]nami.","#2 zwr.","[C]Cóż masz niebo, [F]nad ziemiany? [C]Bóg porzucił [G]szczęście Swoje,","[C]Wszedł między lud u[F]kochany, [C]dzieląc z nim trudy i [G]znoje,","[G]Niemało cierpiał, [C]niemało, [F]żeśmy byli winni [C]sami","[F]A Słowo Cia[C]łem się stało [F]i mieszkało [G]między [C]nami.","#3 zwr.","[C]W nędznej szopie [F]urodzony, [C]Żłób Mu za kolebkę [G]dano!","[C]Cóż jest, czym był [F]otoczony? Byd[C]ło, pasterze i [G]siano.","[G]Ubodzy, was to [C]spotkało, [F]Witać Go przed boga[C]czami,","[F]A Słowo cia[C]łem się stało, [F]i mieszkało [G]między [C]nami.","#4 zwr.","[C]Potem i króle [F]widziani, [C]Cisną się między pro[G]stotą,","[C]Niosąc dary Panu w [F]dani: [C]Mirrę, kadzidło i [G]złoto.","[G]Bóstwo to razem [C]zmieszało, [F]Z wieśniaczymi ofia[C]rami,","[F]A Słowo cia[C]łem się stało, [F]i mieszkało [G]między [C]nami."]},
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
{id:"e",t:"Ach, ubogi żłobie",k:"C",l:["#1 zwr.","[C]Ach, u[G]bogi żło[C]bi[G]e, [C]cóż ja wi[F]dzę w [G]tobie?","Dr[G]oższy widok, n[C]iż ma niebo, w [G]maleńkiej o[C]sobie.","[C]Ach, u[G]bogi żło[C]bi[G]e, [C]cóż ja wi[F]dzę w [G]tobie?","Dr[G]oższy widok, n[C]iż ma niebo, w [G]maleńkiej o[C]sobie.","#2 zwr.","Zb[C]awicie[G]lu dro[C]g[G]i, t[C]akżeś to [F]ub[G]ogi!","[G]Opuściłeś śli[C]czne niebo, o[G]brałeś bar[C]łogi.","Zb[C]awicie[G]lu dro[C]g[G]i, t[C]akżeś to [F]ub[G]ogi!","[G]Opuściłeś śli[C]czne niebo, o[G]brałeś bar[C]łogi.","#3 zwr.","[C]Czyżeś n[G]ie mógł so[C]b[G]ie, w na[C]jwiększej [F]oz[G]dobie","[G]obrać pała[C]cu drogiego, n[G]ie w tym leżeć ż[C]łobie?","[C]Czyżeś n[G]ie mógł so[C]b[G]ie, w na[C]jwiększej [F]oz[G]dobie","[G]obrać pała[C]cu drogiego, n[G]ie w tym leżeć ż[C]łobie?","#4 zwr.","[C]Gdy na św[G]iat przy[C]b[G]ywasz, grz[C]echy z nie[F]go z[G]mywasz;","[G]A na zmycie t[C]ej sprosności g[G]orzkie łzy wy[C]lewasz.","[C]Gdy na św[G]iat przy[C]b[G]ywasz, grz[C]echy z nie[F]go z[G]mywasz;","[G]A na zmycie t[C]ej sprosności g[G]orzkie łzy wy[C]lewasz."]}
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

// Additional traditional verses, draft chord placement.
const EXTRA_VERSES={
  "d": "#2 zwr.\n[D]Maryja Panna, Maryja [A]Panna Dzieciątko pia[D]stuje,\n[D]I Józef święty, i Józef [A]święty Ono pielę[D]gnuje.\n#3 zwr.\n[D]Choć w stajeneczce, choć w staje[A]neczce Panna Syna [D]rodzi,\n[D]Przecież On wkrótce, przecież On [A]wkrótce ludzi oswo[D]bodzi.",
  "f": "#3 zwr.\n[C]Cicha noc, święta noc,\n[G7]Narodzony [C]Boży Syn,\n[F]Pan wielkiego maje[C]statu\n[F]Niesie dziś całemu [C]światu\n[G7]Odkupienie [C]win,\n[C/G]Odku[G7]pienie [C]win.",
  "g": "#3 zwr.\n[G]Anioł Pański sam ogłosił [D7]te dziwy,\n[G]Których oni nie słyszeli, [D7]jak żywi.",
  "h": "#3 zwr.\n[D]Witaj, Dzieciąteczko w żłobie,\n[A7]Wyznajemy Boga w [D]Tobie.\n[D]Coś się narodził tej nocy,\n[G]Byś nas wyrwał [A7]z czarta [D]mocy.",
  "i": "#2 zwr.\n[G]Mówią do pasterzy,\n[D7]Którzy trzód swych [G]strzegli,\n[G]Aby do Betlejem\n[D7]Czym prędzej po[G]biegli,\n[C]Bo się narodził Zba[G]wiciel,\n[Am]Wszego świata [D7]Odkupiciel.\n#3 zwr.\n[G]O niebieskie duchy\n[D7]I posłowie [G]nieba,\n[G]Powiedzcież wyraźniej,\n[D7]Co nam czynić [G]trzeba,\n[C]Bo my nic nie pojmu[G]jemy,\n[Am]Ledwo od strachu [D7]żyjemy.",
  "j": "#3 zwr.\n[Am]Nie ma kolebeczki [E7]ani podu[Am]szeczki,\n[Dm]We żłobie Mu położyła [E7]siana pod gło[Am]weczki.",
  "k": "#2 zwr.\n[C]Nad Nim anieli [G7]w locie sta[C]nęli\n[F]I pochyleni klę[C]czą,\n[C]Z włosy złotymi, [G7]z skrzydły bia[C]łymi,\n[F]Pod malo[G7]waną [C]tęczą.\n#3 zwr.\n[C]Wielkie zdziwienie: [G7]wszelkie stwo[C]rzenie,\n[F]Cały świat orzeź[C]wiony;\n[C]Mądrość Mądrości, [G7]Światłość Świa[C]tłości,\n[F]Bóg-człowiek [G7]tu wcie[C]lony.",
  "l": "#2 zwr.\n[D]My zaś sami z piosneczkami\n[A7]Za wami pośpie[D]szymy,\n[D]A tak Tego Maleńkiego\n[A7]Niech wszyscy zoba[D]czymy:\n[G]Jak ubogo naro[D]dzony,\n[G]Płacze w stajni poło[D]żony,\n[A7]Więc Go dziś ucie[D]szymy.\n#3 zwr.\n[D]Naprzód tedy niechaj wszędy\n[A7]Zabrzmi świat w weso[D]łości,\n[D]Że posłany nam jest dany\n[A7]Emmanuel w ni[D]skości.\n[G]Jego tedy przywi[D]tajmy,\n[G]Z aniołami zaśpie[D]wajmy:\n[A7]Chwała na wyso[D]kości.",
  "n": "#2 zwr.\n[C]Padnijmy na kolana,\n[G7]To Dziecię to nasz [C]Bóg,\n[C]Uczcijmy niebios Pana,\n[G7]Miłości złóżmy [C]dług.\n#3 zwr.\n[C]O Boże niepojęty,\n[G7]Kto pojmie miłość [C]Twą?\n[C]Na sianie wśród bydlęty\n[G7]Masz tron i służbę [C]swą.",
  "o": "#2 zwr.\n[G]Cy nie lepiej by Tobie, by Tobie\n[D7]Siedzieć było w [G]niebie?\n[G]Wszak Twój Tatuś kochany, kochany\n[D7]Nie wyganiał [G]Ciebie.\n#3 zwr.\n[G]Tam wciornaska wygoda, wygoda,\n[D7]A tu bieda [G]wsędzie,\n[G]Ta Ci teraz dokuca, dokuca,\n[D7]Ta i potem [G]będzie."
};
for(const song of K){
 const extra=EXTRA_VERSES[song.id];if(!extra)continue;
 const refIndex=song.l.indexOf("#Refren");
 const refrain=refIndex<0?[]:song.l.slice(refIndex, song.l.findIndex((x,i)=>i>refIndex&&/^#\d/.test(x))<0?undefined:song.l.findIndex((x,i)=>i>refIndex&&/^#\d/.test(x)));
 for(const verse of extra.split(/(?=^#\d)/m).filter(Boolean)){song.l.push(...verse.trim().split("\n"),...refrain)}
 song.harmony.coverage="minimum trzy zwrotki";
}

Object.assign(K.find(s=>s.id==="b").harmony,{source:"Obraz dostarczony przez użytkownika",status:"transcribed",coverage:"4 zwrotki"});

Object.assign(K.find(s=>s.id==="e").harmony,{source:"Obraz dostarczony przez użytkownika",status:"transcribed",coverage:"4 zwrotki z powtórzeniami"});

Object.assign(K.find(s=>s.id==="m"),{l:["#1 zwr.","[G]Anioł [D]paste[G]rzom [D]mó[G]wił","[G]Chrystus [C]się wam [G]na[D]ro[G]dził","[G]W Betle[C]jem, [G]nie bar[Am]dzo po[G]dłym mie[D]ście","[G]Naro[C]dził się [G]w u[D]bóstwie","[G]Pan wsze[C]go [G]stwo[D]rze[G]nia","[G]W Betle[C]jem, [G]nie bar[Am]dzo po[G]dłym mie[D]ście","[G]Naro[C]dził się [G]w u[D]bóstwie","[G]Pan wsze[C]go [G]stwo[D]rze[G]nia","#2 zwr.","[G]Chcąc się [D]dowie[G]dzieć [D]te[G]go","[G]Poseł[C]stwa we[G]so[D]łe[G]go","[G]Bieże[C]li [G]do Bet[Am]lejem [G]skwapli[D]wie","[G]Znale[C]źli dzie[G]cię w żło[D]bie","[G]Mary[C]ję [G]z Jó[D]ze[G]fem","[G]Bieże[C]li [G]do Bet[Am]lejem [G]skwapli[D]wie","[G]Znale[C]źli dzie[G]cię w żło[D]bie","[G]Mary[C]ję [G]z Jó[D]ze[G]fem","#3 zwr.","[G]Taki [D]Pan chwa[G]ły [D]wiel[G]kiej","[G]Uni[C]żył się [G]wy[D]so[G]ki","[G]Pała[C]cu [G]koszto[Am]wnego [G]żadne[D]go","[G]Nie miał [C]zbudo[G]wa[D]nego","[G]Pan wsze[C]go [G]stwo[D]rze[G]nia","[G]Pała[C]cu [G]koszto[Am]wnego [G]żadne[D]go","[G]Nie miał [C]zbudo[G]wa[D]nego","[G]Pan wsze[C]go [G]stwo[D]rze[G]nia"],k:"G",harmony:{status:"transcribed",source:"Obraz dostarczony przez użytkownika (chwyty G, capo 2)",reviewer:null,reviewedAt:null,notation:"ChordPro",coverage:"3 zwrotki z powtórzeniami"}});

// Text harmony aligned with the corresponding MusicXML scores.
for(const [id,l,source] of [["f",["#1 zwr.","[C]Cicha noc, święta noc,","[G7]Pokój niesie [C]ludziom wszem,","[F]A u żłóbka [C]Matka Święta","[F]Czuwa sama [C]uśmiechnięta","[G7]Nad Dzieciątka [C]snem,","[C]Nad Dzie[G7]ciątka [C]snem.","#2 zwr.","[C]Cicha noc, święta noc,","[G7]Pastuszkowie [C]od swych trzód","[F]Biegną wielce [C]zadziwieni,","[F]Za anielskim [C]głosem pieni,","[G7]Gdzie się spełnił [C]cud,","[C]Gdzie się [G7]spełnił [C]cud.","#3 zwr.","[C]Cicha noc, święta noc,","[G7]Narodzony [C]Boży Syn,","[F]Pan wielkiego [C]majestatu","[F]Niesie dziś [C]całemu światu","[G7]Odkupienie [C]win,","[C]Odku[G7]pienie [C]win."],"cicha-noc.musicxml"],["n",["#1 zwr.","Do [C]szopy, hej pa[G]sterze,","Do [Dm7]szopy, [G]bo tam [C]cud!","Syn [C]Boży w żłobie [G]leży,","By [Dm7]zbawić [G]ludzki [C]ród.","#Refren","Śpie[C]wa[A7]jcie, [Dm]anioło[Dm7]wie,","[G]Pasterze, [C]grajcie [G]Mu,","[C]Kłania[A7]jcie [Dm]się, królo[Dm7]wie,","Nie [G]budźcie [G7]Go ze [C]snu.","#2 zwr.","Pad[C]nijmy na ko[G]lana,","To [Dm7]Dziecię [G]to nasz [C]Bóg,","U[C]czcijmy niebios [G]Pana,","Mi[Dm7]łości [G]złóżmy [C]dług.","#Refren","Śpie[C]wa[A7]jcie, [Dm]anioło[Dm7]wie,","[G]Pasterze, [C]grajcie [G]Mu,","[C]Kłania[A7]jcie [Dm]się, królo[Dm7]wie,","Nie [G]budźcie [G7]Go ze [C]snu.","#3 zwr.","O [C]Boże niepo[G]jęty,","Kto [Dm7]pojmie [G]miłość [C]Twą?","Na [C]sianie wśród by[G]dlęty","Masz [Dm7]tron i [G]służbę [C]swą.","#Refren","Śpie[C]wa[A7]jcie, [Dm]anioło[Dm7]wie,","[G]Pasterze, [C]grajcie [G]Mu,","[C]Kłania[A7]jcie [Dm]się, królo[Dm7]wie,","Nie [G]budźcie [G7]Go ze [C]snu."],"do-szopy.musicxml"]]){const song=K.find(s=>s.id===id);Object.assign(song,{l,harmony:{...song.harmony,source,status:"draft",arrangement:"Zgodne harmonicznie z MusicXML",coverage:"3 zwrotki"}});if(id==="n")song.meter=[3,4];}

Object.assign(K.find(s=>s.id==="f"),{bpm:75,meter:[3,4],l:["#Zwrotka 1","[C]Cicha noc, święta noc","[G]Pokój niesie [C]ludziom wszem;","[F]A u żłobka [C]Matka święta","[F]Czuwa sama, [C]uśmiechnięta,","[G]Nad Dzieciątka [C]snem,","[C]Nad Dzie[G]ciątka [C]snem.","#Zwrotka 2","[C]Cicha noc, święta noc,","[G]Pastuszkowie [C]od swych trzód","[F]Biegną wielce [C]zadziwieni","[F]Za anielskich [C]głosem pienie,","[G]Gdzie się spełnił [C]cud,","[C]Gdzie się [G]spełnił [C]cud.","#Zwrotka 3","[C]Cicha noc, święta noc,","[G]Narodzony [C]Boży Syn;","[F]Pan wielkiego [C]majestatu","[F]Niesie dziś ca[C]łemu światu","[G]Odkupienie [C]win,","[C]Odku[G]pienie [C]win."]});

Object.assign(K.find(s=>s.id==="e"),{"k":"G","meter":[3,4],"l":["#Zwrotka 1","[G]Ach, ubo[D]gi [G]żło[D]bie,","[G]Cóż ja [Em]wi[Am]dzę [D]w tobie?","#Refren 1","[Am]Droższy wi[D]dok [G]niż ma [Em]niebo,","[Am]W maleń[D7]kiej o[G]sobie.","#Zwrotka 2","[G]Zbawicie[D]lu [G]dro[D]gi,","[G]Takżeś to [Em]u[Am]bo[D]gi!","#Refren 2","[Am]Opuściłeś [D]śliczne [G]nie[Em]bo,","[Am]Obrałeś [D7]barło[G]gi.","#Zwrotka 3","[G]Czyżeś nie [D]mógł [G]so[D]bie","[G]W największej [Em]oz[Am]do[D]bie","#Refren 3","[Am]Obrać pa[D]łacu [G]dro[Em]giego,","[Am]Nie w tym [D7]leżeć [G]żłobie?","#Zwrotka 4","[G]Na twarz u[D]pa[G]da[D]my,","[G]Czołem u[Em]de[Am]rza[D]my,","#Refren 4","[Am]Witając Cię [D]w tej [G]sta[Em]jence","[Am]Między [D7]bydlę[G]tami.","#Zwrotka 5","[G]Zmiłuj się [D]nad [G]na[D]mi,","[G]Obmyj z [Em]grze[Am]chów [D]łzami,","#Refren 5","[Am]Przyjmij serca [D]te [G]skru[Em]szone,","[Am]Które Ci [D7]skła[G]damy."],"harmony":{"status":"transcribed","source":"Partytura użytkownika","notation":"ChordPro"}});
