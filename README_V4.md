# MINEVORA Website V4 — Medieval Forest

Statyczna, dwujęzyczna witryna dla GitHub Pages. Wspólne kolory, typografia, baner i ikony pochodzą z projektu MINEVORA Launcher RC39. Pliki graficzne z launchera zostały zoptymalizowane do WebP; nie publikowano jego prywatnej paczki ani kodu.

## Zawartość
- Start, Launcher i pobieranie, Serwery, Tryby, Mapy, Ranking, Pomoc.
- Polski i angielski (wybór zapisuje się w przeglądarce).
- Katalog serwerów: wyszukiwanie nazwy/adresu i kategorie, reset filtrów.
- Galeria 10 map: 9 aren i lobby, przełączanie renderu/planów, powiększenie.
- Ranking: publiczny eksport JSON, lokalny import, sortowanie XP/PvP, wyszukiwanie.
- Brak fikcyjnych statusów online i danych graczy.

## Publikacja
- Gałąź `v4-rebuild` zawiera witrynę przygotowaną do przeglądu. Przed połączeniem do `main` sprawdź automatyczny workflow **MINEVORA V4 - website validation**.
- W Settings → Pages źródło powinno wskazywać gałąź publikacyjną (np. main) i katalog / (root). Nie zmieniaj istniejącej domeny/DNS w ciemno: dla projektu docelowy adres to www.minevora.pl, ustawienia Pages wymagają potwierdzenia w panelu.
- Po publikacji sprawdź domenę, HTTPS oraz pobieranie plików.
- Publiczne wydania launchera: https://github.com/cubeverse12/minevora-launcher/releases; dostępny publiczny tag 18.3.7. Archiwum 12.2 zachowano pod dawną nazwą, nie jest ono aktualnym launcherem.

## Testy
```sh
node --check v4.js
python -m pip install playwright lxml
python -m playwright install chromium
python tests/test_v4.py
```
Test sam uruchamia lokalny serwer HTTP. Sprawdza wszystkie podstrony w PL/EN, szerokościach 320/390/768/1440 px, zasoby, menu, filtry trybów, galerię, katalog serwerów i ranking. Dane testowe są przechwytywane wyłącznie w testowej przeglądarce i nigdy nie są publikowane.

## Dane
`servers.json` zawiera pustą listę. Nie ma backendu zgłoszeń ani zaplecza hostingu. Dodawanie przez stronę jest wyłączone. Administrator może później edytować plik w repozytorium; schemat wpisu: name (tekst), address (tekst adresu), categories (tablica nazw z filtrów), opcjonalne description (obiekt pl/en). Status nie jest pobierany na żywo. Nie dodawaj niezweryfikowanych adresów.

`ranking.json` to wyłącznie zweryfikowany pod kątem formatu eksport: nick, xp, wins, losses, kills, deaths. Nie publikuj danych osób bez ich zgody.

## Uwagi
- Serwer MINEVORA nie działa; brak hostingu i IP. Aktualizacja witryny nie aktualizuje samego launchera.
- Galeria zawiera wizualizacje koncepcyjne oraz prawdziwe rzuty schematów, nie zdjęcia z działającego serwera.
- Stare zasoby pozostają w repozytorium dla zgodności wstecznej. Usunięto niedziałające odwołania do nieistniejącego together.html.
