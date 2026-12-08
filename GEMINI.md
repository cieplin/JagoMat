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
1. **Temat Startowy: Sprowadzanie do wspólnego mianownika (dodawanie, odejmowanie, porównywanie/rozszerzanie):**
   - **Krok 1A (Priorytet bieżący) – Tablica Nauczyciela na lekcję online (`modules/tablica-ulamki.html`):**
     - Ręczne budowanie łańcuchów równości (np. `1/2 + 1/3 = 3/6 + 2/6 = 5/6` lub `1/2 = 3/6`).
     - Operacje `+`, `-`, rozszerzanie pojedynczych ułamków oraz opcjonalne okienka mnożnika (np. `×3` przy liczniku i mianowniku wg zapisu GWO).
     - Koła z wycinkami pod każdym ułamkiem (stały kolor dla danego mianownika, obsługa liczb mieszanych i ułamków > 1, opcjonalne linie cięcia, wskaźnik `=` / `≠`).
     - Dodawanie kolejnych przykładów na jednej lekcji + eksport/wydruk całej rozpisanej lekcji do PDF (`@media print`) dla Jagody.
   - **Krok 1B – Moduł ćwiczeń dla Jagody + Ściągawka A4 („Wspólny mianownik”):** Zbudowany na tym samym silniku wizualnym po zatwierdzeniu Tablicy Nauczyciela.
2. **Kolejne tematy ułamkowe:** Mnożenie i dzielenie ułamków zwykłych, ułamki dziesiętne i działania łączone.
3. **Dalsze działy z „Matematyki z plusem 6”:** Procenty, Liczby dodatnie i ujemne, Wyrażenia algebraiczne i równania, Geometria i jednostki.

## 4. Architektura i Stos Technologiczny
- **Frontend Offline-First + GitHub Pages Ready:** Samowystarczalne pliki HTML5 + CSS3 + Vanilla JS (SVG dla precyzyjnych wycinków kół na ekranie i w druku PDF), otwierane jednym kliknięciem lokalnie lub przez statyczny link online, zapis stanu w `localStorage`, style `@media print`.
- **Narzędzia i walidatory (Python):** Skrypty w Pythonie 3 (PEP 8, Type Hints, angielskie docstringi) do generowania/walidacji zadań matematycznych, szablonów oraz testów logiki ułamkowej.

## 5. Struktura Katalogów (Docelowa)
- `GEMINI.md` – specyfikacja projektu, zasady dydaktyczne i architektoniczne.
- `MEMORY.md` – dziennik decyzji projektowych i postępu prac.
- `index.html` – ekran startowy z podziałem na „Tablice na lekcję online (Tata)” oraz „Moduły i ściągawki (Jagoda)”.
- `modules/` – samowystarczalne moduły HTML (na start: `tablica-ulamki.html`).
- `src/` – skrypty Python wspierające logikę matematyczną, generatory i budowanie modułów.
- `tests/` – testy jednostkowe w Pythonie.
