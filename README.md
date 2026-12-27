# Kanasta tracker

Licznik punktów do kanasty na telefon. Jedna strona HTML, bez serwera i kont.

- **Gra:** wpisujesz rozdanie, a aplikacja liczy sumy, próg pierwszego wyłożenia, kto rozdaje i kto wygrał. Solo (2 do 6 osób) albo w parach.
- **Statystyki:** wygrane, średnia na rozdanie i na partię, kanasty, zamknięcia, pary, bilans z każdym przeciwnikiem i rekordy.
- **Dane:** kod do skopiowania (base64) albo plik JSON. Druga osoba wczytuje go u siebie, a potem każdy prowadzi swoje dane osobno.

## Karty ze zdjęcia (wersja próbna)

Przy „Karty wyłożone” i „Karty w ręce” stuknij aparat. Zrób zdjęcie z góry, z widocznym rogiem każdej karty, popraw znaczniki i wybierz „Wpisz”. Na razie często się myli, więc sprawdzaj każdą kartę.

Zdjęcie zostaje w telefonie. Rozpoznawanie (około 20 MB, mniej po kompresji) pobiera się przy pierwszym zdjęciu, potem działa bez internetu. Skąd pochodzi model i jakie ma licencje: [foto/LICENCJE.md](foto/LICENCJE.md).

## Wyniki z Excela

**Więcej → Wczytaj kod, plik albo CSV**. Zapisz arkusz jako CSV (przecinek, średnik albo tabulator) w takim układzie:

- W pierwszym wierszu, od drugiej kolumny, imiona graczy. Dalej w tym samym wierszu nagłówki stron, np. `Ola, Marek` i `Kasia, Tomek`, a pod nimi wyniki końcowe partii, po jednej w wierszu.
- Kolumna `Data` jest opcjonalna. Bez niej partie wchodzą jako „Bez daty”.
- Wiersze `Runda1`, `Runda2`… w kolumnach graczy to partia, która jeszcze trwa. Wiersze `Czysta`, `Brudna`, `Czerwone3`, `Minus`, `Jokery`, `As, 2`, `K-8ki`, `7ki-3ki` i `Wygrana` opisują jej ostatnią rundę.

Ten sam plik możesz wczytać ponownie po dopisaniu wyników: dojdą tylko nowe, a rozdania dograne w aplikacji zostaną.

## GitHub Pages

1. W repozytorium: **Settings → Pages**.
2. **Source:** Deploy from a branch. **Branch:** `main`, folder `/ (root)`, **Save**.
3. Po chwili strona działa pod <https://cloudzik1337.github.io/KanastaTracker/>.

Na darmowym koncie GitHub Pages wymaga publicznego repozytorium. Wyniki nie trafiają do repozytorium, zostają w telefonie.

## Na telefonie

Otwórz adres i dodaj stronę do ekranu głównego, zanim zapiszesz pierwszą partię:

- **iPhone (Safari):** Udostępnij → Do ekranu początkowego.
- **Android (Chrome):** menu → Dodaj do ekranu głównego.

Potem działa też bez internetu. Na iPhonie aplikacja z ekranu ma osobną pamięć niż Safari.

## Gdzie są dane

W pamięci przeglądarki (`localStorage`, klucz `kanasta.v1`). Zwykłe ciasteczka mieszczą około 4 KB, czyli kilka partii. Wyczyszczenie danych przeglądarki usuwa wyniki, dlatego co jakiś czas zrób kopię: **Więcej → Wyślij komuś albo zrób kopię**.

## Zasady

Domyślnie klasyczna kanasta: czysta 500, mieszana 300, zamknięcie 100 (całą ręką 200), czerwona trójka 100, komplet 800, czarna trójka zostawiona w ręce −100, gra do 5000, pierwsze wyłożenie 15 / 50 / 90 / 120. Zamknąć i wygrać można bez czystej kanasty, wystarczą mieszane. Wszystko zmienisz w **Więcej → Zmień zasady domowe**. Przy bardzo nietypowych zasadach wybierz przy wpisie „Tylko wynik”.

## Zmiany w kodzie

Cała aplikacja jest w `index.html`, a rozpoznawanie kart w folderze `foto`. Liczenie punktów sprawdza `testy.mjs` (Node.js 20 lub nowszy):

```bash
node testy.mjs
```
