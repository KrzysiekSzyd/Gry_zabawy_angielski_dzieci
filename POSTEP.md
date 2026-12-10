# POSTEP.md — Dziennik pracy, stan projektu i pomysły

> **Pierwsza rzecz do przeczytania na początku każdej rozmowy** (zaraz po `CEL_PROJEKTU.md`).
> AI aktualizuje ten plik na koniec każdej sesji. Najnowsze wpisy zawsze na górze.

---

## 📍 Ostatnia sesja
**2026-12-10 — Postać Lili z pełnym przebieraniem oraz Etap 2 Misji 1: Angielska Pajęczyna**
- Wycięto portret głowy i ciemnych włosów Lili na przezroczystym tle (`public/avatars/lili_head.png`, włączone do PWA w `vite.config.ts`) i wdrożono hybrydowy model postaci w `AvatarView.tsx` oraz `AvatarCreatorModal.tsx` (przełącznik „Lili (Ilustracja)” vs „Własny Awatar”, pełne przebieranie strojów, czapek, okularów/szalika i zwierzaków, nowy strój startowy `outfit_lili` „Sweterek Lili”).
- Dodano automatyczny profil startowy Lili przy pierwszym uruchomieniu (`src/utils/storage.ts`) oraz portret Lili z czapką w kabinie samochodu (`src/components/CarDriveGame.tsx`).
- Rozbudowano `src/data/vocabulary.ts` o 14 słówek leśnych/czynności (`nature`, `actions`) i generator `generateWebRescueQuestions`, dodano SFX `snap` i `rescue` w `src/utils/audio.ts`.
- Zbudowano Etap 2 Misji 1 (`src/components/Mission1Stage2Web.tsx`) z animowaną pajęczyną i 5 przecinanymi nićmi (tryb 1 gracza ratuje zwierzaka/Leśnego Tygryska; tryb 2–4 graczy ratuje przyjaciela z drużyny), orkiestrator `src/components/Mission1Flow.tsx` (`Etap 1 → Etap 2 → wspólna Skrzynia Skarbów`) oraz przycisk `🕸️ Szybki test: Pajęczyna` w `ProfileSelectScreen.tsx`.
- Zweryfikowano build `npm run build` (kod 0) oraz przetestowano w przeglądarce wszystkie scenariusze (0 błędów JS): świeży start z Lili, przebieranie Lili, Pajęczyna 1p i 2p, Skrzynia Skarbów, portret Lili w kabinie auta i przejście Etap 1 → Etap 2.
- Zacommitowano i wypchnięto wszystkie zmiany (nowa fizyka auta, postać Lili z edytorem, Etap 2 Angielska Pajęczyna oraz dokumentacja) na `origin/main` pod automatyczny deploy na GitHub Pages.

## ➡️ Następne kroki (w kolejności)
1. 🟡 Przetestować wdrożoną wersję na GitHub Pages (szczególnie jazdę autem, Lili i Pajęczynę na telefonie i komputerze).
2. ⚪ Rozbudowa bazy słówek *Tiger & Friends* 1–3 + panel „Słowniczek / Powtórki” oraz Sklepik za gwiazdki.
3. ⚪ Mapa Misji oraz Etap 3 (budowanie mostu nad rzeką) i Etap 4 (bitwa na śnieżki z trajektorią i wiatrem).

---

## ❓ Pytania otwarte (czekają na decyzję użytkownika)
| ID | Pytanie | Skąd | Blokuje? |
| :--- | :--- | :--- | :--- |
| *(brak)* | | | |

---

## ✅ Działa poprawnie
- Kompilacja TypeScript + Vite + PWA (`npm run build` kończy się kodem 0 i generuje `dist/sw.js` oraz `dist/avatars/lili_head.png`).
- Aplikacja uruchamia się poprawnie (potwierdzone przez użytkownika i zweryfikowane w przeglądarce).
- Profil startowy **Lili**, hybrydowy kreator/edytor z pełnym przebieraniem (`Sweterek Lili`, stroje, czapki, okulary, zwierzaki) i zapis profili w `localStorage` (`AvatarView.tsx`, `AvatarCreatorModal.tsx`, `ProfileSelectScreen.tsx`) — przetestowane w przeglądarce.
- Quiz części auta (bez zdradzania odpowiedzi głosem, z wygaszaniem błędnych opcji) oraz quiz paliwowy (`Mission1Stage1.tsx`) — przetestowane w przeglądarce.
- Jazda autem w Phaser 4 + Matter.js (`CarDriveGame.tsx`) z 3-punktowym zawieszeniem, skokami, rampami, skrzyniami, przeszkodami, paskiem postępu i portretem Lili w kabinie — przetestowana w przeglądarce bez błędów JS.
- Etap 2 Misji 1: **Angielska Pajęczyna** (`Mission1Stage2Web.tsx`) w trybie 1 gracza i 2 graczy, spięcie `Etap 1 → Etap 2 → wspólna Skrzynia Skarbów` (`Mission1Flow.tsx`) oraz `🕸️ Szybki test: Pajęczyna` — przetestowane w przeglądarce bez błędów JS.

## 🟡 W trakcie / do weryfikacji
- Odczucie z jazdy autem na fizycznym telefonie (przyciski dotykowe multi-touch) oraz działanie lektora TTS/SFX na telefonie użytkownika.
- Automatyczny deploy nowych zmian na GitHub Pages po zatwierdzeniu wypchnięcia przez użytkownika.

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
| 2026-12-09 | Przebudowa fizyki jazdy autem, poprawki quizu Etapu 1 i weryfikacja w przeglądarce | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Wdrożono 3-punktowe zawieszenie, wspólny skok, gładki teren z normalnymi, przeszkody fizyczne, metę z okrążeniami i poprawki quizu w `Mission1Stage1.tsx`; zapisano `D-005` |
| 2026-12-09 | Potwierdzenie uruchomienia gry i propozycje dalszego rozwoju | `chaty/2026-12-09_03_plan_rozwoju_gry.txt` | Przejrzano kod Etapu 1, zidentyfikowano 3 usterki i zaproponowano 5 kierunków rozwoju gry |
| 2026-12-08 | Szkielet PWA, kreator awatara i Etap 1 Misji 1 (Phaser + Matter.js) | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | Zainicjalizowano Vite + React + TS + Tailwind + PWA + GitHub Pages (`deploy.yml`), zapis w `localStorage`, kreator awatara, TTS/SFX, bazę *Tiger & Friends* oraz Etap 1 (`Mission1Stage1.tsx`, `CarDriveGame.tsx`) |
| 2026-12-08 | Start projektu i wdrożenie dokumentacji | `chaty/2026-12-08_01_inicjalizacja_dokumentacji.txt` | Utworzono osnowę dokumentacji (`AGENTS.md`, `CEL_PROJEKTU.md`, `main.md`, `POSTEP.md`, `DECYZJE.md`, `SLOWNIK.md`, `chaty/`) |
