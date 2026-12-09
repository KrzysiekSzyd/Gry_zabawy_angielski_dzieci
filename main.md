# main.md — Główna logika programu Gry_zabawy_angielski_dzieci

> **Jedno źródło prawdy o tym, JAK działa aplikacja.**
> Każdy ekran/moduł opisany jest według tego samego szablonu: cel → kiedy dostępny → elementy i przyciski (z nazwą funkcji i pliku) → dane (co czyta/zapisuje) → status.
> AI aktualizuje ten plik przy każdej zmianie w kodzie dotyczącej ekranów, przycisków, funkcji lub danych.

Legenda statusów: `✅ działa` · `🟡 w trakcie / do weryfikacji` · `🔴 błąd` · `⚪ zaplanowane` · `💡 pomysł`

---

## 1. Architektura w skrócie

| Warstwa | Technologia | Status |
| :--- | :--- | :--- |
| Interfejs i awatar | React + TypeScript + Vite + Tailwind CSS (PWA) | 🟡 |
| Fizyka mini-gier | Phaser + Matter.js | 🟡 |
| Dźwięk i lektor | Web Speech API (TTS) + Web Audio API (SFX) | 🟡 |
| Zapis i Dane | `localStorage` (profile, ekwipunek, powtórki) + TS/JSON (`vocabulary.ts`) | 🟡 |
| Hosting | GitHub Pages (`.github/workflows/deploy.yml`) | 🟡 |
| Multiplayer (etap 2) | Colyseus (Node.js / WebSockets) | 💡 |

### 1.1. Struktura folderów kodu
```text
src/
├── App.tsx                       # Główny stan aplikacji, drużyna i nawigacja
├── main.tsx                      # Punkt wejścia React
├── index.css                     # Tailwind CSS v4 + style dotykowe
├── types/game.ts                 # Typy (PlayerProfile, AvatarConfig, WordItem, QuizQuestion)
├── data/
│   ├── avatarItems.ts            # Stroje, czapki, dodatki, zwierzaki
│   └── vocabulary.ts             # Części auta + baza Tiger & Friends 1–3 + generator pytań i powtórek
├── utils/
│   ├── audio.ts                  # Lektor angielski (Web Speech API) + SFX (Web Audio API)
│   └── storage.ts                # Zapis i odczyt profili w localStorage
└── components/
    ├── AvatarView.tsx            # Warstwowy renderer awatara SVG
    ├── AvatarCreatorModal.tsx    # Kreator / edytor awatara i poziomu angielskiego
    ├── ProfileSelectScreen.tsx   # Ekran startowy: wybór drużyny (1–4) i trudności fizyki
    ├── Mission1Stage1.tsx        # Przebieg turowy Etapu 1 Misji 1 + Skrzynia Skarbów
    └── CarDriveGame.tsx          # Mini-gra jazdy autem w Phaser 3 + Matter.js
```

### 1.2. Model danych
| Kolekcja / tabela / plik | Zawartość | Kto czyta / pisze |
| :--- | :--- | :--- |
| `localStorage` (`druzyna_slow_profiles_v1`) | Lista `PlayerProfile`: `id`, `name`, `englishLevel`, `avatar`, `unlockedItems`, `stars`, `reviewWords`, `missionsCompleted` | `src/utils/storage.ts` (czyta/pisze) |
| `src/data/vocabulary.ts` | Pula `CAR_PARTS_POOL`, `VOCABULARY_POOL` (zakres *Tiger & Friends* 1–3), `CAR_OPTIONS` | `Mission1Stage1.tsx` (czyta) |
| `src/data/avatarItems.ts` | Lista `AVATAR_ITEMS` (startery i nagrody ze skrzyń) | `AvatarView.tsx`, `AvatarCreatorModal.tsx`, `Mission1Stage1.tsx` |

---

## 2. Nawigacja główna / przepływ

| Element / widok | Prowadzi do | Dostępny od | Status |
| :--- | :--- | :--- | :--- |
| `ProfileSelectScreen` | `AvatarCreatorModal` lub `Mission1Stage1` | Start aplikacji | 🟡 |
| `Mission1Stage1` | Fazy tury: `car_parts` → `choose_car` → `fuel_quiz` → `drive` → `turn_summary` / `chest_reward` → powrót do `ProfileSelectScreen` | Po wybraniu min. 1 gracza | 🟡 |

---

## 3. Ekrany / Moduły

### 3.1. Ekran wyboru drużyny (`ProfileSelectScreen.tsx`)
**Cel:** Wybór 1–4 zapisanych bohaterów na wspólną misję, ustawienie poziomu trudności fizyki i wyciszenia dźwięku.
**Dostępny od:** Ekran startowy (`App.tsx`).
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Kafelek bohatera | Dodaje/usuwa gracza z drużyny (max 4) | `handleToggleSelect` (`App.tsx`) | 🟡 |
| `+ Nowy Bohater` / ikona ołówka | Otwiera kreator lub edycję awatara | `AvatarCreatorModal` (`ProfileSelectScreen.tsx`) | 🟡 |
| Przycisk trudności fizyki | Ustawia `physicsLevel` (1–3) | `onChangePhysicsLevel` (`ProfileSelectScreen.tsx`) | 🟡 |
| Przycisk dźwięku (🔊/🔇) | Wycisza lub włącza TTS i SFX | `handleToggleMute` (`App.tsx` / `audio.ts`) | 🟡 |
| `Ruszamy na Misję!` | Uruchamia Misję 1 Etap 1 | `onStartAdventure` (`App.tsx`) | 🟡 |
**Dane:** czyta `profiles` z `localStorage` / zapisuje zmiany przez `storage.ts`.

### 3.2. Kreator Awatara (`AvatarCreatorModal.tsx` + `AvatarView.tsx`)
**Cel:** Tworzenie i edycja postaci (imię, poziom angielskiego 1–3, skóra, włosy, strój, czapka, dodatek, zwierzak).
**Dostępny od:** Kliknięcie `+ Nowy Bohater` lub ikony edycji na kafelku.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Kafelki przedmiotów | Zmienia wygląd awatara (zablokowane wymagają odblokowania w misji) | `setAvatar` (`AvatarCreatorModal.tsx`) | 🟡 |
| `Zapisz Bohatera` | Tworzy lub aktualizuje `PlayerProfile` | `createProfile` / `updateProfile` (`storage.ts`) | 🟡 |
**Dane:** czyta `AVATAR_ITEMS` / zapisuje `PlayerProfile`.

### 3.3. Etap 1 Misji 1: Leśny Rajd (`Mission1Stage1.tsx`)
**Cel:** Przeprowadzenie drużyny w turach przez naukę części auta, tankowanie paliwa i jazdę autem.
**Dostępny od:** Kliknięcie `Ruszamy na Misję!`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `Posłuchaj` / `Wolniej` | Czyta słowo po angielsku (normalnie / wolniej) | `speakEnglish` (`audio.ts`) | 🟡 |
| Opcje odpowiedzi (4 kafelki) | Sprawdza odpowiedź, daje podpowiedź przy błędzie i dopisuje słówko do `reviewWords` | `handleAnswer` (`Mission1Stage1.tsx`) | 🟡 |
| Wybór auta (3 opcje) | Wybiera model auta przed quizem o paliwo | `setSelectedCar` (`Mission1Stage1.tsx`) | 🟡 |
| `Zaczynamy kolejną turę` | Przekazuje sterowanie kolejnemu graczowi z drużyny | `startTurnForPlayer` (`Mission1Stage1.tsx`) | 🟡 |
| Skrzynia Skarbów | Przyznaje gwiazdki i losowy nowy element awatara po turze wszystkich graczy | `handleFinishDrive` (`Mission1Stage1.tsx`) | 🟡 |
**Dane:** czyta `CAR_PARTS_POOL`, `VOCABULARY_POOL`, `reviewWords` / zapisuje `stars`, `reviewWords`, `unlockedItems` w `localStorage`.

### 3.4. Mini-gra jazdy autem (`CarDriveGame.tsx`)
**Cel:** 2D fizyczna jazda samochodem po leśnym terenie (zbieranie gwiazdek dopóki starczy paliwa).
**Dostępny od:** Faza `drive` w `Mission1Stage1.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `GAZ!` / `Cofnij` / `SKOK!` | Steruje autem w Phaser + Matter.js (dotyk i klawiatura `← → ↑ Spacja`) | `DriveScene.update` (`CarDriveGame.tsx`) | 🟡 |
| `Zakończ turę` | Kończy przejazd przed czasem i przekazuje zebrane gwiazdki | `onFinish` (`CarDriveGame.tsx`) | 🟡 |
**Dane:** czyta `car`, `fuelPercent`, `physicsLevel` / zwraca `starsCollected`.
