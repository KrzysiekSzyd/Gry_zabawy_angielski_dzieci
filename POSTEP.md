# POSTEP.md — Dziennik pracy, stan projektu i pomysły

> **Pierwsza rzecz do przeczytania na początku każdej rozmowy** (zaraz po `CEL_PROJEKTU.md`).
> AI aktualizuje ten plik na koniec każdej sesji. Najnowsze wpisy zawsze na górze.

---

## 📍 Ostatnia sesja
**2026-12-10 — Postać Laura oraz ilustrowana Pajęczyna pająka Gitgita (wysłane na GitHub Pages)**
- Wycięto portret głowy i koczka **Laury** na przezroczystym tle (`public/avatars/laura_head.png`), dodano strój startowy `outfit_laura` **„Sweterek ze Słońcem”** (bez balonika, włączone do PWA w `vite.config.ts`) oraz wdrożono pełne przebieranie Laury (stroje, czapki, okulary/gogle, szalik, zwierzaki) i 3-opcjowy wybór stylu w `AvatarView.tsx` i `AvatarCreatorModal.tsx`.
- Dodano automatyczny profil startowy **Laury** obok **Lili** przy pierwszym starcie i jednorazową migrację dla istniejących zapisów w `src/utils/storage.ts`, a także portret Laury (z czapką) za kierownicą auta w `src/components/CarDriveGame.tsx`.
- Przygotowano ilustrowaną scenę **Pajęczyny pająka Gitgita** (`public/images/gitgit_web_scene.jpg`) z czysto usuniętym stworkiem ze środka sieci i przebudowano `src/components/Mission1Stage2Web.tsx` (układ 2-kolumnowy na desktopie, 5 interaktywnych nici dopasowanych do promieni pajęczyny, podpis `🕷️ Pająk Gitgit`, neutralne płciowo komunikaty oraz zejście uwolnionej postaci pod pustą sieć).
- Zweryfikowano lokalnie `npm run build` (kod 0), logikę migracji `storage.ts` w Node oraz testy w przeglądarce (0 błędów JS i sieciowych): profil startowy Lili i Laury, edytor Laury z okularami i czapką, pełny ratunek na Pajęczynie Gitgita oraz jazdę autem przez Laurę.
- Zacommitowano i wypchnięto wszystkie zmiany (Laura, Pajęczyna pająka Gitgita, decyzje `D-008`–`D-009` i dokumentacja) na `origin/main` pod automatyczny deploy na GitHub Pages.

## ➡️ Następne kroki (w kolejności)
1. 🟡 Przetestować wdrożoną wersję na GitHub Pages (szczególnie Laurę, Pajęczynę pająka Gitgita i jazdę autem na telefonie i komputerze).
2. ⚪ Rozbudowa bazy słówek *Tiger & Friends* 1–3 + panel „Słowniczek / Powtórki” oraz Sklepik za gwiazdki.
3. ⚪ Mapa Misji oraz Etap 3 (budowanie mostu nad rzeką) i Etap 4 (bitwa na śnieżki z trajektorią i wiatrem).

---

## ❓ Pytania otwarte (czekają na decyzję użytkownika)
| ID | Pytanie | Skąd | Blokuje? |
| :--- | :--- | :--- | :--- |
| *(brak)* | | | |

---

## ✅ Działa poprawnie
- Kompilacja TypeScript + Vite + PWA (`npm run build` kończy się kodem 0 i generuje `dist/sw.js`, `dist/avatars/lili_head.png`, `dist/avatars/laura_head.png`, `dist/images/gitgit_web_scene.jpg`).
- Aplikacja uruchamia się poprawnie (potwierdzone przez użytkownika i zweryfikowane w przeglądarce).
- Profile startowe **Lili** i **Laury**, jednorazowa migracja w `storage.ts`, hybrydowy kreator/edytor 3 stylów z pełnym przebieraniem (`Sweterek Lili`, `Sweterek ze Słońcem`, stroje, czapki, okulary, zwierzaki) i zapis profili w `localStorage` (`AvatarView.tsx`, `AvatarCreatorModal.tsx`, `ProfileSelectScreen.tsx`) — przetestowane lokalnie.
- Quiz części auta (bez zdradzania odpowiedzi głosem, z wygaszaniem błędnych opcji) oraz quiz paliwowy (`Mission1Stage1.tsx`) — przetestowane w przeglądarce.
- Jazda autem w Phaser 4 + Matter.js (`CarDriveGame.tsx`) z 3-punktowym zawieszeniem, skokami, rampami, skrzyniami, przeszkodami, paskiem postępu i portretem Lili lub Laury w kabinie — przetestowana w przeglądarce bez błędów JS.
- Etap 2 Misji 1: **Pajęczyna pająka Gitgita** (`Mission1Stage2Web.tsx`) z ilustracją `gitgit_web_scene.jpg` (pusta sieć po ratunku), 5 nićmi na promieniach sieci, trybem 1 i 2–4 graczy, spięciem `Etap 1 → Etap 2 → wspólna Skrzynia Skarbów` (`Mission1Flow.tsx`) oraz `🕸️ Szybki test: Pajęczyna` — przetestowane w przeglądarce bez błędów JS.

## 🟡 W trakcie / do weryfikacji
- Weryfikacja działania nowej wersji (Laura + Pajęczyna pająka Gitgita) na opublikowanej stronie GitHub Pages po zakończeniu workflow deploy.
- Odczucie z jazdy autem na fizycznym telefonie (przyciski dotykowe multi-touch) oraz działanie lektora TTS/SFX na telefonie użytkownika.

## 🔴 Braki i znane problemy
*(brak)*

---

## 💡 Pomysły w toku (omówione, niezatwierdzone)
> Gdy pomysł zostanie zatwierdzony → przenieś do `DECYZJE.md` i usuń stąd.

| Pomysł | Krótki opis | Gdzie omawiany | Stan |
| :--- | :--- | :--- | :--- |
| **Multiplayer wielourządzeniowy (Etap 2)** | Gra na 2–4 osobne telefony jednocześnie przez kod pokoju / QR z użyciem **Colyseus** + przenoszenie profilu między urządzeniami. | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | 💡 pomysł |
| **Kolejne mini-gry (Etap 3–4)** | Budowanie mostu nad rzeką w Matter.js oraz finałowa bitwa na śnieżki (trajektoria + wiatr). | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | 💡 pomysł |

---

## 📜 Historia sesji (starsze wpisy)
| Data | Temat | Chat | Efekt |
| :--- | :--- | :--- | :--- |
| 2026-12-10 | Postać Lili z pełnym przebieraniem oraz Etap 2 Misji 1: Angielska Pajęczyna | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Wdrożono hybrydową postać Lili (`lili_head.png`, `outfit_lili`), Etap 2 (`Mission1Stage2Web.tsx`), `Mission1Flow.tsx`, wypchnięto na `origin/main` (`D-006`, `D-007`) |
| 2026-12-09 | Przebudowa fizyki jazdy autem, poprawki quizu Etapu 1 i weryfikacja w przeglądarce | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Wdrożono 3-punktowe zawieszenie, wspólny skok, gładki teren z normalnymi, przeszkody fizyczne, metę z okrążeniami i poprawki quizu w `Mission1Stage1.tsx`; zapisano `D-005` |
| 2026-12-09 | Potwierdzenie uruchomienia gry i propozycje dalszego rozwoju | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Przejrzano kod Etapu 1, zidentyfikowano 3 usterki i zaproponowano 5 kierunków rozwoju gry |
| 2026-12-08 | Szkielet PWA, kreator awatara i Etap 1 Misji 1 (Phaser + Matter.js) | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | Zainicjalizowano Vite + React + TS + Tailwind + PWA + GitHub Pages (`deploy.yml`), zapis w `localStorage`, kreator awatara, TTS/SFX, bazę *Tiger & Friends* oraz Etap 1 (`Mission1Stage1.tsx`, `CarDriveGame.tsx`) |
| 2026-12-08 | Start projektu i wdrożenie dokumentacji | `chaty/2026-12-08_01_inicjalizacja_dokumentacji.txt` | Utworzono osnowę dokumentacji (`AGENTS.md`, `CEL_PROJEKTU.md`, `main.md`, `POSTEP.md`, `DECYZJE.md`, `SLOWNIK.md`, `chaty/`) |
