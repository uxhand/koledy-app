# Kolędy na telewizor

- `/tv` – ekran telewizora (kod QR, potem tekst kolędy z akordami)
- `/` – pilot w telefonie (otwiera się po zeskanowaniu kodu QR)

## Uruchomienie
1. Wgraj wszystkie pliki z tego folderu do repozytorium na GitHubie.
2. W Vercelu: Add New → Project → wybierz to repozytorium. Framework: **Other**.
3. Settings → Environment Variables: dodaj `ABLY_API_KEY` (klucz z ably.com), zaznacz wszystkie środowiska.
4. Zrób Redeploy. Na telewizorze otwórz `https://twoj-adres.vercel.app/tv`.
