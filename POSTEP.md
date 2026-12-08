# POSTEP.md — Dziennik pracy, stan projektu i pomysły

> **Pierwsza rzecz do przeczytania na początku każdej rozmowy** (zaraz po `CEL_PROJEKTU.md`).
> AI aktualizuje ten plik na koniec każdej sesji. Najnowsze wpisy zawsze na górze.

---

## 📍 Ostatnia sesja
**2026-12-08 — Zatwierdzenie koncepcji gry i wyboru technologii**
- Zatwierdzono główną koncepcję gry (`D-002`), stos technologiczny PWA + React + TypeScript + Tailwind + Phaser/Matter.js + GitHub Pages (`D-003`) oraz model zapisu postaci (`D-004`).
- Wypełniono `CEL_PROJEKTU.md`, zaktualizowano `DECYZJE.md` oraz architekturę w `main.md`.
- Zarchiwizowano rozmowę w `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt`.

## ➡️ Następne kroki (w kolejności)
1. ⚪ Zbudować szkielet aplikacji (Vite + React + TS + Tailwind + PWA + Phaser) i podstawową nawigację (wybór/tworzenie profilu awatara → wybór misji).
2. ⚪ Wdrożyć Etap 1 pierwszej misji (5 pytań opisowych o części auta → wybór auta → pytania o paliwo → 2–3 min jazdy w Phaser/Matter.js) wraz z bazą słówek (*Tiger & Friends*) i lektorem.
3. ⚪ Skonfigurować automatyczny deploy na GitHub Pages (GitHub Actions).

---

## ❓ Pytania otwarte (czekają na decyzję użytkownika)
| ID | Pytanie | Skąd | Blokuje? |
| :--- | :--- | :--- | :--- |
| *(brak)* | | | |

---

## ✅ Działa poprawnie
*(brak)*

## 🟡 W trakcie / do weryfikacji
*(brak)*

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
