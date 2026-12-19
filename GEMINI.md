# Specyfikacja Projektu: Wizualizacje Jagoda (`GEMINI.md`)

## 1. Cel Projektu i Kontekst Zajęć Online
Tworzenie spersonalizowanych pomocy naukowych z matematyki dla **Jagody** (uczennica **6. klasy szkoły podstawowej**) oraz interaktywnych tablic dla **Taty** do tłumaczenia materiału na żywo podczas **zajęć online** (udostępnianie ekranu).

Projekt dzieli się na dwie spójne wizualnie strefy:
1. **Strefa Taty (Tablice do lekcji online):** Narzędzia obsługiwane przez Tatę podczas udostępniania ekranu na lekcji online – do wspólnego, ręcznego rozpisywania przykładów na żywo, testowania hipotez Jagody i eksportu zapisanej lekcji jednym kliknięciem do PDF jako notatki po zajęciach.
2. **Strefa Uczennicy (Moduły Jagody + Ściągawki A4):** Samowystarczalne materiały do samodzielnego utrwalania po lekcji (łatwe do wysłania jako jeden plik HTML/PDF lub wystawienia pod prostym linkiem, np. GitHub Pages) oraz jednostronicowe ściągawki A4 do wydruku nad biurko.

## 2. Profil Uczennicy i Wytyczne Neurodydaktyczne
- **Klasa i program:** 6. klasa SP, podręcznik **GWO „Matematyka z plusem 6”** (zapis, w tym mnożniki rozszerzania przy liczniku i mianowniku, oraz kolejność kroków w 100% zgodne ze szkołą).
- **Neuroatypowość:** **ADHD** + **Spektrum Autyzmu (Zespół Aspergera)**.
- **Główna bariera:** **Zapamiętywanie kolejności kroków w algorytmach** (pamięć proceduralna) dodatkowo utrudniane przez przeciążanie pamięci roboczej bieżącymi rachunkami.

### Zasady Wizualizacji Ułamków (Wspólny silnik dla Tablicy Taty i Modułów Jagody)
1. **Wizualizacja kołowa pod każdym ułamkiem:**
   - **Mianownik** = liczba równych wycinków koła.
   - **Licznik** = liczba zamalowanych wycinków koła.
   - **Całości i ułamki niewłaściwe (> 1):** Obsługa liczb mieszanych (opcjonalne pole na całości, np. `1 1/6`) oraz automatyczne rysowanie kolejnych kół obok siebie, gdy wartość przekracza 1 całość (np. `5/4` rysuje jedno pełne koło `4/4` i drugie z `1/4`).
2. **Ten sam kolor dla tego samego mianownika:**
   - Każdy mianownik ma przypisany stały, stonowany kolor (np. `/2`, `/3`, `/4`, `/5`, `/6` itd.).
   - Efekt dydaktyczny: w `1/2 + 1/3 = 3/6 + 2/6 = 5/6` koła `1/2` i `1/3` mają różne kolory i wielkości wycinków (widać, że nie można ich od razu zsumować), a po sprowadzeniu do `/6` wszystkie wycinki przyjmują ten sam kolor i rozmiar.
3. **Linie cięcia (dowód „dlaczego”):** Możliwość nałożenia przerywanych linii podziału na koło (pokazujących, że rozszerzenie np. `1/2` przez `×3` na `3/6` tylko tnie ten sam zamalowany obszar na drobniejsze kawałki).

### Zasady Projektowania Dydaktycznego (Moduły Jagody)
1. **Najpierw „dlaczego”, potem procedura:** Wizualny sens działania przed regułą.
2. **3-stopniowe wygaszanie podpowiedzi (Scaffolding & Fading):**
   - **Tryb 1 – Zobacz:** Wizualizacja + checklista kroków (`Krok 1 → Krok 2 → Krok 3`) odsłaniana po jednym kroku.
   - **Tryb 2 – Policz z listą:** Rozwiązywanie przykładu z widoczną obok checklistą kroków do odhaczania.
   - **Tryb 3 – Przypomnij sobie (Active Recall):** Kroki zakryte; Jagoda wybiera kolejny krok z opcją podejrzenia podpowiedzi jednym kliknięciem.
3. **Odciążenie pamięci roboczej:** Zwijany **„Pomocnik rachunkowy”** (wielokrotności / tabliczka mnożenia).
4. **Ściągawka nad biurko (A4):** Czysty widok wydruku na 1 stronie A4 (`@media print`).

### Zasady Sensoryczne i UI/UX (ADHD + Spektrum Aspergera)
- **Czysty minimalizm:** Tylko geometryczne koła/paski i liczby – zero historyjek, maskotek i ozdobników.
- **Spokój sensoryczny:** Brak zegarów, dźwięków, migających animacji i konfetti; stonowane tło o dobrym kontraście.
- **Jeden krok / klarowny układ:** Krótkie, dosłowne polecenia bez metafor.
- **Bezpieczny feedback:** Na tablicy możliwość swobodnego wpisania błędnej propozycji Jagody, by sama zobaczyła różnicę wielkości wycinków na kołach, wsparta łagodnym sygnałem przy znaku równości (zielone `=` gdy strony są równe, pomarańczowe `≠` gdy wartości się różnią).

## 3. Roadmapa i Kolejność Realizacji
1. **Temat 1: Sprowadzanie do wspólnego mianownika (`+`, `−`, skracanie i wyłączanie całości) — ZREALIZOWANE:**
   - **Tablica Nauczyciela (`modules/tablica-ulamki.html`):** Łańcuchy równości `+`/`−`, koła SVG ze stałymi kolorami mianowników, linie cięcia, liczby mieszane, mnożniki rozszerzania `×n`, wskaźnik `=` / `≠`, eksport lekcji do PDF.
   - **Moduł Jagody + Ściągawka A4 (`modules/jagoda-wspolny-mianownik.html`):** Stała 5-krokowa procedura (wspólny mianownik → mnożniki → rozszerzanie → dodawanie/odejmowanie → uporządkowanie wyniku: skrócenie i wyłączenie całości), 3 tryby wygaszania podpowiedzi, generator + własne przykłady, pomocnik wielokrotności i karta A4.
2. **Temat 2: Mnożenie i dzielenie ułamków zwykłych i liczb mieszanych (`·`, `:`) — ZREALIZOWANE:**
   - **Tablica Nauczyciela (`modules/tablica-mnozenie-dzielenie.html`):** Dedykowana tablica `·` / `:` z liczbami mieszanymi, przekreślaniem przy skracaniu na krzyż (z walidacją poprawności skracania), opcjonalną prostokątną siatką pola, kołami SVG, wskaźnikiem `=` / `≠` i wydrukiem lekcji do PDF.
   - **Moduł Jagody + Ściągawka A4 (`modules/jagoda-mnozenie-dzielenie.html`):** Stała 4-krokowa procedura GWO (zamiana na ułamki niewłaściwe → dzielenie na mnożenie przez odwrotność → skracanie przed mnożeniem → wymnożenie i wyłączenie całości), wizualizacja prostokątnej siatki „część z części” oraz grupowania porcji „ile razy się mieści”, 3-poziomowy generator i ściągawka A4.
3. **Ukryty Raport Aktywności Jagody (tylko dla Taty) — ZREALIZOWANE:**
   - Cichy moduł telemetrii (`modules/shared-tracker.js`) wpięty w moduły Jagody (kolejka offline w `localStorage` + wysyłka w tle `text/plain` POST do webhooka Google Apps Script połączonego z prywatnym Arkuszem Google Taty `1Ho2jY5lzbxcaJikjJRp0iSEE_mAb6CZZXHmdWMS2lqE`).
   - Niepodlinkowany w żadnym widocznym menu panel `modules/raport.html` (chroniony PIN-em Taty, automatycznie wykluczający przeglądarkę Taty ze statystyk Jagody).
4. **Temat 3: Ułamki dziesiętne (`+`, `−` oraz `·`, `:`) — ZREALIZOWANE:**
   - **Dodawanie i odejmowanie (`modules/tablica-dziesietne-dodawanie-odejmowanie.html`, `modules/jagoda-dziesietne-dodawanie-odejmowanie.html`):** Łańcuchy równości na dokładnej arytmetyce całkowitoliczbowej (`BigInt`), kolorowy słupek „przecinek pod przecinkiem”, dopisywanie zer, siatka `10×10`, stałe 4 kroki GWO, 3-poziomowy generator, ściągawka A4 i ciche śledzenie postępów.
   - **Mnożenie i dzielenie (`modules/tablica-dziesietne-mnozenie-dzielenie.html`, `modules/jagoda-dziesietne-mnozenie-dzielenie.html`):** Zliczanie miejsc po przecinku, przesuwanie przecinka w dzieleniu (`×10 / ×100`), siatka `10×10` dla mnożenia, stałe 4 kroki GWO (z walidacją dokładnych ułamków skończonych), 3-poziomowy generator, ściągawka A4 i ciche śledzenie postępów.
5. **Kolejne działy z „Matematyki z plusem 6”:** Działania łączone (ułamki zwykłe i dziesiętne razem), Procenty, Liczby dodatnie i ujemne, Wyrażenia algebraiczne i równania, Geometria i jednostki.

## 4. Architektura i Stos Technologiczny
- **Frontend Offline-First + GitHub Pages Ready:** Samowystarczalne pliki HTML5 + CSS3 + Vanilla JS (SVG dla precyzyjnych wycinków kół i siatek pola na ekranie i w druku PDF), otwierane jednym kliknięciem lokalnie lub przez statyczny link online (`https://cieplin.github.io/JagoMat/`), zapis stanu w `localStorage`, style `@media print`.
- **Cicha synchronizacja postępów:** Google Sheets + Google Apps Script Web App (`scripts/google-apps-script-raport.gs`).
- **Testy automatyczne:** Skrypty weryfikujące logikę matematyczną, generatory, telemetrię i niewidoczność panelu raportu w `tests/` (Node.js `assert`).

## 5. Struktura Katalogów
- `GEMINI.md` – specyfikacja projektu, zasady dydaktyczne i architektoniczne.
- `MEMORY.md` – dziennik decyzji projektowych i postępu prac.
- `index.html` – ekran startowy z podziałem na „Strefa Taty – Zajęcia online” oraz „Strefa Jagody – Ćwiczenia i ściągawki A4”.
- `modules/` – moduły HTML oraz `shared-tracker.js` i ukryty `raport.html`.
- `scripts/` – kod webhooka `google-apps-script-raport.gs` do Arkusza Google.
- `tests/` – automatyczne testy jednostkowe i integracyjne JS.
