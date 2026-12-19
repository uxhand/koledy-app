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
