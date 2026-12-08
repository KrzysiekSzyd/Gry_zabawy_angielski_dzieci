# main.md — Główna logika programu Gry_zabawy_angielski_dzieci

> **Jedno źródło prawdy o tym, JAK działa aplikacja.**
> Każdy ekran/moduł opisany jest według tego samego szablonu: cel → kiedy dostępny → elementy i przyciski (z nazwą funkcji i pliku) → dane (co czyta/zapisuje) → status.
> AI aktualizuje ten plik przy każdej zmianie w kodzie dotyczącej ekranów, przycisków, funkcji lub danych.

Legenda statusów: `✅ działa` · `🟡 w trakcie / do weryfikacji` · `🔴 błąd` · `⚪ zaplanowane` · `💡 pomysł`

---

## 1. Architektura w skrócie

| Warstwa | Technologia | Status |
| :--- | :--- | :--- |
| Interfejs i awatar | React + TypeScript + Vite + Tailwind CSS (PWA) | ⚪ |
| Fizyka mini-gier | Phaser + Matter.js | ⚪ |
| Dźwięk i lektor | Web Speech API (TTS) + Howler.js / Web Audio (SFX) | ⚪ |
| Zapis i Dane | `localStorage` (profile, ekwipunek, powtórki) + JSON (baza słówek) | ⚪ |
| Hosting | GitHub Pages (GitHub Actions) | ⚪ |
| Multiplayer (etap 2) | Colyseus (Node.js / WebSockets) | 💡 |

### 1.1. Struktura folderów kodu
*(Do uzupełnienia przy starcie kodu.)*

### 1.2. Model danych
| Kolekcja / tabela / plik | Zawartość | Kto czyta / pisze |
| :--- | :--- | :--- |
| *(do uzupełnienia)* | | |

---

## 2. Nawigacja główna / przepływ

| Element / widok | Prowadzi do | Dostępny od | Status |
| :--- | :--- | :--- | :--- |
| *(do uzupełnienia)* | | | ⚪ |

### 2.1. Skróty i akcje globalne
| Skrót / gest / komenda | Działanie | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| *(do uzupełnienia)* | | | |

---

## 3. Ekrany / Moduły

> **Szablon dla każdego nowego ekranu/modułu** (kopiuj):
> ```
> ### 3.X. Nazwa ekranu / modułu
> **Cel:** …
> **Dostępny od:** …
> | Element / przycisk | Co robi | Funkcja / plik | Status |
> **Dane:** czyta … / zapisuje …
> **Uwagi / znane problemy:** …
> ```

*(Tutaj dodawaj kolejne ekrany/moduły w miarę powstawania projektu.)*
