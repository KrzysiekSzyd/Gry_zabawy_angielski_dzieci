# DECYZJE.md — Rejestr zatwierdzonych decyzji

> **Po co?** Żeby nie wracać kilka razy do tego samego tematu. Jeśli coś jest tutaj ze statusem ✅ — jest ustalone i AI z tego korzysta bez ponownego pytania.
> **Zmiana decyzji:** nie kasujemy starego wpisu — oznaczamy go `❌ zastąpiona przez D-0XX` i dodajemy nowy.
> Statusy: `✅ zatwierdzona` · `🟡 rekomendacja AI — czeka na potwierdzenie` · `❌ zastąpiona/odrzucona`

| ID | Data | Obszar | Decyzja | Źródło | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| D-001 | 2026-12-08 | Organizacja | System dokumentacji i archiwizacji rozmów (`AGENTS.md`, `CEL_PROJEKTU.md`, `main.md`, `POSTEP.md`, `DECYZJE.md`, `SLOWNIK.md`, `chaty/`). | start | ✅ |
| D-002 | 2026-12-08 | Koncepcja gry | Turowa gra przygodowo-kooperacyjna dla 2–4 dzieci (~8 lat): fizyczne mini-gry (wyścig autem, śnieżki, most, Angielska Pajęczyna), składany awatar z nagrodami, podwójny poziom trudności, baza słówek wg zakresu *Tiger & Friends* 1–3 z losowością i powtórkami. | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | ✅ |
| D-003 | 2026-12-08 | Technologia i hosting | Aplikacja webowa **PWA** hostowana na **GitHub Pages**; frontend: **React + TypeScript + Vite + Tailwind CSS**; fizyka 2D mini-gier: **Phaser + Matter.js**; dźwięk: **Web Speech API + Howler.js / Web Audio**; docelowo multiplayer wielourządzeniowy przez **Colyseus**. | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | ✅ |
| D-004 | 2026-12-08 | Zapis postaci | W wersji 1.0 trwały zapis profili bohaterów lokalnie w przeglądarce (`localStorage` — bez kont i haseł); docelowo przenoszenie między urządzeniami (kod/QR lub lekka baza). | `chaty/2026-12-08_02_koncepcja_i_wytyczne.txt` | ✅ |
| D-005 | 2026-12-10 | Plansza i mini-gry | Duża, pochylona plansza przygody w perspektywie stołowej 2.5D („Pop-up”) z rozwidlającymi się ścieżkami, swobodnym ruchem przez klikanie celu, statusem realizacji umożliwiającym wielokrotne wejście do lokacji, gwarantowaną Angielską Pajęczyną przy każdym przemarszu oraz dodatkową mini-grą lotniczą (samolot z perspektywy za ogonem). | `chaty/2026-12-10_03_koncepcja_planszy.txt` | ✅ |
| D-006 | 2026-12-10 | Tury, energia, grzybki i pajęczyna | Na obecnym etapie zostajemy przy grze **turowej na 1 urządzeniu** (samo GitHub Pages, `D-002` bez zmian). Na planszy 2.5D gracze mają osobne pionki i **poziom energii na turę** ograniczający liczbę ruchów; mogą zostawiać **Grzybki-Wiadomości** (niespodzianki znikające po przeczytaniu przez inną osobę). Każda **Angielska Pajęczyna** po drodze ma **5 pytań** w 3 formatach (wybór/ze słuchu, uzupełnianie zdania, wpisywanie nazwy przedmiotu) ze skalowaną trudnością. | `chaty/2026-12-10_03_koncepcja_planszy.txt` | ✅ |
