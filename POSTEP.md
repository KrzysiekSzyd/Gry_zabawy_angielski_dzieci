# POSTEP.md — Dziennik pracy, stan projektu i pomysły

> **Pierwsza rzecz do przeczytania na początku każdej rozmowy** (zaraz po `CEL_PROJEKTU.md`).
> AI aktualizuje ten plik na koniec każdej sesji. Najnowsze wpisy zawsze na górze.

---

## 📍 Ostatnia sesja
**2026-12-10 — Wdrożenie Paczki 1 (Plansza 2.5D „Pop-up”, energia tury, Grzybki-Wiadomości, 5-pytaniowa Angielska Pajęczyna) i publikacja na Pages**
- Zbudowano dużą, przewijaną planszę 2.5D „Pop-up” (`AdventureBoardScreen.tsx`, `boardMap.ts`) z 10 lokacjami, przełączaniem widoku (`3D Pop-up` / `Z góry`), energią tury (`3⚡`), wielokrotnym wchodzeniem do zadań, licznikiem wizyt/gwiazdek (`0–3`) i kluczy (`🔑 0/3`).
- Zaimplementowano **Angielską Pajęczynę** (`SpiderWebModal.tsx`) z 5 pytaniami w 3 formatach (`choice`, `sentence`, `spelling`), pomocą kolegi i zapisem powtórek `reviewWords`, **Grzybki-Wiadomości** (`MushroomModal.tsx`) znikające po przeczytaniu oraz wyzwania lokacji tymczasowych i Zamku (`LocationChallengeModal.tsx`), a także podpięto **Leśny Rajd** (`Mission1Stage1.tsx`).
- Zweryfikowano `npm ci && npm run build` (zero błędów TS/Vite/PWA) oraz przepływ end-to-end w przeglądarce (tworzenie profili, plansza 2.5D, sadzenie i otwieranie Grzybka, Angielska Pajęczyna, przekazanie tury); poprawiono drobiazgi UX wykryte podczas testu (kadrowanie kamery, uniesienie tabliczki nad pionkiem, zawijanie tekstów presetów). Zaktualizowano `main.md` i wypchnięto zmiany na `origin/main`.

## ➡️ Następne kroki (w kolejności)
1. ⚪ Zaimplementować **Paczkę 2**: mini-grę **Lot Samolotem** (perspektywa zza ogona, wymijanie przeszkód + bramki ze słówkami) podpiętą do lokacji *Chmurne Lotnisko*.
2. ⚪ Zaimplementować **Paczkę 3**: fizyczne mini-gry **Most nad Rzeką**, **Bitwę na Śnieżki** oraz finałowy **Zamek Skarbów**.
3. 🟡 Przetestować pełną grę na telefonie i komputerze pod adresem GitHub Pages (szczególnie jazdę autem w Phaser + Matter.js, dotyk na mapie i lektora TTS na iOS/Androidzie).

---

## ❓ Pytania otwarte (czekają na decyzję użytkownika)
| ID | Pytanie | Skąd | Blokuje? |
| :--- | :--- | :--- | :--- |
| *(brak)* | | | |

---

## ✅ Działa poprawnie
- Kompilacja TypeScript + Vite + PWA (`npm run build` kończy się kodem 0 i generuje `dist/sw.js`).
- Ekran wyboru drużyny i kreator awatara (`ProfileSelectScreen.tsx`, `AvatarCreatorModal.tsx`) — zweryfikowane w przeglądarce.
- Duża plansza 2.5D „Pop-up”, energia tury, Grzybki-Wiadomości, 5-pytaniowa Angielska Pajęczyna oraz przekazywanie tury (`AdventureBoardScreen.tsx`, `MushroomModal.tsx`, `SpiderWebModal.tsx`) — zweryfikowane end-to-end w przeglądarce bez błędów konsoli.

## 🟡 W trakcie / do weryfikacji
- Pełny test z fizycznego telefonu (iOS/Android) przez GitHub Pages (`.github/workflows/deploy.yml`).
- Jazda autem w Phaser + Matter.js (`Mission1Stage1.tsx`, `CarDriveGame.tsx`) oraz wyzwania pozostałych lokacji (`LocationChallengeModal.tsx`) — do przetestowania w przeglądarce / na telefonie.

## 🔴 Braki i znane problemy
*(brak)*

---

## 💡 Pomysły w toku (omówione, niezatwierdzone)
> Gdy pomysł zostanie zatwierdzony → przenieś do `DECYZJE.md` i usuń stąd.

| Pomysł | Krótki opis | Gdzie omawiany | Stan |
| :--- | :--- | :--- | :--- |
| **Multiplayer wielourządzeniowy (Etap 2 / LIVE)** | Gra na 2–4 osobne telefony jednocześnie przez kod pokoju / QR (Supabase Realtime / Firebase lub Colyseus): wspólna mapa LIVE z dymkami rozmów, pomocą z pajęczyny na żywo i przenoszeniem profilu między urządzeniami. | `chaty/2026-12-10_03_koncepcja_planszy.txt` | 💡 pomysł |
| **Kolejne mini-gry (Etap 2–4 + Samolot)** | Mechanika Angielskiej Pajęczyny, budowania mostu nad rzeką, finałowej bitwy na śnieżki (trajektoria + wiatr) oraz latania samolotem z perspektywy zza ogona (omijanie przeszkód + bramki ze słówkami). | `chaty/2026-12-10_03_koncepcja_planszy.txt` | 💡 pomysł |

---

## 📜 Historia sesji (starsze wpisy)
| Data | Temat | Chat | Efekt |
| :--- | :--- | :--- | :--- |
| 2026-12-08 | Szkielet PWA, kreator awatara i Etap 1 Misji 1 (Phaser + Matter.js) | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | Zbudowano i wypchnięto szkielet PWA (profile, awatar SVG, TTS/SFX, słówka *Tiger & Friends*, jazda autem w Phaser + Matter.js) |
| 2026-12-08 | Start projektu i wdrożenie dokumentacji | `chaty/2026-12-08_01_inicjalizacja_dokumentacji.txt` | Utworzono osnowę dokumentacji (`AGENTS.md`, `CEL_PROJEKTU.md`, `main.md`, `POSTEP.md`, `DECYZJE.md`, `SLOWNIK.md`, `chaty/`) |
