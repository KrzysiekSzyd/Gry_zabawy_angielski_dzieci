# POSTEP.md — Dziennik pracy, stan projektu i pomysły

> **Pierwsza rzecz do przeczytania na początku każdej rozmowy** (zaraz po `CEL_PROJEKTU.md`).
> AI aktualizuje ten plik na koniec każdej sesji. Najnowsze wpisy zawsze na górze.

---

## 📍 Ostatnia sesja
**2026-12-10 — Wdrożenie Paczki 1 (Plansza 2.5D „Pop-up”, energia tury, Grzybki-Wiadomości, 5-pytaniowa Pajęczyna) i scalenie z postacią Lili**
- Zbudowano dużą, przewijaną planszę 2.5D „Pop-up” (`AdventureBoardScreen.tsx`, `boardMap.ts`) z 10 lokacjami, przełączaniem widoku (`3D Pop-up` / `Z góry`), energią tury (`3⚡`), wielokrotnym wchodzeniem do zadań, licznikiem wizyt/gwiazdek (`0–3`) i kluczy (`🔑 0/3`).
- Zaimplementowano **Angielską Pajęczynę** (`SpiderWebModal.tsx`) z 5 pytaniami w 3 formatach (`choice`, `sentence`, `spelling`), pomocą kolegi i zapisem powtórek `reviewWords`, **Grzybki-Wiadomości** (`MushroomModal.tsx`) znikające po przeczytaniu oraz wyzwania lokacji i Zamku (`LocationChallengeModal.tsx`), a także podpięto **Leśny Rajd** (`Mission1Stage1.tsx`).
- Bezstratnie scalono z `origin/main` (`7d38e2b`): zachowano hybrydową postać **Lili** (`public/avatars/lili_head.png`, `AvatarView.tsx`, `AvatarCreatorModal.tsx`), przebudowaną fizykę jazdy autem (`CarDriveGame.tsx` w Phaser 4 + Matter.js), nowe efekty dźwiękowe (`snap`/`rescue`), słówka `nature`/`actions` oraz przycisk szybkiego testu Pajęczyny (`Mission1Flow.tsx` / `Mission1Stage2Web.tsx`). Zaktualizowano `DECYZJE.md` (`D-008`, `D-009`), `SLOWNIK.md`, `main.md` oraz `chaty/2026-12-10_04_koncepcja_planszy.txt`.

## ➡️ Następne kroki (w kolejności)
1. ⚪ Zaimplementować **Paczkę 2**: mini-grę **Lot Samolotem** (perspektywa zza ogona, wymijanie przeszkód + bramki ze słówkami) podpiętą do lokacji *Chmurne Lotnisko*.
2. ⚪ Zaimplementować **Paczkę 3**: fizyczne mini-gry **Most nad Rzeką**, **Bitwę na Śnieżki** oraz finałowy **Zamek Skarbów**.
3. 🟡 Przetestować pełną grę na telefonie i komputerze pod adresem GitHub Pages (jazda autem z Lili, dotyk na mapie 2.5D oraz lektor TTS na iOS/Androidzie).

---

## ❓ Pytania otwarte (czekają na decyzję użytkownika)
| ID | Pytanie | Skąd | Blokuje? |
| :--- | :--- | :--- | :--- |
| *(brak)* | | | |

---

## ✅ Działa poprawnie
- Kompilacja TypeScript + Vite + PWA (`npm run build` kończy się kodem 0 i generuje `dist/sw.js` oraz `dist/avatars/lili_head.png`).
- Profil startowy **Lili**, hybrydowy kreator/edytor z pełnym przebieraniem (`Sweterek Lili`, stroje, czapki, okulary, zwierzaki) i zapis profili w `localStorage` (`AvatarView.tsx`, `AvatarCreatorModal.tsx`, `ProfileSelectScreen.tsx`).
- Quiz części auta (bez zdradzania odpowiedzi głosem, z wygaszaniem błędnych opcji), quiz paliwowy oraz jazda autem w Phaser 4 + Matter.js (`Mission1Stage1.tsx`, `CarDriveGame.tsx`) z 3-punktowym zawieszeniem, skokami, rampami i portretem Lili w kabinie.
- Duża plansza 2.5D „Pop-up”, energia tury (`3⚡`), Grzybki-Wiadomości, 5-pytaniowa Angielska Pajęczyna (3 formaty) oraz przekazywanie tury (`AdventureBoardScreen.tsx`, `MushroomModal.tsx`, `SpiderWebModal.tsx`).
- Szybki test Etapu 2: **Angielska Pajęczyna** (`Mission1Stage2Web.tsx` + `Mission1Flow.tsx`).

## 🟡 W trakcie / do weryfikacji
- Pełny test z fizycznego telefonu (iOS/Android) przez GitHub Pages (`.github/workflows/deploy.yml`).
- Wyzwania pozostałych lokacji tymczasowych i Zamku (`LocationChallengeModal.tsx`).

## 🔴 Braki i znane problemy
*(brak)*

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
| 2026-12-10 | Postać Lili z pełnym przebieraniem oraz Etap 2 Misji 1: Angielska Pajęczyna | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Wdrożono hybrydową postać Lili (`lili_head.png`), `Mission1Stage2Web.tsx` i `Mission1Flow.tsx`; zapisano `D-005`..`D-007` |
| 2026-12-09 | Przebudowa fizyki jazdy autem, poprawki quizu Etapu 1 i weryfikacja w przeglądarce | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Wdrożono 3-punktowe zawieszenie, wspólny skok, gładki teren z normalnymi, przeszkody fizyczne, metę z okrążeniami i poprawki quizu w `Mission1Stage1.tsx` |
| 2026-12-09 | Potwierdzenie uruchomienia gry i propozycje dalszego rozwoju | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Przejrzano kod Etapu 1, zidentyfikowano 3 usterki i zaproponowano 5 kierunków rozwoju gry |
| 2026-12-08 | Szkielet PWA, kreator awatara i Etap 1 Misji 1 (Phaser + Matter.js) | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | Zainicjalizowano Vite + React + TS + Tailwind + PWA + GitHub Pages (`deploy.yml`), zapis w `localStorage`, kreator awatara, TTS/SFX, bazę *Tiger & Friends* oraz Etap 1 (`Mission1Stage1.tsx`, `CarDriveGame.tsx`) |
| 2026-12-08 | Start projektu i wdrożenie dokumentacji | `chaty/2026-12-08_01_inicjalizacja_dokumentacji.txt` | Utworzono osnowę dokumentacji (`AGENTS.md`, `CEL_PROJEKTU.md`, `main.md`, `POSTEP.md`, `DECYZJE.md`, `SLOWNIK.md`, `chaty/`) |
