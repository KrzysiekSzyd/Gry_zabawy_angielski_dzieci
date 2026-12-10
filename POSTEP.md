# POSTEP.md — Dziennik pracy, stan projektu i pomysły

> **Pierwsza rzecz do przeczytania na początku każdej rozmowy** (zaraz po `CEL_PROJEKTU.md`).
> AI aktualizuje ten plik na koniec każdej sesji. Najnowsze wpisy zawsze na górze.

---

## 📍 Ostatnia sesja
**2026-12-10 — Scalenie postaci Laury i ilustrowanej Pajęczyny pająka Gitgita z Paczką 1 (Plansza 2.5D) i wysyłka na GitHub Pages**
- Wycięto portret głowy i koczka **Laury** na przezroczystym tle (`public/avatars/laura_head.png`), dodano strój startowy `outfit_laura` **„Sweterek ze Słońcem”** (bez balonika, włączone do PWA w `vite.config.ts`) oraz wdrożono pełne przebieranie Laury (stroje, czapki, okulary/gogle, szalik, zwierzaki) i 3-opcjowy wybór stylu w `AvatarView.tsx` i `AvatarCreatorModal.tsx`.
- Dodano automatyczny profil startowy **Laury** obok **Lili** przy pierwszym starcie, jednorazową migrację dla istniejących zapisów w `src/utils/storage.ts` (zachowując sesję planszy `druzyna_slow_board_v1`) oraz portret Laury (z czapką) za kierownicą auta w `src/components/CarDriveGame.tsx`.
- Przygotowano ilustrowaną scenę **Pajęczyny pająka Gitgita** (`public/images/gitgit_web_scene.jpg`) z wyczyszczonym środkiem sieci i osadzono ją zarówno w `Mission1Stage2Web.tsx` (szybki test), jak i w `SpiderWebModal.tsx` (zasadzka na planszy 2.5D z 3 formatami pytań, 5 nićmi na promieniach sieci, podpisem `🕷️ Pająk Gitgit` oraz zejściem uratowanej postaci pod pustą sieć).
- Scalono z `origin/main` (`8d4b364`, Paczka 1: Plansza 2.5D „Pop-up”, energia tury, Grzybki-Wiadomości), zaktualizowano `DECYZJE.md` (`D-010`, `D-011`), `SLOWNIK.md`, `main.md` oraz `chaty/2026-12-10_05_laura_i_pajeczyna_gitgita.txt`, zweryfikowano `npm run build` oraz testy w przeglądarce i wypchnięto na `origin/main` pod deploy GitHub Pages.

## ➡️ Następne kroki (w kolejności)
1. ⚪ Zaimplementować **Paczkę 2**: mini-grę **Lot Samolotem** (perspektywa zza ogona, wymijanie przeszkód + bramki ze słówkami) podpiętą do lokacji *Chmurne Lotnisko*.
2. ⚪ Zaimplementować **Paczkę 3**: fizyczne mini-gry **Most nad Rzeką**, **Bitwę na Śnieżki** oraz finałowy **Zamek Skarbów**.
3. 🟡 Przetestować pełną grę z **Laurą**, planszą 2.5D i **Pajęczyną pająka Gitgita** na telefonie i komputerze pod adresem GitHub Pages (oraz lektor TTS na iOS/Androidzie).

---

## ❓ Pytania otwarte (czekają na decyzję użytkownika)
| ID | Pytanie | Skąd | Blokuje? |
| :--- | :--- | :--- | :--- |
| *(brak)* | | | |

---

## ✅ Działa poprawnie
- Kompilacja TypeScript + Vite + PWA (`npm run build` kończy się kodem 0 i generuje `dist/sw.js`, `dist/avatars/lili_head.png`, `dist/avatars/laura_head.png`, `dist/images/gitgit_web_scene.jpg`).
- Profile startowe **Lili** i **Laury**, jednorazowa migracja w `storage.ts`, hybrydowy kreator/edytor 3 stylów z pełnym przebieraniem (`Sweterek Lili`, `Sweterek ze Słońcem`, stroje, czapki, okulary, zwierzaki) i zapis profili w `localStorage` (`AvatarView.tsx`, `AvatarCreatorModal.tsx`, `ProfileSelectScreen.tsx`).
- Quiz części auta (bez zdradzania odpowiedzi głosem, z wygaszaniem błędnych opcji), quiz paliwowy oraz jazda autem w Phaser 4 + Matter.js (`Mission1Stage1.tsx`, `CarDriveGame.tsx`) z 3-punktowym zawieszeniem, skokami, rampami i portretem Lili lub Laury w kabinie.
- Duża plansza 2.5D „Pop-up”, energia tury (`3⚡`), Grzybki-Wiadomości, 5-pytaniowa **Pajęczyna pająka Gitgita** (`SpiderWebModal.tsx` z ilustracją `gitgit_web_scene.jpg` i 3 formatami pytań) oraz przekazywanie tury (`AdventureBoardScreen.tsx`, `MushroomModal.tsx`).
- Szybki test Etapu 2: **Pajęczyna pająka Gitgita** (`Mission1Stage2Web.tsx` + `Mission1Flow.tsx`) w trybie 1–4 graczy.

## 🟡 W trakcie / do weryfikacji
- Pełny test z fizycznego telefonu (iOS/Android) przez GitHub Pages (`.github/workflows/deploy.yml`) po wdrożeniu połączonej wersji z Laurą, Pajęczyną pająka Gitgita i Planszą 2.5D.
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
| 2026-12-10 | Wdrożenie Paczki 1 (Plansza 2.5D „Pop-up”, energia tury, Grzybki-Wiadomości, 5-pytaniowa Pajęczyna) i scalenie z postacią Lili | `chaty/2026-12-10_04_koncepcja_planszy.txt` | Zbudowano `AdventureBoardScreen.tsx`, `boardMap.ts`, `SpiderWebModal.tsx`, `MushroomModal.tsx`, `LocationChallengeModal.tsx`; zapisano `D-008`, `D-009` |
| 2026-12-10 | Postać Lili z pełnym przebieraniem oraz Etap 2 Misji 1: Angielska Pajęczyna | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Wdrożono hybrydową postać Lili (`lili_head.png`), `Mission1Stage2Web.tsx` i `Mission1Flow.tsx`; zapisano `D-005`..`D-007` |
| 2026-12-09 | Przebudowa fizyki jazdy autem, poprawki quizu Etapu 1 i weryfikacja w przeglądarce | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Wdrożono 3-punktowe zawieszenie, wspólny skok, gładki teren z normalnymi, przeszkody fizyczne, metę z okrążeniami i poprawki quizu w `Mission1Stage1.tsx` |
| 2026-12-09 | Potwierdzenie uruchomienia gry i propozycje dalszego rozwoju | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Przejrzano kod Etapu 1, zidentyfikowano 3 usterki i zaproponowano 5 kierunków rozwoju gry |
| 2026-12-08 | Szkielet PWA, kreator awatara i Etap 1 Misji 1 (Phaser + Matter.js) | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | Zainicjalizowano Vite + React + TS + Tailwind + PWA + GitHub Pages (`deploy.yml`), zapis w `localStorage`, kreator awatara, TTS/SFX, bazę *Tiger & Friends* oraz Etap 1 (`Mission1Stage1.tsx`, `CarDriveGame.tsx`) |
| 2026-12-08 | Start projektu i wdrożenie dokumentacji | `chaty/2026-12-08_01_inicjalizacja_dokumentacji.txt` | Utworzono osnowę dokumentacji (`AGENTS.md`, `CEL_PROJEKTU.md`, `main.md`, `POSTEP.md`, `DECYZJE.md`, `SLOWNIK.md`, `chaty/`) |
