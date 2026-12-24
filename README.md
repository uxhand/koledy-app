# Kolędy na telewizor

- `/tv` – ekran telewizora (kod QR, potem tekst kolędy z akordami)
- `/` – pilot w telefonie (otwiera się po zeskanowaniu kodu QR)

## Uruchomienie
1. Wgraj wszystkie pliki z tego folderu do repozytorium na GitHubie.
2. W Vercelu: Add New → Project → wybierz to repozytorium. Framework: **Other**.
3. Settings → Environment Variables: dodaj `ABLY_API_KEY` (klucz z ably.com), zaznacz wszystkie środowiska.
4. Zrób Redeploy. Na telewizorze otwórz `https://twoj-adres.vercel.app/tv`.

## Dźwięk na TV – alternatywna trasa TURN (opcjonalna)

Domyślnie aplikacja próbuje połączenia bezpośredniego WebRTC przez STUN. Jeżeli sieć blokuje połączenie, można włączyć Cloudflare Realtime TURN:

1. Utwórz klucz TURN w panelu Cloudflare Realtime (https://developers.cloudflare.com/realtime/turn/).
2. W Vercel dodaj **CF_TURN_KEY_ID** oraz **CF_TURN_KEY_API_TOKEN** w Environment Variables dla odpowiednich środowisk. Nie umieszczaj sekretu w kodzie ani w przeglądarce.
3. Przed włączeniem skonfiguruj kontrolę zużycia i kosztów po stronie dostawcy. Endpoint wymaga biletu audio i ma limity na instancję, ale aplikacja pozwala publicznie tworzyć sesje.
4. Wdróż ponownie i sprawdź połączenie z TV. Serwer wydaje tymczasowe dane TURN (do dwóch godzin); podczas dłuższej sesji może być konieczne ponowne połączenie. Nie wszystkie stare przeglądarki TV obsługują WebRTC lub TURN/TLS.
