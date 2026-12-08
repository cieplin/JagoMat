# Pamięć Projektu (`MEMORY.md`)

## Aktualny Stan Prac
- **Zrealizowano (2026-12-08, Runda 1 `/grill-me`):** Zebrano profil edukacyjny i sensoryczny Jagody (6. klasa SP, GWO „Matematyka z plusem 6”, ADHD + Spektrum Aspergera, trudność z pamięcią proceduralną).
- **Zrealizowano (2026-12-08, Runda 2 `/grill-me`):** Doprecyzowano tryb **zajęć online Taty z Jagodą**, dodano **Strefę Taty (Tablice do lekcji online)** oraz ustalono pełną specyfikację pierwszego tematu (**Sprowadzanie do wspólnego mianownika**). Zaktualizowano [GEMINI.md](file:///c:/Users/lciep/Documents/Projects/Wizualizacje%20Jagoda/GEMINI.md).
- **Zrealizowano (2026-12-08, Krok 1A):** Zbudowano i przetestowano ekran startowy [index.html](file:///c:/Users/lciep/Documents/Projects/Wizualizacje%20Jagoda/index.html) oraz interaktywną **Tablicę Nauczyciela – Ułamki i wspólny mianownik** w [modules/tablica-ulamki.html](file:///c:/Users/lciep/Documents/Projects/Wizualizacje%20Jagoda/modules/tablica-ulamki.html) (wraz z testem logiki [tests/test_tablica_ulamki.js](file:///c:/Users/lciep/Documents/Projects/Wizualizacje%20Jagoda/tests/test_tablica_ulamki.js) – wszystkie asercje przeszły pomyślnie).
- **Zrealizowano (2026-12-08, Krok 1B):** Zbudowano i przetestowano **Moduł Jagody + Ściągawkę A4 („Wspólny mianownik”)** w [modules/jagoda-wspolny-mianownik.html](file:///c:/Users/lciep/Documents/Projects/Wizualizacje%20Jagoda/modules/jagoda-wspolny-mianownik.html) (3-stopniowe wygaszanie podpowiedzi, zwijany pomocnik rachunkowy, 1-stronicowa ściągawka A4 z identycznymi kolorami mianowników i kołami SVG jak na Tablicy Taty; podpięto w [index.html](file:///c:/Users/lciep/Documents/Projects/Wizualizacje%20Jagoda/index.html)).
- **Rozszerzono (2026-12-08):** Do modułu Jagody dodano zwijany panel **Zestaw zadań** (Tryb 2 i 3): automatyczny generator `1–20` unikalnych zadań (mianowniki `2–12`, `NWW ≤ 24`, wybór `+` / `−` / mix) oraz formularz dodawania własnych przykładów z zeszytu z walidacją i zapisem w `localStorage`. Testy w [tests/test_jagoda_wspolny_mianownik.js](file:///c:/Users/lciep/Documents/Projects/Wizualizacje%20Jagoda/tests/test_jagoda_wspolny_mianownik.js) przeszły (`ALL_STUDENT_MODULE_CHECKS_PASSED`).
- **Następny etap:** Testy z Jagodą oraz wybór kolejnego tematu z „Matematyki z plusem 6” (np. liczby mieszane z pożyczaniem, mnożenie i dzielenie ułamków lub ułamki dziesiętne).

## Kluczowe Ustalenia z Rundy 2 Wywiadu (2026-12-08)
1. **Zajęcia online i dwa typy pomocy:**
   - Tata prowadzi z Jagodą lekcje online (udostępnia ekran i obsługuje interaktywną tablicę na żywo).
   - Po lekcji materiały (zapisana rozpiska z lekcji w PDF, moduł HTML do ćwiczeń, ściągawka A4) muszą dać się łatwo wysłać w jednym pliku lub udostępnić pod prostym linkiem (np. GitHub Pages).
2. **Temat nr 1:** **Sprowadzanie do wspólnego mianownika** (rozszerzanie ułamków, dodawanie i odejmowanie o różnych mianownikach).
3. **Specyfikacja Tablicy Nauczyciela (`tablica-ulamki.html`):**
   - Ręczne rozpisywanie łańcuchów równości krok po kroku, np. `1/2 + 1/3 = 3/6 + 2/6 = 5/6` lub `1/2 = 3/6`.
   - Operacje: `+`, `-`, rozszerzanie/porównywanie (`=`) + opcjonalne małe okienka mnożnika (np. `×3` przy liczniku i mianowniku zgodnie z GWO).
   - **Wizualizacja kołowa (SVG) pod każdym ułamkiem:** mianownik = liczba wycinków koła, licznik = zamalowane wycinki; obsługa liczb mieszanych (pole całości) oraz automatyczne rysowanie wielu kół dla wartości > 1 (np. `7/6` = pełne koło `6/6` + koło `1/6`).
   - **Ten sam kolor dla tego samego mianownika:** stałe kolory przypisane do wartości mianownika, aby wizualnie odróżnić różne mianowniki i pokazać ich ujednolicenie po sprowadzeniu do wspólnego mianownika.
   - **Swoboda dydaktyczna + weryfikacja:** brak blokady przy wpisywaniu błędnej propozycji Jagody (by zobaczyła różnicę na kołach), delikatny wskaźnik `=` (zielony) / `≠` (pomarańczowy) oraz opcja nałożenia przerywanych linii cięcia na koło.
   - **Notatka z lekcji:** możliwość dodawania kolejnych przykładów jeden pod drugim i przycisk „Zapisz lekcję do PDF / Drukuj”.
4. **Kolejność prac:** Najpierw budujemy i testujemy Tablicę Nauczyciela (Krok 1A), potem na tym samym silniku kół i kolorów tworzymy Moduł ćwiczeń i Ściągawkę A4 dla Jagody (Krok 1B).
