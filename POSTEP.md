# POSTEP.md — Dziennik pracy, stan projektu i pomysły

> **Pierwsza rzecz do przeczytania na początku każdej rozmowy** (zaraz po `CEL_PROJEKTU.md`).
> AI aktualizuje ten plik na koniec każdej sesji. Najnowsze wpisy zawsze na górze.

---

## 📍 Ostatnia sesja
**2026-12-08 — Szkielet PWA, kreator awatara i Etap 1 Misji 1 (Phaser + Matter.js)**
- Zainicjalizowano projekt Vite + React + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` oraz workflow `.github/workflows/deploy.yml` pod GitHub Pages.
- Zbudowano trwały zapis profili w `localStorage` (`src/utils/storage.ts`), warstwowy kreator awatara (`AvatarView.tsx`, `AvatarCreatorModal.tsx`), audio TTS + SFX (`src/utils/audio.ts`) oraz bazę słówek *Tiger & Friends* z powtórkami (`src/data/vocabulary.ts`).
- Zaimplementowano Etap 1 Misji 1 (`Mission1Stage1.tsx` + `CarDriveGame.tsx` w Phaser 3 + Matter.js) i zweryfikowano kompilację `npm run build` (TypeScript + Vite + PWA).
- Zaktualizowano `main.md` i dopisano sesję do `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt`.

## ➡️ Następne kroki (w kolejności)
1. 🟡 Wypchnąć kod na `origin/main` i włączyć GitHub Pages (Settings → Pages → Source: GitHub Actions), a następnie przetestować grę na telefonie i komputerze.
2. ⚪ Dodać Etap 2 Misji 1: **Angielska Pajęczyna** (ratowanie przyjaciela z sieci).
3. ⚪ Dodać Etap 3 (budowanie mostu) i Etap 4 (rzucanie śnieżkami z trajektorią).

---

## ❓ Pytania otwarte (czekają na decyzję użytkownika)
| ID | Pytanie | Skąd | Blokuje? |
| :--- | :--- | :--- | :--- |
| *(brak)* | | | |

---

## ✅ Działa poprawnie
- Kompilacja TypeScript + Vite + PWA (`npm run build` kończy się kodem 0 i generuje `dist/sw.js`).

## 🟡 W trakcie / do weryfikacji
- Ekran wyboru drużyny i kreator awatara (`ProfileSelectScreen.tsx`, `AvatarCreatorModal.tsx`) — do przetestowania w przeglądarce / na telefonie.
- Etap 1 Misji 1 z jazdą autem w Phaser + Matter.js (`Mission1Stage1.tsx`, `CarDriveGame.tsx`) — do przetestowania w przeglądarce / na telefonie.
- Automatyczny deploy na GitHub Pages (`.github/workflows/deploy.yml`).

## 🔴 Braki i znane problemy
*(brak)*

---

## 💡 Pomysły w toku (omówione, niezatwierdzone)
> Gdy pomysł zostanie zatwierdzony → przenieś do `DECYZJE.md` i usuń stąd.

| Pomysł | Krótki opis | Gdzie omawiany | Stan |
| :--- | :--- | :--- | :--- |
| **Multiplayer wielourządzeniowy (Etap 2)** | Gra na 2–4 osobne telefony jednocześnie przez kod pokoju / QR z użyciem **Colyseus** + przenoszenie profilu między urządzeniami. | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | 💡 pomysł |
| **Kolejne mini-gry (Etap 2–4)** | Szczegółowa mechanika Angielskiej Pajęczyny, budowania mostu nad rzeką oraz finałowej bitwy na śnieżki (trajektoria + wiatr). | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | 💡 pomysł |

---

## 📜 Historia sesji (starsze wpisy)
| Data | Temat | Chat | Efekt |
| :--- | :--- | :--- | :--- |
| 2026-12-08 | Start projektu i wdrożenie dokumentacji | `chaty/2026-12-08_01_inicjalizacja_dokumentacji.txt` | Utworzono osnowę dokumentacji (`AGENTS.md`, `CEL_PROJEKTU.md`, `main.md`, `POSTEP.md`, `DECYZJE.md`, `SLOWNIK.md`, `chaty/`) |
