/* V3 locale. ES5 so older TV browsers can use the same localizer.
 * No location permission, stored IP address, or redirect. */
(function(w,d){
  var key="koledy-language-v3",manual=false,lang=/^pl(?:-|$)/i.test(navigator.language||navigator.userLanguage||"pl")?"pl":"en",listeners=[];
  try{var saved=localStorage.getItem(key);if(saved==="pl"||saved==="en"){lang=saved;manual=true;}}catch(e){}
  var strings={
    "Zainstaluj seeng.app":"Install seeng.app",
    "Więcej miejsca na tekst, akordy i nuty! Dodaj seeng.app do ekranu głównego i korzystaj z aplikacji bez pasków przeglądarki.":"More space for lyrics, chords and sheet music! Add seeng.app to your home screen and use the app without browser toolbars.",
    "Może później":"Maybe later",
    "Zainstaluj aplikację":"Install app",
    "Naciśnij Udostępnij, wybierz „Do ekranu głównego” (lub „Do ekranu początkowego”), włącz „Otwórz jako aplikację internetową”, jeśli dostępne, i potwierdź „Dodaj”. Następnie otwórz seeng.app z ekranu głównego.":"Tap Share, choose Add to Home Screen, enable Open as Web App if available, and confirm Add. Then open seeng.app from your home screen.",
    "Otwórz menu przeglądarki (⋮) i wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”. Jeśli tej opcji nie ma, otwórz seeng.app w Chrome.":"Open the browser menu (⋮) and choose Install app or Add to Home Screen. If these options are missing, open seeng.app in Chrome.",
    "W Safari naciśnij Udostępnij, wybierz „Do ekranu początkowego”, włącz „Otwórz jako aplikację internetową”, jeśli dostępne, i naciśnij „Dodaj”.":"In Safari, tap Share, choose Add to Home Screen, enable Open as Web App if available, and tap Add.",
    "Kolędy":"Christmas carols","Kolędy – telewizor":"Christmas carols – TV","Kolędy – pilot":"Christmas carols – controller",
    "Dołącz do muzykowania":"Join the music","Wybierz, do czego chcesz używać tego urządzenia.":"Choose how to use this device.",
    "URZĄDZENIE STERUJĄCE · WYMAGANE":"CONTROLLER · REQUIRED","DODATKOWE EKRANY · OPCJONALNE":"EXTRA SCREENS · OPTIONAL",
    "Pilot":"Controller","Wybieraj kolędy, uruchamiaj i zatrzymuj odtwarzanie. Steruj wszystkimi ekranami.":"Choose songs, start and stop playback, and control all screens.",
    "W każdej sesji potrzebny jest jeden pilot.":"Each session needs one controller.",
    "Tekst i akordy":"Lyrics and chords","Nuty i akordy":"Sheet music and chords",
    "Śpiewaj lub akompaniuj, korzystając z własnego ekranu.":"Sing or accompany using your own screen.",
    "Graj z nut dostosowanych do Twojego instrumentu.":"Play sheet music adapted to your instrument.",
    "Dodatkowe ekrany synchronizują się automatycznie z pilotem.":"Extra screens sync automatically with the controller.",
    "Brak zaproszenia. Możesz rozpocząć nową sesję.":"No invitation. You can start a new session.",
    "Wybierz piosenkę":"Choose a song","Zmień piosenkę":"Change song","Wybrana kolęda":"Selected song","Wróć":"Back",
    "Polskie kolędy":"Polish carols","Światowe kolędy":"Christmas Carols & Songs","Wybierz katalog":"Choose a catalog",
    "tytuł lub fragment tekstu":"title or lyrics","Nie masz jeszcze ulubionych. Wyłącz filtr i dotknij serduszka przy utworze.":"No favorites yet. Turn off the filter and tap a song’s heart.",
    "Nie znaleziono. Sprawdź pisownię albo wpisz fragment tekstu.":"No results. Check the spelling or try a line of lyrics.",
    "Ten katalog jest jeszcze w przygotowaniu.":"This catalog is still in preparation.",
    "Poprzednia":"Previous","Losuj":"Shuffle","Następna":"Next","Nuty":"Sheet music","Tekst":"Lyrics",
    "⛶ Pełny ekran":"⛶ Full screen","✕ Zamknij":"✕ Close","Zamknij":"Close","Pełny ekran":"Full screen",
    "Zmniejsz podgląd na telefonie":"Decrease phone preview size","Powiększ podgląd na telefonie":"Increase phone preview size",
    "Pokaż nuty na telefonie":"Show sheet music on phone","Pokaż tekst na telefonie":"Show lyrics on phone",
    "Zmniejsz nuty na telefonie":"Decrease sheet music size","Powiększ nuty na telefonie":"Increase sheet music size",
    "Wielkość tekstu na TV i telefonie":"TV and phone text size","Tekst TV i telefonu":"TV and phone text",
    "Zmniejsz tekst na TV i telefonie":"Decrease TV and phone text size","Powiększ tekst na TV i telefonie":"Increase TV and phone text size",
    "Przywróć domyślną wielkość tekstu":"Reset text size","Przywróć 100%":"Reset to 100%","Podgląd nut":"Sheet music preview",
    "Nabicie":"Count-in","Wstęp":"Intro","Wstęp muzyczny":"Musical intro","Wstęp – zmiana od następnego taktu":"Intro – change on the next bar","Przygrywka":"Interlude","REF x2":"Chorus ×2","Podwójny refren":"Repeat chorus",
    "Ta kolęda nie ma refrenu":"This song has no chorus","Przygrywka 2 takty":"2-bar interlude","Przygrywka 4 takty":"4-bar interlude","Brak przygrywki":"No interlude","Przygrywka między zwrotkami · 4 takty":"4-bar interlude between verses","Przygrywka między zwrotkami · 2 takty":"2-bar interlude between verses",
    "♫ Wstęp muzyczny":"♫ Musical intro","♫ Wstęp muzyczny aktywny":"♫ Musical intro active","Wstęp muzyczny: metronom bez uruchamiania tekstu i nut":"Musical intro: metronome only, lyrics and music wait",
    "Wstęp muzyczny – metronom bez uruchamiania tekstu i nut":"Musical intro – metronome only, lyrics and music wait",
    "Wstęp muzyczny: po naciśnięciu Start działa metronom, a tekst i nuty czekają. Ponownie naciśnij Wstęp, aby rozpocząć śpiew.":"Musical intro: Start runs the metronome while lyrics and music wait. Press Intro again to begin singing.",
    "Rytm":"Rhythm","Ósemki":"Eighth notes","Ćwierćnuty z kropką":"Dotted quarters","Ćwierćnuta":"Quarter note","Triola":"Triplet",
    "Brak podkładu dla tej kolędy.":"No backing track for this song.",
    "Ładowanie dźwięków instrumentów…":"Loading instrument sounds…",
    "Nie udało się załadować dźwięków. Dotknij Start, aby spróbować ponownie.":"Could not load instrument sounds. Tap Start to try again.",
    "Dźwięk jest niedostępny w tej przeglądarce.":"Audio is unavailable in this browser.",
    "Podkład testowy · melodia, akordy i bas z zapisu.":"Demo backing · melody, chords and bass from the score.",
    "Brak partii":"No part",
    "Metronom":"Click","Włącz lub wycisz: Metronom":"Enable or mute click","Głośność: Metronom":"Click volume",
    "Dzwonki":"Glockenspiel","Harfa":"Harp","Smyczki":"Strings","Arpeggio · ćwierćnuty":"Arpeggio · quarter notes","Arpeggio · ósemki":"Arpeggio · eighth notes",
    "Podkład":"Backing track","Metronom / podkład":"Metronome / backing","Tryb odtwarzania":"Playback mode","Dźwięk":"Sound",
    "Brak podkładu audio. Nabicie i tekst działają; mikser jest w przygotowaniu.":"No backing audio yet. Count-in and lyrics are available; the mixer is in development.",
    "Wstęp muzyczny: bez uruchamiania tekstu i nut":"Musical intro: lyrics and music wait",
    "Wstęp muzyczny – bez uruchamiania tekstu i nut":"Musical intro – lyrics and music wait",
    "Wstęp muzyczny: po naciśnięciu Start działa wybrany tryb, a tekst i nuty czekają. Naciśnij Wstęp ponownie, aby rozpocząć śpiew.":"Musical intro: Start runs in the selected mode while lyrics and music wait. Press Intro again to begin singing.",
    "Melodia":"Melody","Akordy":"Chords","Bas":"Bass","Perkusja":"Drums","Fortepian":"Piano","Flet":"Flute","Skrzypce":"Violin","Obój":"Oboe","Gitara":"Guitar","Organy":"Organ","Gitara basowa":"Bass guitar","Kontrabas":"Double bass","Ballada":"Ballad","Akustyczny":"Acoustic",
    "Dźwięk metronomu":"Metronome sound","Janczary":"Sleigh bells","Bongosy":"Bongos","Klasyczny metronom":"Classic metronome","Klasyczny":"Classic",
    "Pogłos: wł.":"Reverb: on","Pogłos: wył.":"Reverb: off","Opóźnienie dźwięku":"Audio delay","Prędkość przewijania":"Scroll speed","Wolno":"Slow","Średnio":"Medium","Szybko":"Fast",
    "Ustaw tempo":"Set tempo","Tempo w uderzeniach na minutę":"Tempo in beats per minute","Dotknij, żeby ustawić tempo ręcznie":"Tap to set tempo manually","Zwolnij tempo":"Decrease tempo","Przyspiesz tempo":"Increase tempo","Wystukaj tempo":"Tap tempo",
    "Tonacja":"Key","Metrum":"Meter","♭ Bemole":"♭ Flats","♯ Krzyżyki":"♯ Sharps","− Półton":"− Semitone","+ Półton":"+ Semitone",
    "Zapis akordów: bemole. Dotknij, żeby zmienić.":"Chord spelling: flats. Tap to change.","Zapis akordów: krzyżyki. Dotknij, żeby zmienić.":"Chord spelling: sharps. Tap to change.",
    "Pokaż akordy":"Show chords","Ukryj akordy":"Hide chords","Edytuj akordy":"Edit chords","Gotowe":"Done",
    "Tryb edycji. Dotknij litery, przed którą ma stać akord.":"Edit mode. Tap the letter before which the chord belongs.",
    "Nic nie wybrano.":"Nothing selected.","dur":"major","moll":"minor","zmniejszony":"diminished","zwiększony":"augmented","moll 7":"minor 7",
    "np. Am7/E":"e.g. Am7/E","Inny akord":"Other chord","Wstaw":"Insert","Usuń akord":"Remove chord","Cofnij":"Undo",
    "Przywróć oryginał":"Restore original","Przywrócić akordy z biblioteki?":"Restore the original chords?",
    "Wklej link z kodu QR":"Paste the QR invitation link","Kod z telewizora":"TV invitation code",
    "Zeskanuj kod QR":"Scan QR code","Uruchamianie aparatu…":"Starting camera…",
    "Skieruj aparat na kod QR wyświetlony na telewizorze.":"Point the camera at the QR code on your TV.",
    "To nie jest kod sesji tej aplikacji. Zeskanuj kod QR z telewizora.":"This is not a session code for this app. Scan the QR code on your TV.",
    "Aparat jest niedostępny. Zamknij okno i wklej link z kodu QR.":"Camera unavailable. Close this window and paste the QR invitation link.",
    "Brak dostępu do aparatu. Zezwól na dostęp w ustawieniach lub wklej link z kodu QR.":"Camera access denied. Allow access in settings or paste the QR invitation link.",
    "Nie udało się odczytać obrazu. Zamknij okno i wklej link z kodu QR.":"Could not read the image. Close this window and paste the QR invitation link.",
    "Nie udało się uruchomić skanera. Zamknij okno i wklej link z kodu QR.":"Could not start the scanner. Close this window and paste the QR invitation link.",
    "Zrób zdjęcie kodu QR":"Take a photo of the QR code","Odczytywanie zdjęcia…":"Reading photo…",
    "Nie rozpoznano kodu QR. Zrób zdjęcie ponownie lub wklej link z aparatu.":"No QR code recognized. Retake the photo or paste the link from your camera.",
    "Muzykujmy razem!":"Let's make music together!",
    "Zobacz i śpiewaj":"See it. Sing it.",
    "seeng.app – Zobacz i śpiewaj":"seeng.app – See it. Sing it.",
    "seeng.app – Dołącz do muzykowania":"seeng.app – Join the music",
    "seeng.app – Nuty i akordy":"seeng.app – Sheet music and chords",
    "Miejsce na reklamę wideo":"Video ad space",
    "Stworzyłem tę aplikację z myślą o wspólnym śpiewaniu i graniu.":"I created this app for singing and making music together.",
    "Śpiewnik jest darmowy. Jeśli umilił Ci święta, możesz postawić mi kawę ☕, pomagając pokryć koszty serwera i usług niezbędnych do jego działania.":"The songbook is free. If it made your Christmas a little brighter, you can buy me a coffee ☕ and help cover the cost of the server and services that keep it running.",
    "Postaw mi kawę":"Buy me a coffee","Postaw mi kawę na Suppi":"Buy me a coffee on Suppi",
    "Rozpocznij sesję":"Start a session","Zeskanuj kod QR wyświetlony na TV lub wklej link:":"Scan the QR code on your TV or paste the invitation link:","Link z kodu QR":"QR invitation link",
    "Aby korzystać z dużego ekranu, otwórz w przeglądarce telewizora adres:":"To use a big screen, open this address in your TV browser:",
    "Zeskanuj telefonem kod QR z telewizora lub wklej link poniżej. Możesz również rozpocząć sesję bez TV.":"Scan the TV QR code with your phone or paste the link below. You can also start a session without a TV.",
    "Połącz":"Connect","Rozpocznij sesję bez TV":"Start without TV","Rozpocznij sesję z TV lub bez TV.":"Start a session with or without a TV.",
    "Wybierz kolędę na telefonie":"Choose a song on your phone","Dodaj ekran":"Add screen","Dodaj ekran (tekst / nuty)":"Add screen (lyrics / music)","Udostępnij link":"Share link",
    "Najpierw rozpocznij sesję.":"Start a session first.","Zeskanuj aktualny kod QR z telewizora.":"Scan the current QR code shown on the TV.",
    "Łączenie z telewizorem...":"Connecting to TV...","Brak połączenia z telewizorem. Sprawdź, czy w Vercelu jest zmienna ABLY_API_KEY.":"TV connection lost. Check the Ably configuration.",
    "Nie udało się zapisać ustawień na tym urządzeniu.":"Could not save settings on this device.",
    "Uruchamianie aplikacji...":"Starting app...","Nie udało się wygenerować QR. Odśwież stronę.":"Could not create QR code. Refresh the page.",
    "Zeskanuj kod telefonem":"Scan the code with your phone","Brak sesji":"No session","Nieznany błąd połączenia":"Unknown connection error",
    "Nieprawidłowa odpowiedź API sesji":"Invalid session API response","Łączenie z sesją...":"Connecting to session...","Łączenie z Ably...":"Connecting...",
    "Kod pokoju":"Room code","Kod pokoju lub link QR":"Room code or QR link","Zeskanuj QR lub wpisz kod pokoju z TV:":"Scan the QR code or enter the room code from the TV:",
    "Wpisz kod w śpiewniku na telefonie.":"Enter this code in the songbook on your phone.",
    "Teraz przepisz nowy kod":"Now enter the new code","Teraz przepisz nowy kod z TV":"Now enter the new code from the TV",
    "Na telewizorze pojawi się drugi sześciocyfrowy kod. Wpisz go poniżej, aby potwierdzić połączenie.":"A second six-digit code will appear on the TV. Enter it below to confirm your connection.",
    "Wpisz go na telefonie, aby potwierdzić połączenie.":"Enter it on your phone to confirm the connection.",
    "6 cyfr":"6 digits","Nowy kod z TV":"New code from TV","Potwierdź połączenie":"Confirm connection","Wróć do pierwszego kodu":"Go back to the first code",
    "Wpisz sześć cyfr nowego kodu z TV.":"Enter the six digits of the new code from the TV.",
    "Kod potwierdzenia":"Confirmation code","Wpisz ten drugi kod na telefonie, aby potwierdzić połączenie.":"Enter this second code on your phone to confirm the connection.",
    "Spójrz na TV i wpisz drugi kod – potwierdzenie połączenia.":"Look at the TV and enter the second code to confirm your connection.",
    "Wpisz kod pokoju ponownie":"Enter room code again","Kod potwierdzenia wygasł. Wpisz nowy kod pokoju z TV.":"Confirmation expired. Enter the new room code from your TV.",
    "Nieprawidłowy kod potwierdzenia. Sprawdź drugi kod na TV.":"Incorrect confirmation code. Check the second code on your TV.",
    "Kod chwilowo niedostępny. Użyj QR.":"Code temporarily unavailable. Use the QR code.",
    "Za dużo prób. Odczekaj minutę lub zeskanuj QR.":"Too many attempts. Wait a minute or scan the QR code.",
    "Nie znaleziono kodu. Sprawdź aktualny kod na TV lub użyj QR.":"Code not found. Check the current code on the TV or scan the QR code.",
    "Zaproś":"Invite","Link do sesji":"Session link","Oczekiwanie na prowadzącego...":"Waiting for the controller...",
    "Sesja wygasła":"Session expired","Błąd sieci API sesji":"Session network error",
    "Instrument C":"C instrument","B♭ – trąbka / klarnet":"B♭ – trumpet / clarinet","E♭ – alt":"E♭ – alto","B♭ – tenor":"B♭ – tenor","E♭ – baryton":"E♭ – baritone","F – waltornia":"F – French horn","Gitara 8va":"Guitar 8va",
    "Klucz":"Clef","𝄞 Wiolinowy":"𝄞 Treble","𝄡 Altowy":"𝄡 Alto","𝄢 Basowy - 8va":"𝄢 Bass – 8va","Ustawienia instrumentu i klucza":"Instrument and clef settings","Ustawienia":"Settings",
    "Przewijanie":"Scroll","Strony":"Pages","Takt ✓":"Bar ✓","Takt ✗":"Bar ✗","Takt":"Bar","Takt ✕":"Bar ✕","Podświetlanie taktu":"Highlight measure","Mniej taktów w linii":"Fewer measures per line","Więcej taktów w linii":"More measures per line",
    "Łączenie…":"Connecting…","Poprzednia strona":"Previous page","Następna strona":"Next page","Brak nut dla tego utworu":"No sheet music for this song","Oczekiwanie na wybór utworu":"Waiting for a song",
    "Niepoprawny MusicXML":"Invalid MusicXML","Niezgodna liczba taktów":"Measure count mismatch","Brak zaproszenia":"No invitation"
  };
  var pairs=[
    [/^Wybrano: przed (.*)\. Akord: (.*)$/,function(m){return "Selected: before "+m[1].replace("końcem wersu","the end of the line")+". Chord: "+(m[2]==="brak"?"none":m[2]);},/^Selected: before (.*)\. Chord: (.*)$/,function(m){return "Wybrano: przed "+m[1].replace("the end of the line","końcem wersu")+". Akord: "+(m[2]==="none"?"brak":m[2]);}],
    [/^Zwrotka(?: (\d+))?$/,function(m){return "Verse"+(m[1]?" "+m[1]:"");},/^Verse(?: (\d+))?$/,function(m){return "Zwrotka"+(m[1]?" "+m[1]:"");}],
    [/^Refren(.*)$/,function(m){return "Chorus"+m[1].replace(/\(powt\.\)/g,"(repeat)");},/^Chorus(.*)$/,function(m){return "Refren"+m[1].replace(/\(repeat\)/g,"(powt.)");}],
    [/^Szukaj w bibliotece \((\d+) kolęd\)$/,function(m){return "Search catalog ("+m[1]+" songs)";},/^Search catalog \((\d+) songs\)$/,function(m){return "Szukaj w bibliotece ("+m[1]+" kolęd)";}],
    [/^♥ Ulubione \((\d+)\)$/,function(m){return "♥ Favorites ("+m[1]+")";},/^♥ Favorites \((\d+)\)$/,function(m){return "♥ Ulubione ("+m[1]+")";}],
    [/^tonacja (.+)$/,function(m){return "key "+m[1];},/^key (.+)$/,function(m){return "tonacja "+m[1];}],
    [/^Rytm · (.+)$/,function(m){return "Rhythm · "+m[1];},/^Rhythm · (.+)$/,function(m){return "Rytm · "+m[1];}],
    [/^(\d+) takt\.\/lin\.$/,function(m){return m[1]+" bars/line";},/^(\d+) bars\/line$/,function(m){return m[1]+" takt./lin.";}],
    [/^(\d+) milisekund$/,function(m){return m[1]+" milliseconds";},/^(\d+) milliseconds$/,function(m){return m[1]+" milisekund";}],
    [/^♫ (Nabicie|Przygrywka)(.*)$/,function(m){return "♫ "+(m[1]==="Nabicie"?"Count-in":"Interlude")+m[2].replace(/takty/g,"bars");},/^♫ (Count-in|Interlude)(.*)$/,function(m){return "♫ "+(m[1]==="Count-in"?"Nabicie":"Przygrywka")+m[2].replace(/bars/g,"takty");}]
  ];
  var prefixes=[["Usuń z ulubionych: ","Remove from favorites: "],["Dodaj do ulubionych: ","Add to favorites: "],["Błąd połączenia: ","Connection error: "],["Błąd przeglądarki: ","Browser error: "],["Błąd nut: ","Sheet music error: "],["Błąd: ","Error: "],["Błąd Ably","Connection error"]];
  var reverse={};Object.keys(strings).forEach(function(k){reverse[strings[k]]=k;});
  function translate(s,locale){
    if(typeof s!=="string")return s;
    locale=locale||lang;
    var trimmed=s.trim(),leading=s.slice(0,s.indexOf(trimmed)),trailing=s.slice(s.indexOf(trimmed)+trimmed.length),value=trimmed,m,i,p;
    if(!trimmed)return s;
    if(locale==="en"&&Object.prototype.hasOwnProperty.call(strings,value))value=strings[value];
    else if(locale==="pl"&&Object.prototype.hasOwnProperty.call(reverse,value))value=reverse[value];
    else{
      for(i=0;i<pairs.length;i++){p=pairs[i];m=value.match(p[locale==="en"?0:2]);if(m){value=p[locale==="en"?1:3](m);break;}}
      for(i=0;i<prefixes.length;i++){p=prefixes[i];var from=p[locale==="en"?0:1];if(value.indexOf(from)===0){value=p[locale==="en"?1:0]+value.slice(from.length);break;}}
    }
    return leading+value+trailing;
  }
  function section(s){return translate(s);}
  function excluded(node){
    var e=node.nodeType===1?node:node.parentElement;
    // Never translate lyrics, titles, sheet-music SVG, or user input.
    while(e){if(e.id==="score"||e.tagName==="SCRIPT"||e.tagName==="STYLE"||e.tagName==="SVG"||e.classList&&(e.classList.contains("l")||e.classList.contains("el")||e.classList.contains("ttl")||e.tagName==="SPAN"&&e.parentElement&&e.parentElement.classList.contains("song"))||e.tagName==="H2"&&e.parentElement&&e.parentElement.id==="sc")return true;e=e.parentElement;}
    return false;
  }
  var attrs=["aria-label","aria-valuetext","title","placeholder"];
  function localize(n){
    if(!n||excluded(n))return;
    if(n.nodeType===3){var a=translate(n.nodeValue);if(a!==n.nodeValue)n.nodeValue=a;return;}
    if(n.nodeType!==1&&n.nodeType!==9&&n.nodeType!==11)return;
    if(n.nodeType===1){for(var i=0;i<attrs.length;i++){var k=attrs[i],v=n.getAttribute(k),t=translate(v);if(v!==t)n.setAttribute(k,t);}}
    for(var child=n.firstChild;child;child=child.nextSibling)localize(child);
  }
  function paintSwitches(){
    var buttons=d.querySelectorAll("[data-language-toggle]");
    for(var i=0;i<buttons.length;i++){var b=buttons[i];b.textContent=lang==="pl"?"PL / EN":"EN / PL";b.setAttribute("aria-label",lang==="pl"?"Switch language to English":"Zmień język na polski");}
  }
  function set(next,persist){
    if(next!=="pl"&&next!=="en")return;
    if(persist){manual=true;try{localStorage.setItem(key,next);}catch(e){}}
    var changed=next!==lang;lang=next;d.documentElement.lang=lang;
    if(changed){localize(d.documentElement);listeners.slice().forEach(function(f){f(lang);});}
    paintSwitches();
  }
  w.I18n={text:translate,section:section,lang:function(){return lang;},set:set,onchange:function(f){listeners.push(f);},localize:localize,toggle:function(){set(lang==="pl"?"en":"pl",true);}};
  d.documentElement.lang=lang;
  w.addEventListener("storage",function(e){if(e.key===key&&(e.newValue==="pl"||e.newValue==="en"))set(e.newValue,false);});
  function boot(){
    localize(d.documentElement);paintSwitches();
    if(w.MutationObserver)new MutationObserver(function(records){records.forEach(function(r){if(r.type==="childList"){for(var i=0;i<r.addedNodes.length;i++)localize(r.addedNodes[i]);}else if(r.type==="characterData")localize(r.target);else if(r.type==="attributes")localize(r.target);});}).observe(d.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
    d.addEventListener("click",function(e){var b=e.target;while(b&&b!==d){if(b.getAttribute&&b.hasAttribute("data-language-toggle")){set(lang==="pl"?"en":"pl",true);break;}b=b.parentNode;}});
    if(!manual){try{var xhr=new XMLHttpRequest();xhr.open("GET","/api/locale",true);xhr.timeout=2500;xhr.onload=function(){if(!manual&&xhr.status===200)try{var x=JSON.parse(xhr.responseText);if(x.language==="pl"||x.language==="en")set(x.language,false);}catch(e){}};xhr.send();}catch(e){}}
  }
  if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",boot);else boot();
})(window,document);

