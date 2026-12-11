# POSTEP.md — Dziennik pracy, stan projektu i pomysły

> **Pierwsza rzecz do przeczytania na początku każdej rozmowy** (zaraz po `CEL_PROJEKTU.md`).
> AI aktualizuje ten plik na koniec każdej sesji. Najnowsze wpisy zawsze na górze.

---

## 📍 Ostatnia sesja
**2026-12-11 — Realizacja, weryfikacja i wysyłka Etapów A, B i C na GitHub Pages**
- **Etap A (UX na telefonie):** rozbito formularz wpisywania w `QuestionSolver` (`SpiderWebModal.tsx`) na 2 wiersze z pełnoszerokościowym przyciskiem `Sprawdź odpowiedź` (widocznym w 100% na 375 px) oraz przebudowano przesuwanie i skalowanie planszy 2.5D (`AdventureBoardScreen.tsx`: `touch-none`, odroczony `setPointerCapture`, bezpośrednia aktualizacja `requestAnimationFrame` + `will-change: transform` + bezwładność, pinch-to-zoom, `+`/`−`/`Cała mapa`, auto-skala `0.62`, pasek sąsiednich pól `Idź obok:`).
- **Etap B (Słowniczek per gracz i algorytm 60/20/20):** dodano `WordMasteryStat` (`src/types/game.ts`, `src/utils/storage.ts`, `src/utils/wordMastery.ts`), wyższą wagę błędów pisowni (`spellingMistakes`), losowanie ~60% dobrze znanych / ~20% słabszych / ~20% nowych lub słabszych we wszystkich generatorach pytań i mini-gier, rozbudowano bazę *Tiger & Friends* 1–3 do **132 słówek + 7 części auta (139 łącznie)** i **32 zdań** (`src/data/vocabulary.ts`), a także dodano modal `WordDictionaryModal.tsx` dostępny z kart profili i z planszy.
- **Etap C (4 mini-gry pól przystankowych):** utworzono `RiverFishingGame.tsx` (*Brzeg Rzeki* — „Łowienie Rybek”), `OwlFlashlightGame.tsx` (*Polana Sowy* — „Nocna Latarka”), `PineBasketGame.tsx` (*Sosnowy Zakręt* — „Leśny Koszyk”), `MeadowButterfliesGame.tsx` (*Słoneczna Łąka* — „Motylkowe Pary”) oraz podpięto je w `AdventureBoardScreen.tsx` i `boardMap.ts`.
- **Weryfikacja i publikacja:** zweryfikowano `npm run build` (kod 0) oraz pełne testy desktop + mobile 375×812 z 0 błędów konsoli (w tym po poprawce `onUpdateProfileRef` w `PineBasketGame.tsx`), a następnie zacommitowano całość i wypchnięto na `origin/main` (GitHub Pages).

## ➡️ Następne kroki (w kolejności)
1. 🟡 Test z fizycznego telefonu (iOS/Android) pod adresem GitHub Pages po odświeżeniu PWA.
2. ⚪ **Paczka 2 — Chmurne Lotnisko:** fizyczna mini-gra lotu samolotem z perspektywy zza ogona (omijanie chmur/przeszkód i przelot przez bramki ze słówkami) zamiast obecnego quizu `LocationChallengeModal.tsx`.
3. ⚪ **Paczka 3 — Most nad Rzeką i Śnieżne Wzgórze:** fizyczne budowanie mostu (Matter.js) oraz bitwa na śnieżki.

---

## ❓ Pytania otwarte (czekają na decyzję użytkownika)
| ID | Pytanie | Skąd | Blokuje? |
| :--- | :--- | :--- | :--- |
| — | Brak otwartych pytań projektowych (czeka tylko potwierdzenie wysłania na GitHub Pages) | — | Nie |

---

## ✅ Działa poprawnie
- Kompilacja TypeScript + Vite + PWA (`npm run build` kończy się kodem 0 i generuje `dist/sw.js`, `dist/avatars/lili_head.png`, `dist/avatars/laura_head.png`, `dist/images/gitgit_web_scene.jpg`).
- Profile startowe **Lili** i **Laury**, jednorazowa migracja w `storage.ts` (w tym migracja `reviewWords` → `wordStats`), hybrydowy kreator/edytor 3 stylów z pełnym przebieraniem i zapis w `localStorage`.
- **Indywidualny Słowniczek (`WordDictionaryModal.tsx`) i silnik 60/20/20 (`wordMastery.ts`):** baza 139 słówek i 32 zdań *Tiger & Friends* 1–3, śledzenie błędów ogólnych oraz pisowni per gracz i adaptacyjny dobór pytań we wszystkich trybach (zweryfikowane w `localStorage` i na UI).
- **Plansza 2.5D „Pop-up” na telefon i komputer (`AdventureBoardScreen.tsx`):** płynne przesuwanie `touch-none` + `rAF` + bezwładność, pinch-to-zoom, `+`/`−`/`Cała mapa`, auto-skala mobilna, pasek szybkiego wyboru sąsiednich pól (`Idź obok:`), energia tury (`3⚡`), Grzybki-Wiadomości i wielokrotne wejścia do lokacji.
- **Pajęczyna pająka Gitgita (`SpiderWebModal.tsx`):** 5 pytań w 3 formatach z 2-wierszowym formularzem pisowni mieszczącym przycisk `Sprawdź odpowiedź` na ekranie 375 px (zmierzone `right: 317 <= 375`).
- **4 interaktywne mini-gry pól przystankowych (`src/components/minigames/`):** *Łowienie Rybek* (`RiverFishingGame.tsx`), *Nocna Latarka* (`OwlFlashlightGame.tsx`), *Leśny Koszyk* (`PineBasketGame.tsx`) oraz *Motylkowe Pary* (`MeadowButterfliesGame.tsx`) — każda przetestowana od startu do ekranu zwycięstwa z `0` błędów JS.
- Quiz części auta, quiz paliwowy oraz jazda autem w Phaser 4 + Matter.js (`Mission1Stage1.tsx`, `CarDriveGame.tsx`) z 3-punktowym zawieszeniem, skokami, rampami i portretem Lili/Laury w kabinie.
- Szybki test Etapu 2: **Pajęczyna pająka Gitgita** (`Mission1Stage2Web.tsx` + `Mission1Flow.tsx`) w trybie 1–4 graczy.

## 🟡 W trakcie / do weryfikacji
- Test z fizycznego telefonu (iOS/Android) przez GitHub Pages (`.github/workflows/deploy.yml`) po zatwierdzeniu wypchnięcia obecnych zmian.
- Wyzwania lokacji kluczowych czekających na fizyczne mini-gry z Paczek 2–3 (*Lotnisko*, *Most*, *Śnieżki*) oraz finał *Zamku Skarbów* (`LocationChallengeModal.tsx`).

## 🔴 Braki i znane problemy
- Brak krytycznych usterek w bieżącej wersji (wszystkie zgłoszone problemy z telefonu oraz brakujące mini-gry na polach przystankowych zostały rozwiązane i zweryfikowane). Lokacje *Chmurne Lotnisko*, *Most nad Rzeką* i *Śnieżne Wzgórze* nadal używają tymczasowo `LocationChallengeModal.tsx` do czasu realizacji Paczek 2–3.

---

## 💡 Pomysły w toku (omówione, niezatwierdzone)
> Gdy pomysł zostanie zatwierdzony → przenieś do `DECYZJE.md` i usuń stąd.

| Pomysł | Krótki opis | Gdzie omawiany | Stan |
| :--- | :--- | :--- | :--- |
| **Multiplayer wielourządzeniowy (Etap 2 / LIVE)** | Gra na 2–4 osobne telefony jednocześnie przez kod pokoju / QR (Supabase Realtime / Firebase lub Colyseus): wspólna mapa LIVE z dymkami rozmów, pomocą z pajęczyny na żywo i przenoszeniem profilu między urządzeniami. | `chaty/2026-12-10_04_koncepcja_planszy.txt` | 💡 pomysł |
| **Kolejne mini-gry (Etap 2–4 + Samolot)** | Budowanie mostu nad rzeką w Matter.js, bitwa na śnieżki (trajektoria + wiatr) oraz latanie samolotem z perspektywy zza ogona (omijanie przeszkód + bramki ze słówkami). | `chaty/2026-12-10_04_koncepcja_planszy.txt` | 💡 pomysł |

---

## 📜 Historia sesji (starsze wpisy)
| Data | Temat | Chat | Efekt |
| :--- | :--- | :--- | :--- |
| 2026-12-10 | Uwagi z testów na telefonie i propozycje rozwiązań (UX mapy, przycisk Sprawdź, mini-gry pól, słownik 60/20/20) | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Pobrano `13f9475`, zdiagnozowano usterki na telefonie i zaplanowano Etapy A → B → C |
| 2026-12-10 | Scalenie postaci Laury i ilustrowanej Pajęczyny pająka Gitgita z Paczką 1 (Plansza 2.5D) i wysyłka na GitHub Pages | `chaty/2026-12-10_05_laura_i_pajeczyna_gitgita.txt` | Dodano Laurę (`laura_head.png`, `outfit_laura`), ilustrowaną scenę `gitgit_web_scene.jpg` oraz scalono z Paczką 1 (`13f9475`); zapisano `D-010`, `D-011` |
| 2026-12-10 | Wdrożenie Paczki 1 (Plansza 2.5D „Pop-up”, energia tury, Grzybki-Wiadomości, 5-pytaniowa Pajęczyna) i scalenie z postacią Lili | `chaty/2026-12-10_04_koncepcja_planszy.txt` | Zbudowano `AdventureBoardScreen.tsx`, `boardMap.ts`, `SpiderWebModal.tsx`, `MushroomModal.tsx`, `LocationChallengeModal.tsx`; zapisano `D-008`, `D-009` |
| 2026-12-10 | Postać Lili z pełnym przebieraniem oraz Etap 2 Misji 1: Angielska Pajęczyna | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Wdrożono hybrydową postać Lili (`lili_head.png`), `Mission1Stage2Web.tsx` i `Mission1Flow.tsx`; zapisano `D-005`..`D-007` |
| 2026-12-09 | Przebudowa fizyki jazdy autem, poprawki quizu Etapu 1 i weryfikacja w przeglądarce | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Wdrożono 3-punktowe zawieszenie, wspólny skok, gładki teren z normalnymi, przeszkody fizyczne, metę z okrążeniami i poprawki quizu w `Mission1Stage1.tsx` |
| 2026-12-09 | Potwierdzenie uruchomienia gry i propozycje dalszego rozwoju | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Przejrzano kod Etapu 1, zidentyfikowano 3 usterki i zaproponowano 5 kierunków rozwoju gry |
| 2026-12-08 | Szkielet PWA, kreator awatara i Etap 1 Misji 1 (Phaser + Matter.js) | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | Zainicjalizowano Vite + React + TS + Tailwind + PWA + GitHub Pages (`deploy.yml`), zapis w `localStorage`, kreator awatara, TTS/SFX, bazę *Tiger & Friends* oraz Etap 1 (`Mission1Stage1.tsx`, `CarDriveGame.tsx`) |
| 2026-12-08 | Start projektu i wdrożenie dokumentacji | `chaty/2026-12-08_01_inicjalizacja_dokumentacji.txt` | Utworzono osnowę dokumentacji (`AGENTS.md`, `CEL_PROJEKTU.md`, `main.md`, `POSTEP.md`, `DECYZJE.md`, `SLOWNIK.md`, `chaty/`) |
