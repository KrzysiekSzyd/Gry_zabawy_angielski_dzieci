# POSTEP.md — Dziennik pracy, stan projektu i pomysły

> **Pierwsza rzecz do przeczytania na początku każdej rozmowy** (zaraz po `CEL_PROJEKTU.md`).
> AI aktualizuje ten plik na koniec każdej sesji. Najnowsze wpisy zawsze na górze.

---

## 📍 Ostatnia sesja
**2026-12-14 — Wdrożenie `PACZKA-Q4` („Wydajność, PWA, Refaktoryzacja, Kopia profili i Sklepik za `⭐`”)**
- **Zrealizowano wszystkie 4 pozostałe pozycje z [`AUDYT_JAKOSCI.md`](AUDYT_JAKOSCI.md) oraz propozycję Sklepiku za gwiazdki (`D-021`):**
  - **`P2-12` (Code Splitting i ~13× lżejszy start):** zamieniono statyczne importy `AdventureBoardScreen`, `Mission1Flow`, `Mission1Stage1` oraz `CarDriveGame` na `React.lazy` + `<Suspense>`; skonfigurowano `build.rolldownOptions.output.codeSplitting.groups` (`vendor-phaser`, `vendor-three`, `vendor-react`) w `vite.config.ts` — główny plik startowy `dist/assets/index-*.js` spadł z **`1 856,59 kB` do `143,52 kB`** (`41,77 kB` gzip).
  - **`P3-01` (PWA i dostępność mobilna):** wygenerowano rastrowe ikony `public/pwa-192.png`, `public/pwa-512.png`, `public/pwa-512-maskable.png` i `public/apple-touch-icon.png` (180×180), usunięto `maximum-scale=1.0, user-scalable=no` z `index.html`, skonfigurowano Workbox (`cleanupOutdatedCaches`, `clientsClaim`, `skipWaiting`) oraz dodano baner aktualizacji `PwaUpdateBanner.tsx` (`useRegisterSW` + sprawdzanie na `visibilitychange`).
  - **`P3-02` (Wspólne moduły i refaktoryzacja minigierek):** wydzielono `src/utils/shuffle.ts` (`shuffleArray` Fishera-Yatesa), `src/components/minigames/shared/useMiniGameProfile.ts`, `AudioPromptBar.tsx` oraz `MiniGameRewardScreen.tsx` i wdrożono je w słowniku (`vocabulary.ts`), `wordMastery.ts`, `castleMazeGenerator.ts`, `FlightCanvas3D.tsx` i wszystkich 8 minigrach z `minigames/`.
  - **`P3-04` (Kopia zapasowa profili `.json`):** dodano `normalizeProfile`, `exportProfilesBackup`, `parseProfilesBackup` i `mergeImportedProfiles` (`'merge'` zachowujące najwyższe gwiazdki/misje/statystyki słówek i unię przedmiotów vs `'replace'`) w `src/utils/storage.ts`, modal `ProfileBackupModal.tsx` oraz przycisk `💾 Kopia` w `ProfileSelectScreen.tsx`.
  - **Sklepik Leśnego Kupca za `⭐` z lektorem EN:** dodano 16 nowych przedmiotów sklepowych (`4` stroje, `4` czapki, `4` dodatki, `4` zwierzaki) z `shopPrice` w `src/data/avatarItems.ts` (odizolowanych od 11 nagród ze skrzyń w `getRewardableItems`), wektorowe grafiki SVG w `AvatarView.tsx` (w tym `acc_wings` za tułowiem, gwiezdne/przeciwsłoneczne okulary, muszka, nowe czapki i stroje dla Lili/Laury/własnego awatara), zakładkę `🛒 Sklepik Leśnego Kupca` z filtrami kategorii, żywą przymiarką z `speakEnglish` (bez zapisywania niekupionych rzeczy!) i reaktywną aktualizacją salda w `AvatarCreatorModal.tsx` + przycisk koszyka na kafelkach w `ProfileSelectScreen.tsx`.
- **Weryfikacja:** `npm test` (`7` plików, `30/30` testów PASS w `2.56 s`, w tym nowe `avatarShop.test.ts`, `shuffle.test.ts` i rozszerzony `storage.test.ts`), `npx tsc --noEmit && npm run build` (`tsc -b && vite build` kod `0`, `index-*.js` `143,52 kB`, `vendor-react` `218,21 kB`, `vendor-three` `549,24 kB`, `vendor-phaser` `1 366,85 kB`, `33` wpisów PWA), testy przeglądarkowe QA na porcie `4177` (`1280×800` i `375×812`, `0` błędów konsoli/strony).
- **Publikacja:** Zacommitowano (`beb04fc`) i wypchnięto komplet pakietów `PACZKA-Q1`–`PACZKA-Q4` na `origin/main`; workflow GitHub Actions `Deploy to GitHub Pages` (`49386162367`) zakończony sukcesem (`build` 21 s + `deploy` 11 s).

## ➡️ Następne kroki (w kolejności)
1. 🟡 Test na fizycznym telefonie (iOS/Android) nowej wersji z GitHub Pages (`https://krzysiekszyd.github.io/Gry_zabawy_angielski_dzieci/`), instalacja PWA na ekranie głównym i sprawdzenie odświeżania `PwaUpdateBanner`.
2. 💡 **Multiplayer wielourządzeniowy (Etap 2 / LIVE) + przenoszenie profilu kodem/QR** (wg `D-003`, `D-004`).

---

## ❓ Pytania otwarte (czekają na decyzję użytkownika)
| ID | Pytanie | Skąd | Blokuje? |
| :--- | :--- | :--- | :--- |
| — | Brak otwartych pytań projektowych | — | Nie |

---

## ✅ Działa poprawnie
- **Wydajność, PWA, kopia profili i Sklepik za `⭐` (`PACZKA-Q4` — zweryfikowano testami `30/30` i w przeglądarce):** główny chunk startowy `index-*.js` zmniejszony ~13× do `143,52 kB` (leniwe ładowanie planszy, misji i silników Phaser/Three), ikony PNG i baner aktualizacji `PwaUpdateBanner.tsx`, wspólne moduły `shuffle.ts` + `minigames/shared/`, bezpieczny eksport/import profili `.json` (`ProfileBackupModal.tsx`) oraz **Sklepik Leśnego Kupca** (16 przedmiotów za gwiazdki z przymierzalnią i lektorem EN).
- Kompilacja TypeScript + Vite + PWA (`tsc -b && vite build` kończy się kodem 0 i generuje leniwe chunki + `dist/sw.js`) oraz automatyczna brama **`Vitest`** (`npm test` — `7` plików, `30/30` testów jednostkowych i krok w `.github/workflows/deploy.yml`).
- **Dopieszczanie gier i Mobile UX (`PACZKA-Q3` — zweryfikowano testami i w przeglądarce):** bezpieczne czyszczenie timerów `useSafeTimeouts` w 8 komponentach i atomowe `+5 ⭐` w `SpiderWebModal`, cleanup WebGL i D-pad krzyżakowy w `FlightCanvas3D`, zwijana `⚙️ Strefa Treningowa` bez farmienia unikalnych skrzyń, budżet Mostu `4🪵 + 7🔩` z bonusem inżynierskim i dotykiem węzłów `44 px`, odsunięta proca i priorytet celu w Śnieżkach, blokada ślepego klikania w Sowie (`>= 180 ms` oświetlenia), gładka maska pochodni i aura patroli L3 w Labiryncie, fizyka L2/L3 i obustronne błędy w Motylkach oraz skala `40%+4×15%`, krótszy czas (`compactMode`) i `⏸️ Pauza` w Leśnym Rajdzie.
- **Czysta baza słów, przyimki i algorytm `60/20/20` (`PACZKA-Q2` — zweryfikowano testami i w przeglądarce):** baza **`174` słówek** (`167` w `VOCABULARY_POOL` w 14 kategoriach z nową kategorią `📍 Przyimki`, 100% unikalnych emoji, wykluczenie `clo_boots` w Rybkach, `showPolishInSpelling` na Poziomie 3, `49` słówek Poziomu 3), **`36` zdań** z naprawionymi `wordId`, transformata Schwartza, `preferredLevel` (~70/30), odblokowanie nowych słów dla `count = 2..3`, losowa kolejność formatów 3 Bram Zamku oraz uczciwa skuteczność `Bez błędu: X/Y` (`firstTryCorrect`) w `WordDictionaryModal.tsx`.
- **Utrwalanie ustawień, ochrona zapisanej wyprawy i TTS (`PACZKA-Q1` — zweryfikowano w przeglądarce):** trwały zapis drużyny, trudności fizyki i wyciszenia (`druzyna_slow_settings_v1`), baner `Zapisana wyprawa czeka!`, modal ostrzeżenia przed nadpisaniem wyprawy inną drużyną, wznawianie planszy niezależnie od kolejności zaznaczenia bohaterów, niezawodny lektor Web Speech API (`voiceschanged` + 45 ms po `cancel()` + `resume()`) oraz obsługa wyciszenia/braku głosu (`👁️ Pokaż napis` i automatyczne odkrywanie słowa).
- **Zagadki bez spoilerów, pisownia i dwuetapowe podpowiedzi (`PACZKA-Q1`):** pytania wyboru bez zdradzającego emoji, czyszczenie błędnego wpisu i uzupełnianie prefiksu z animacją `shake` i synchronizacją banku liter w `QuestionSolver`, oraz 2-etapowe podpowiedzi (`Podpowiedź` → `Znaczenie PL`) bez auto-PL na Poziomie 1 i bez polsko-polskiego dopasowania w Lotnisku 3D, Śnieżkach, Rybkach i Koszyku.
- **Zweryfikowano na fizycznym telefonie (iOS/Android) przez GitHub Pages:** płynne działanie planszy 2.5D, przycisk `Sprawdź odpowiedź`, słowniczek oraz 4 mini-gry przystankowe z Etapów A–C.
- Profile startowe **Lili** i **Laury**, jednorazowa migracja w `storage.ts`, hybrydowy kreator/edytor 3 stylów z pełnym przebieraniem i zapis w `localStorage`.
- **Indywidualny Słowniczek (`WordDictionaryModal.tsx`) i silnik 60/20/20 (`wordMastery.ts`):** baza `174` słówek i `36` zdań *Tiger & Friends* 1–3, śledzenie błędów ogólnych oraz pisowni per gracz i adaptacyjny dobór pytań we wszystkich trybach.
- **Plansza 2.5D „Pop-up” (`AdventureBoardScreen.tsx`):** płynne przesuwanie `touch-none` + `rAF` + bezwładność, pinch-to-zoom, `+`/`−`/`Cała mapa`, pasek `Idź obok:`, energia tury (`3⚡`), Grzybki-Wiadomości i wielokrotne wejścia do lokacji.
- **Pajęczyna pająka Gitgita (`SpiderWebModal.tsx`):** 5 pytań w 3 formatach z 2-wierszowym formularzem pisowni mieszczącym się na 375 px.
- **4 interaktywne mini-gry pól przystankowych (`src/components/minigames/`):** *Łowienie Rybek* (`RiverFishingGame.tsx`), *Nocna Latarka* (`OwlFlashlightGame.tsx`), *Leśny Koszyk* (`PineBasketGame.tsx`) oraz *Motylkowe Pary* (`MeadowButterfliesGame.tsx`).
- **4 duże mini-gry lokacji kluczowych + finał Zamku (`src/components/minigames/` i `Mission1Stage1.tsx`):**
  - 🚗 *Leśny Rajd* (`Mission1Stage1.tsx`, `CarDriveGame.tsx` — Phaser 4 + Matter.js, chroniony `MiniGameErrorBoundary`),
  - ✈️ *Chmurne Lotnisko 3D* (`FlightCanvas3D.tsx`, `AirportFlightGame.tsx` — Three.js),
  - 🌉 *Most nad Rzeką* (`BridgePhysicsCanvas.tsx`, `BridgeBuilderGame.tsx` — Phaser 4 + Matter.js),
  - ❄️ *Śnieżne Wzgórze* (`SnowballPhysicsCanvas.tsx`, `SnowballBattleGame.tsx` — Phaser 4 + Matter.js),
  - 🏰 *Labirynt Zamku Skarbów* (`CastleMazeGame.tsx`, `CastleMazeCanvas.tsx`, `castleMazeGenerator.ts` — Canvas 2D, 3 Magiczne Bramy, tryb treningowy `🏰 Trening: Labirynt`).
- Tryb treningowy Etapu 2 (`Mission1Stage2Web.tsx` + `Mission1Flow.tsx`).

## 🟡 W trakcie / do weryfikacji
- Test pakietów `PACZKA-Q1`–`PACZKA-Q4` (w tym instalacji PWA i odświeżania Service Workera `PwaUpdateBanner`) na fizycznym telefonie po wdrożeniu na GitHub Pages (`.github/workflows/deploy.yml`).

## 🔴 Braki i znane problemy
- Wszystkie 4 pakiety naprawcze i rozwojowe (`PACZKA-Q1`..`PACZKA-Q4`) z audytu [`AUDYT_JAKOSCI.md`](AUDYT_JAKOSCI.md) zostały wdrożone.

---

## 💡 Pomysły w toku (omówione, niezatwierdzone)
> Gdy pomysł zostanie zatwierdzony → przenieś do `DECYZJE.md` i usuń stąd.

| Pomysł | Krótki opis | Gdzie omawiany | Stan |
| :--- | :--- | :--- | :--- |
| **Multiplayer wielourządzeniowy (Etap 2 / LIVE)** | Gra na 2–4 osobne telefony jednocześnie przez kod pokoju / QR (Supabase Realtime / Firebase lub Colyseus): wspólna mapa LIVE z dymkami rozmów, pomocą z pajęczyny na żywo i przenoszeniem profilu między urządzeniami. | `chaty/2026-12-10_04_koncepcja_planszy.txt` | 💡 pomysł |

---

## 📜 Historia sesji (starsze wpisy)
| Data | Temat | Chat | Efekt |
| :--- | :--- | :--- | :--- |
| 2026-12-14 | Wdrożenie `PACZKA-Q3` (dopieszczanie gier, `useSafeTimeouts`, WebGL cleanup, balans Mostu/Śnieżek/Motylków/Sowy/Labiryntu/Rajdu i Strefa Treningowa) | `chaty/2026-12-14_08_audyt_jakosci_aplikacji.txt` | Wdrożono `P2-04`..`P2-11` (`D-020`): build `0`, `21/21` testów `Vitest`, QA na portach `4175`–`4176` |
| 2026-12-14 | Wdrożenie `PACZKA-Q2` (czystość słownika, zdania, algorytm `60/20/20`, statystyki i testy `Vitest`) | `chaty/2026-12-14_08_audyt_jakosci_aplikacji.txt` | Wdrożono `P1-06`, `P2-01`..`P2-03`, `P3-03` (`D-019`): 174 unikalnych emoji, `prepositions`, 49 słów poz. 3, `firstTryCorrect`, 18 testów `Vitest` + CI; build `0`, przetestowano w przeglądarce |
| 2026-12-14 | Wdrożenie `PACZKA-Q1` (stabilność zapisu, lektor TTS, tryb wyciszony i podpowiedzi bez spoilerów) | `chaty/2026-12-14_08_audyt_jakosci_aplikacji.txt` | Wdrożono `P1-01`..`P1-05`, `P1-07` (`D-018`): `druzyna_slow_settings_v1`, `useVoiceAvailability.ts`, poprawki pisowni w `QuestionSolver`, 2-etapowe podpowiedzi w 4 mini-grach; build `0`, przetestowano w przeglądarce |
| 2026-12-14 | Kompleksowy audyt jakości aplikacji, dydaktyki i wszystkich mini-gier | `chaty/2026-12-14_08_audyt_jakosci_aplikacji.txt` | Utworzono dokument referencyjny [`AUDYT_JAKOSCI.md`](AUDYT_JAKOSCI.md) ze zgłoszeniami `P1-01`..`P1-07`, `P2-01`..`P2-12`, `P3-01`..`P3-04`, kartami gier `G-01`..`G-10` i planem wdrożenia `PACZKA-Q1`..`PACZKA-Q4` |
| 2026-12-13 | Wdrożenie mini-gry *Labirynt Zamku Skarbów*, przycisku szybkiego testu oraz `MiniGameErrorBoundary` dla Rajdu | `chaty/2026-12-13_07_audyt_gier_i_labirynt_zamku.txt` | Commit `83607d5`: zbudowano `castleMazeGenerator.ts`, `CastleMazeCanvas.tsx`, `CastleMazeGame.tsx` (3 Bramy 60/20/20, kompas, mgła, patrole, D-pad), dodano `🏰 Szybki test: Labirynt`, owinięto Rajd w `MiniGameErrorBoundary`; wypchnięto na GitHub Pages |
| 2026-12-13 | Audyt wszystkich lokacji planszy i propozycja Labiryntu w Zamku Skarbów | `chaty/2026-12-13_07_audyt_gier_i_labirynt_zamku.txt` | Zweryfikowano 10 pól planszy (`castle` jako jedyne bez mini-gry), wskazano brak `MiniGameErrorBoundary` przy *Leśnym Rajdzie* i zatwierdzono plan *Labiryntu Zamku Skarbów* (`D-017`) |
| 2026-12-13 | Naprawa błędu znikającego obrazu w *Śnieżnym Wzgórzu* i dodanie `MiniGameErrorBoundary` | `chaty/2026-12-11_06_kolejne_etapy_wdrozenia.txt` | Commit `9cafef7`: zabezpieczono zniszczone etykiety w `SnowballPhysicsCanvas.tsx`, dodano blokady wielokrotnych trafień, kolizje fortów i `MiniGameErrorBoundary.tsx`; wypchnięto na GitHub Pages |
| 2026-12-10 | Uwagi z testów na telefonie i propozycje rozwiązań (UX mapy, przycisk Sprawdź, mini-gry pól, słownik 60/20/20) | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Pobrano `13f9475`, zdiagnozowano usterki na telefonie i zaplanowano Etapy A → B → C |
| 2026-12-10 | Scalenie postaci Laury i ilustrowanej Pajęczyny pająka Gitgita z Paczką 1 (Plansza 2.5D) i wysyłka na GitHub Pages | `chaty/2026-12-10_05_laura_i_pajeczyna_gitgita.txt` | Dodano Laurę (`laura_head.png`, `outfit_laura`), ilustrowaną scenę `gitgit_web_scene.jpg` oraz scalono z Paczką 1 (`13f9475`); zapisano `D-010`, `D-011` |
| 2026-12-10 | Wdrożenie Paczki 1 (Plansza 2.5D „Pop-up”, energia tury, Grzybki-Wiadomości, 5-pytaniowa Pajęczyna) i scalenie z postacią Lili | `chaty/2026-12-10_04_koncepcja_planszy.txt` | Zbudowano `AdventureBoardScreen.tsx`, `boardMap.ts`, `SpiderWebModal.tsx`, `MushroomModal.tsx`, `LocationChallengeModal.tsx`; zapisano `D-008`, `D-009` |
| 2026-12-10 | Postać Lili z pełnym przebieraniem oraz Etap 2 Misji 1: Angielska Pajęczyna | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Wdrożono hybrydową postać Lili (`lili_head.png`), `Mission1Stage2Web.tsx` i `Mission1Flow.tsx`; zapisano `D-005`..`D-007` |
| 2026-12-09 | Przebudowa fizyki jazdy autem, poprawki quizu Etapu 1 i weryfikacja w przeglądarce | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Wdrożono 3-punktowe zawieszenie, wspólny skok, gładki teren z normalnymi, przeszkody fizyczne, metę z okrążeniami i poprawki quizu w `Mission1Stage1.tsx` |
| 2026-12-09 | Potwierdzenie uruchomienia gry i propozycje dalszego rozwoju | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Przejrzano kod Etapu 1, zidentyfikowano 3 usterki i zaproponowano 5 kierunków rozwoju gry |
| 2026-12-08 | Szkielet PWA, kreator awatara i Etap 1 Misji 1 (Phaser + Matter.js) | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | Zainicjalizowano Vite + React + TS + Tailwind + PWA + GitHub Pages (`deploy.yml`), zapis w `localStorage`, kreator awatara, TTS/SFX, bazę *Tiger & Friends* oraz Etap 1 (`Mission1Stage1.tsx`, `CarDriveGame.tsx`) |
| 2026-12-08 | Start projektu i wdrożenie dokumentacji | `chaty/2026-12-08_01_inicjalizacja_dokumentacji.txt` | Utworzono osnowę dokumentacji (`AGENTS.md`, `CEL_PROJEKTU.md`, `main.md`, `POSTEP.md`, `DECYZJE.md`, `SLOWNIK.md`, `chaty/`) |
