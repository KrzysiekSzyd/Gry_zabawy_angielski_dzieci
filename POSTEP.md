# POSTEP.md — Dziennik pracy, stan projektu i pomysły

> **Pierwsza rzecz do przeczytania na początku każdej rozmowy** (zaraz po `CEL_PROJEKTU.md`).
> AI aktualizuje ten plik na koniec każdej sesji. Najnowsze wpisy zawsze na górze.

---

## 📍 Ostatnia sesja
**2026-12-13 — Wdrożenie mini-gry *Labirynt Zamku Skarbów*, przycisku szybkiego testu oraz `MiniGameErrorBoundary` dla Rajdu**
- **Nowa mini-gra Zamku Skarbów (`castleMazeGenerator.ts`, `CastleMazeCanvas.tsx`, `CastleMazeGame.tsx`):** losowy labirynt 2D zależny od `physicsLevel` (`7×5`, `9×7`, `11×8`), 3 Magiczne Bramy z zaklęciami po angielsku (pula 60/20/20 + lektor w `QuestionSolver`, przycisk `Cofnij się do korytarza`), ukryte gwiazdki `⭐`, `✨ Podpowiedź drogi` (iskierka-kompas BFS), światło pochodni / mgła wojny na `physicsLevel >= 2`, patrole (`👻`, `🐉`) na `physicsLevel === 3`, duży D-pad pod telefon + sterowanie palcem i klawiaturą oraz finałowe otwarcie Wielkiej Skrzyni z nagrodą awatara.
- **Dodatkowe usprawnienia (`App.tsx`, `ProfileSelectScreen.tsx`, `AdventureBoardScreen.tsx`, `boardMap.ts`, `audio.ts`):** dodano przycisk `🏰 Szybki test: Labirynt` na ekranie startowym, dedykowane etykiety `🚗 Jedź na Leśny Rajd (1⚡)` / `🏰 Wejdź do Labiryntu (1⚡)`, dźwięk `'gate'` oraz owinięto `Mission1Stage1` w `MiniGameErrorBoundary`.
- **Weryfikacja i publikacja:** `npm run build` (kod `0`, osobny chunk `CastleMazeGame` + `dist/sw.js`) oraz testy w przeglądarce (`375×812` i `1280×800`, 0 błędów konsoli / JS) potwierdziły pełny przepływ gry i otwieranie Magicznej Bramy; zapisano `D-017`, zacommitowano i wypchnięto na `origin/main` (GitHub Pages).

## ➡️ Następne kroki (w kolejności)
1. 🟡 Test Paczek 2–3 (*Chmurne Lotnisko 3D*, *Most nad Rzeką*, *Śnieżne Wzgórze*) oraz *Labiryntu Zamku Skarbów* na fizycznym telefonie po odświeżeniu PWA z GitHub Pages.
2. 💡 **Sklepik za gwiazdki (`⭐`) i rozbudowa garderoby:** wydawanie zebranych gwiazdek na nowe ubrania, czapki, dodatki i zwierzaki (z lektorem) w `AvatarCreatorModal.tsx`.
3. 💡 **Multiplayer wielourządzeniowy (Etap 2 / LIVE) + przenoszenie profilu kodem/QR** (wg `D-003`, `D-004`).

---

## ❓ Pytania otwarte (czekają na decyzję użytkownika)
| ID | Pytanie | Skąd | Blokuje? |
| :--- | :--- | :--- | :--- |
| — | Brak otwartych pytań projektowych | — | Nie |

---

## ✅ Działa poprawnie
- Kompilacja TypeScript + Vite + PWA (`npm run build` kończy się kodem 0 i generuje leniwe chunki + `dist/sw.js`).
- **Zweryfikowano na fizycznym telefonie (iOS/Android) przez GitHub Pages:** płynne działanie planszy 2.5D, przycisk `Sprawdź odpowiedź`, słowniczek oraz 4 mini-gry przystankowe z Etapów A–C.
- Profile startowe **Lili** i **Laury**, jednorazowa migracja w `storage.ts`, hybrydowy kreator/edytor 3 stylów z pełnym przebieraniem i zapis w `localStorage`.
- **Indywidualny Słowniczek (`WordDictionaryModal.tsx`) i silnik 60/20/20 (`wordMastery.ts`):** baza 139 słówek i 32 zdań *Tiger & Friends* 1–3, śledzenie błędów ogólnych oraz pisowni per gracz i adaptacyjny dobór pytań we wszystkich trybach.
- **Plansza 2.5D „Pop-up” (`AdventureBoardScreen.tsx`):** płynne przesuwanie `touch-none` + `rAF` + bezwładność, pinch-to-zoom, `+`/`−`/`Cała mapa`, pasek `Idź obok:`, energia tury (`3⚡`), Grzybki-Wiadomości i wielokrotne wejścia do lokacji.
- **Pajęczyna pająka Gitgita (`SpiderWebModal.tsx`):** 5 pytań w 3 formatach z 2-wierszowym formularzem pisowni mieszczącym się na 375 px.
- **4 interaktywne mini-gry pól przystankowych (`src/components/minigames/`):** *Łowienie Rybek* (`RiverFishingGame.tsx`), *Nocna Latarka* (`OwlFlashlightGame.tsx`), *Leśny Koszyk* (`PineBasketGame.tsx`) oraz *Motylkowe Pary* (`MeadowButterfliesGame.tsx`).
- **4 duże mini-gry lokacji kluczowych + finał Zamku (`src/components/minigames/` i `Mission1Stage1.tsx`):**
  - 🚗 *Leśny Rajd* (`Mission1Stage1.tsx`, `CarDriveGame.tsx` — Phaser 4 + Matter.js, chroniony `MiniGameErrorBoundary`),
  - ✈️ *Chmurne Lotnisko 3D* (`FlightCanvas3D.tsx`, `AirportFlightGame.tsx` — Three.js),
  - 🌉 *Most nad Rzeką* (`BridgePhysicsCanvas.tsx`, `BridgeBuilderGame.tsx` — Phaser 4 + Matter.js),
  - ❄️ *Śnieżne Wzgórze* (`SnowballPhysicsCanvas.tsx`, `SnowballBattleGame.tsx` — Phaser 4 + Matter.js),
  - 🏰 *Labirynt Zamku Skarbów* (`CastleMazeGame.tsx`, `CastleMazeCanvas.tsx`, `castleMazeGenerator.ts` — Canvas 2D, 3 Magiczne Bramy, szybki test `🏰 Szybki test: Labirynt`).
- Szybki test Etapu 2 (`Mission1Stage2Web.tsx` + `Mission1Flow.tsx`).

## 🟡 W trakcie / do weryfikacji
- Test Paczek 2–3 (*Chmurne Lotnisko 3D*, *Most nad Rzeką*, *Śnieżne Wzgórze*) oraz *Labiryntu Zamku Skarbów* na fizycznym telefonie po odświeżeniu PWA z GitHub Pages (`.github/workflows/deploy.yml`).

## 🔴 Braki i znane problemy
- Wszystkie 9 grywalnych lokacji na planszy (4 kluczowe z Kluczami, 4 pola przystankowe oraz finałowy *Zamek Skarbów*) mają już własne interaktywne mini-gry (wszystkie chronione przez `MiniGameErrorBoundary`). Pozostałe kierunki rozwoju to opcjonalny Sklepik za `⭐` i Multiplayer LIVE z `💡 Pomysły w toku`.

---

## 💡 Pomysły w toku (omówione, niezatwierdzone)
> Gdy pomysł zostanie zatwierdzony → przenieś do `DECYZJE.md` i usuń stąd.

| Pomysł | Krótki opis | Gdzie omawiany | Stan |
| :--- | :--- | :--- | :--- |
| **Multiplayer wielourządzeniowy (Etap 2 / LIVE)** | Gra na 2–4 osobne telefony jednocześnie przez kod pokoju / QR (Supabase Realtime / Firebase lub Colyseus): wspólna mapa LIVE z dymkami rozmów, pomocą z pajęczyny na żywo i przenoszeniem profilu między urządzeniami. | `chaty/2026-12-10_04_koncepcja_planszy.txt` | 💡 pomysł |
| **Sklepik za gwiazdki i rozbudowa garderoby** | Kupowanie nowych strojów, czapek i zwierzaków za zebrane `⭐` w `AvatarCreatorModal.tsx` + lektor czytający nazwy ubrań po angielsku. | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | 💡 pomysł |

---

## 📜 Historia sesji (starsze wpisy)
| Data | Temat | Chat | Efekt |
| :--- | :--- | :--- | :--- |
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
