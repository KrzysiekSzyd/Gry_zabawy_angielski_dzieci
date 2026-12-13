# SLOWNIK.md — Słownik pojęć projektu Gry_zabawy_angielski_dzieci

> Żeby użytkownik i AI rozumieli te same słowa tak samo. Gdy pojawia się nowe pojęcie — dopisz je tutaj.

| Pojęcie | Znaczenie w projekcie |
| :--- | :--- |
| **D-0XX / P-0X** | Numer decyzji (`DECYZJE.md`) / numer pytania otwartego (`POSTEP.md`). |
| **Plansza 2.5D „Pop-up”** | Duża, pochylona w perspektywie plansza przygody z rozwidlającymi się ścieżkami, po której stojące pionowo awatary przemieszczają się kliknięciem do kolejnych lokacji (`D-008`). |
| **Energia tury (⚡)** | Liczba punktów ruchu dostępna dla aktywnego gracza w jednej turze na planszy przed przekazaniem urządzenia kolejnej osobie (`D-009`). |
| **Grzybek-Wiadomość (🍄)** | Wiadomość-niespodzianka zostawiana przez gracza na planszy dla innych uczestników; znika z mapy po odczytaniu (`D-009`). |
| **Angielska Pajęczyna (🕸️)** | Zasadzka językowa pojawiająca się przy każdym przemarszu między lokacjami — wymaga rozwiązania 5 pytań (wybór, uzupełnianie zdania lub wpisywanie słowa), aby przeciąć sieć pająka Gitgita i iść dalej (`D-002`, `D-007`, `D-008`, `D-009`, `D-011`). |
| **Pająk Gitgit** | Przyjazny leśny pająk z Angielskiej Pajęczyny (`SpiderWebModal.tsx` i `Mission1Stage2Web.tsx`), łapiący bohatera w swoją świetlistą sieć (`D-011`). |
| **Lili i Laura** | Gotowe ilustrowane bohaterki startowe w modelu hybrydowym (oryginalny wycięty portret głowy + pełne przebieranie strojów, czapek, dodatków i zwierzaków, `D-006`, `D-010`). |
| **Osobisty Słowniczek i dobór 60/20/20** | Indywidualny rejestr użytych słówek i poziomu opanowania (`wordStats` 0–100%, z surowszą karą za błędy pisowni) oraz algorytm losujący ok. 60% znanych, 20% słabszych i 20% nowych/słabszych słów (`wordMastery.ts`, `WordDictionaryModal.tsx`, `D-013`). |
| **Mini-gry przystankowe** | 4 krótkie zręcznościowo-językowe mini-gry na polach pośrednich mapy 2.5D: *Łowienie Rybek* (Brzeg Rzeki), *Nocna Latarka* (Polana Sowy), *Leśny Koszyk* (Sosnowy Zakręt) i *Motylkowe Pary* (Słoneczna Łąka) (`D-014`). |
| **Chmurne Lotnisko (3D)** | Mini-gra lotnicza w silniku **Three.js** (`AirportFlightGame.tsx`, `FlightCanvas3D.tsx`): lot samolotem z perspektywy zza ogona, przelot przez bramki ze słówkami z puli 60/20/20 i omijanie burzowych chmur po jeden z Kluczy do Zamku (`D-008`, `D-015`). |
| **Most nad Rzeką (Matter.js)** | Fizyczna mini-gra konstrukcyjna (`BridgeBuilderGame.tsx`, `BridgePhysicsCanvas.tsx`): zdobywanie desek i wsporników w quizie angielskim, budowa mostu kratownicowego z podglądem naprężeń na żywo oraz przejazd autka testowego (`D-002`, `D-016`). |
| **Śnieżne Wzgórze (Bitwa na Śnieżki)** | Zimowa mini-gra zręcznościowo-fizyczna (`SnowballBattleGame.tsx`, `SnowballPhysicsCanvas.tsx`): strzelanie śnieżkami z procy z parabolą lotu uwzględniającą wiatr, burzenie lodowych fortów i trafianie bałwanków ze słówkami (`D-002`, `D-016`). |
| **Labirynt Zamku Skarbów (🏰)** | Finałowa mini-gra 2D w Zamku po zebraniu 3 Kluczy (`CastleMazeGame.tsx`, `CastleMazeCanvas.tsx`, `castleMazeGenerator.ts`): losowy labirynt zamkowych korytarzy z 3 Magicznymi Bramami na angielski (60/20/20 + lektor), ukrytymi gwiazdkami, iskierką-kompasem, mgłą pochodni i patrolami na wyższych poziomach oraz Wielką Skrzynią Skarbów w Sali Tronowej (`D-017`). |
