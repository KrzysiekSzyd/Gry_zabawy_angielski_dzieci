# main.md — Główna logika programu Gry_zabawy_angielski_dzieci

> **Jedno źródło prawdy o tym, JAK działa aplikacja.**
> Każdy ekran/moduł opisany jest według tego samego szablonu: cel → kiedy dostępny → elementy i przyciski (z nazwą funkcji i pliku) → dane (co czyta/zapisuje) → status.
> AI aktualizuje ten plik przy każdej zmianie w kodzie dotyczącej ekranów, przycisków, funkcji lub danych.

Legenda statusów: `✅ działa` · `🟡 w trakcie / do weryfikacji` · `🔴 błąd` · `⚪ zaplanowane` · `💡 pomysł`

---

## 1. Architektura w skrócie

| Warstwa | Technologia | Status |
| :--- | :--- | :--- |
| Interfejs i awatar | React + TypeScript + Vite + Tailwind CSS (PWA) | ✅ |
| Plansza przygody 2.5D | React + CSS 3D `preserve-3d` + SVG (`AdventureBoardScreen.tsx`) | ✅ |
| Fizyka mini-gier | Phaser + Matter.js | 🟡 |
| Dźwięk i lektor | Web Speech API (TTS) + Web Audio API (SFX) | 🟡 |
| Zapis i Dane | `localStorage` (profile, stan planszy, powtórki) + TS (`vocabulary.ts`, `boardMap.ts`) | ✅ |
| Hosting | GitHub Pages (`.github/workflows/deploy.yml`) | 🟡 |
| Multiplayer (etap 2) | Colyseus / Supabase Realtime | 💡 |

### 1.1. Struktura folderów kodu
```text
src/
├── App.tsx                         # Główny stan aplikacji, drużyna i nawigacja (profiles <-> board)
├── main.tsx                        # Punkt wejścia React
├── index.css                       # Tailwind CSS v4 + style dotykowe i 3D Pop-up
├── types/game.ts                   # Typy (profile, awatar, pytania 3 formatów, stan planszy i grzybki)
├── data/
│   ├── avatarItems.ts              # Stroje, czapki, dodatki, zwierzaki
│   ├── boardMap.ts                 # Definicja dużej planszy 2.5D (10 węzłów, ścieżki, dekoracje)
│   └── vocabulary.ts               # Słówka Tiger & Friends 1–3, zdania z luką, presety grzybków i generatory
├── utils/
│   ├── audio.ts                    # Lektor angielski (Web Speech API) + SFX (Web Audio API)
│   └── storage.ts                  # Zapis/odczyt profili i sesji planszy w localStorage
└── components/
    ├── AvatarView.tsx              # Warstwowy renderer awatara SVG
    ├── AvatarCreatorModal.tsx      # Kreator / edytor awatara i poziomu angielskiego
    ├── ProfileSelectScreen.tsx     # Ekran startowy: wybór drużyny (1–4) i trudności fizyki
    ├── AdventureBoardScreen.tsx    # Duża plansza 2.5D „Pop-up” z energią tury i Grzybkami
    ├── SpiderWebModal.tsx          # 5-pytaniowa Angielska Pajęczyna (choice / sentence / spelling)
    ├── MushroomModal.tsx           # Sadzenie i otwieranie znikających Grzybków-Wiadomości
    ├── LocationChallengeModal.tsx  # Zadania lokacji tymczasowych oraz finał Zamku Skarbów
    ├── Mission1Stage1.tsx          # Przebieg Leśnego Rajdu (części auta, paliwo, jazda, skrzynia)
    └── CarDriveGame.tsx            # Mini-gra jazdy autem w Phaser 3 + Matter.js
```

### 1.2. Model danych
| Kolekcja / tabela / plik | Zawartość | Kto czyta / pisze |
| :--- | :--- | :--- |
| `localStorage` (`druzyna_slow_profiles_v1`) | Lista `PlayerProfile`: `id`, `name`, `englishLevel`, `avatar`, `unlockedItems`, `stars`, `reviewWords`, `missionsCompleted` | `src/utils/storage.ts` (czyta/pisze) |
| `localStorage` (`druzyna_slow_board_v1`) | `BoardSessionState`: pozycje pionków graczy, aktywna tura, `energyLeft`, gwiazdki/wizyty/klucze na lokacjach, aktywne `mushrooms` | `src/utils/storage.ts`, `AdventureBoardScreen.tsx` |
| `src/data/boardMap.ts` | `BOARD_NODES` (10 lokacji), `BOARD_EDGES`, `BOARD_DECORATIONS`, `DEFAULT_TURN_ENERGY` (`3`), `KEYS_REQUIRED_FOR_CASTLE` (`3`) | `AdventureBoardScreen.tsx` (czyta) |
| `src/data/vocabulary.ts` | `CAR_PARTS_POOL`, `VOCABULARY_POOL`, `SENTENCE_QUESTIONS_POOL`, `MUSHROOM_PRESETS`, `CAR_OPTIONS` | `SpiderWebModal.tsx`, `MushroomModal.tsx`, `LocationChallengeModal.tsx`, `Mission1Stage1.tsx` |
| `src/data/avatarItems.ts` | Lista `AVATAR_ITEMS` (startery i nagrody ze skrzyń) | `AvatarView.tsx`, `AvatarCreatorModal.tsx`, `LocationChallengeModal.tsx`, `Mission1Stage1.tsx` |

---

## 2. Nawigacja główna / przepływ

| Element / widok | Prowadzi do | Dostępny od | Status |
| :--- | :--- | :--- | :--- |
| `ProfileSelectScreen` | `AvatarCreatorModal` lub `AdventureBoardScreen` | Start aplikacji | ✅ |
| `AdventureBoardScreen` | `SpiderWebModal` (w drodze) → lokacje (`Mission1Stage1` lub `LocationChallengeModal`), `PlantMushroomModal`, `OpenMushroomModal`, ekran przekazania telefonu, powrót do `ProfileSelectScreen` | Po wybraniu min. 1 gracza | ✅ |
| `Mission1Stage1` | Fazy jazdy: `car_parts` → `choose_car` → `fuel_quiz` → `drive` → `chest_reward` → powrót na `AdventureBoardScreen` | Wejście na pole `car_rally` (`1⚡`) | 🟡 |

---

## 3. Ekrany / Moduły

### 3.1. Ekran wyboru drużyny (`ProfileSelectScreen.tsx`)
**Cel:** Wybór 1–4 zapisanych bohaterów na wspólną wyprawę, ustawienie poziomu trudności fizyki i wyciszenia dźwięku.
**Dostępny od:** Ekran startowy (`App.tsx`).
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Kafelek bohatera | Dodaje/usuwa gracza z drużyny (max 4) | `handleToggleSelect` (`App.tsx`) | ✅ |
| `+ Nowy Bohater` / ikona ołówka | Otwiera kreator lub edycję awatara | `AvatarCreatorModal` (`ProfileSelectScreen.tsx`) | ✅ |
| Przycisk trudności fizyki | Ustawia `physicsLevel` (1–3) | `onChangePhysicsLevel` (`ProfileSelectScreen.tsx`) | ✅ |
| Przycisk dźwięku (🔊/🔇) | Wycisza lub włącza TTS i SFX | `handleToggleMute` (`App.tsx` / `audio.ts`) | ✅ |
| `Ruszamy na Misję!` | Uruchamia Planszę Przygody (`board`) | `onStartAdventure` (`App.tsx`) | ✅ |
**Dane:** czyta `profiles` z `localStorage` / zapisuje zmiany przez `storage.ts`.

### 3.2. Kreator Awatara (`AvatarCreatorModal.tsx` + `AvatarView.tsx`)
**Cel:** Tworzenie i edycja postaci (imię, poziom angielskiego 1–3, skóra, włosy, strój, czapka, dodatek, zwierzak).
**Dostępny od:** Kliknięcie `+ Nowy Bohater` lub ikony edycji na kafelku.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Kafelki przedmiotów | Zmienia wygląd awatara (zablokowane wymagają odblokowania w misji) | `setAvatar` (`AvatarCreatorModal.tsx`) | ✅ |
| `Zapisz Bohatera` | Tworzy lub aktualizuje `PlayerProfile` | `createProfile` / `updateProfile` (`storage.ts`) | ✅ |
**Dane:** czyta `AVATAR_ITEMS` / zapisuje `PlayerProfile`.

### 3.3. Duża Plansza Przygody 2.5D „Pop-up” (`AdventureBoardScreen.tsx`)
**Cel:** Główna nieliniowa plansza turowa (1200×860 px) z przesuwaną kamerą, osobnymi pionkami, energią tury (`3⚡`), Grzybkami-Wiadomościami i wielokrotnymi wejściami do lokacji.
**Dostępny od:** Kliknięcie `Ruszamy na Misję!` w `ProfileSelectScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Przeciąganie mapy / `🎯 Wyśrodkuj` | Przesuwa widok palcem/myszką lub centruje na aktywnym pionku | `handlePointerMove` / `centerOnCoords` (`AdventureBoardScreen.tsx`) | ✅ |
| `3D Pop-up` / `Z góry` | Przełącza pochylenie planszy (32° vs 0°) i pionowy kontrobrót figurek | `setPerspective` (`AdventureBoardScreen.tsx`) | ✅ |
| Sąsiedni węzeł (`🕸️ Idź (1⚡)`) | Animuje spacer do połowy drogi i otwiera 5-pytaniową Pajęczynę | `handleMoveToNeighbor` (`AdventureBoardScreen.tsx`) | ✅ |
| `Wejdź do zadania` / `Zagraj ponownie (1⚡)` | Uruchamia `Mission1Stage1` (Rajd) lub `LocationChallengeModal` (pozostałe) | `handleEnterCurrentLocation` (`AdventureBoardScreen.tsx`) | 🟡 |
| `🍄 Zostaw Grzybek` / `🍄 Otwórz Grzybek` | Otwiera modal sadzenia lub odbioru grzybka na bieżącym polu | `PlantMushroomModal` / `OpenMushroomModal` (`AdventureBoardScreen.tsx`) | ✅ |
| `Podaj telefon → [Imię]` / `Odnów Energię` | Przekazuje turę następnemu graczowi, odnawia `3⚡` i pokazuje ekran przekazania | `handleEndTurn` (`AdventureBoardScreen.tsx`) | ✅ |
| `↺ Nowa wyprawa` | Resetuje pozycje i postęp pól na planszy (zachowując profile bohaterów) | `handleResetExpedition` (`AdventureBoardScreen.tsx`) | ✅ |
**Dane:** czyta/zapisuje `BoardSessionState` w `localStorage` (`druzyna_slow_board_v1`) oraz aktualizuje `PlayerProfile`.

### 3.4. Angielska Pajęczyna (`SpiderWebModal.tsx`)
**Cel:** Zasadzka pojawiająca się przy każdym przemarszu między lokacjami — wymaga rozwiązania 5 pytań w 3 formatach (`choice`, `sentence`, `spelling`), aby przeciąć 5 nitek.
**Dostępny od:** Kliknięcie sąsiedniego pola na `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `Posłuchaj` / `Wolniej` | Odtwarza słowo/zdanie po angielsku przez TTS | `speakEnglish` (`audio.ts`) | ✅ |
| Karty odpowiedzi / Input + Kafelki liter | Sprawdza odpowiedź (wybór, luka w zdaniu lub pisownia z normalizacją), przy błędzie daje podpowiedź i dopisuje `wordId` do `reviewWords` | `QuestionSolver` / `handleCorrect` / `handleWrong` (`SpiderWebModal.tsx`) | ✅ |
| `🤝 Poproś kolegę o pomoc` | Odrzuca 2 błędne opcje lub odsłania 1. literę i bank liter | `handleFriendHelp` (`SpiderWebModal.tsx`) | ✅ |
| `Wycofaj się` | Cofa pionek na poprzednie pole bez utraty energii `⚡` | `onRetreat` (`SpiderWebModal.tsx`) | ✅ |
**Dane:** czyta `reviewWords` i `englishLevel`; dopisuje/usuwa `reviewWords` i dodaje `+5 ⭐` po przecięciu 5 nitek.

### 3.5. Grzybki-Wiadomości (`MushroomModal.tsx`)
**Cel:** Pozostawianie wiadomości-niespodzianek na planszy (`PlantMushroomModal`), które znikają z mapy po odczytaniu przez innego gracza (`OpenMushroomModal`).
**Dostępny od:** Przyciski grzybka na `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Lista presetów (`MUSHROOM_PRESETS`) + dopisek | Odtwarza wybrany zwrot po angielsku i sadzi grzybek na polu (`0⚡`, raz na turę) | `PlantMushroomModal` (`MushroomModal.tsx`) | ✅ |
| `Super! (+1 ⭐) — Grzybek znika` | Czyta wiadomość z lektorem, przyznaje `+1 ⭐` i usuwa grzybek z sesji | `OpenMushroomModal` (`MushroomModal.tsx`) | ✅ |
**Dane:** zapisuje/usuwa rekordy `MushroomMessage` w `BoardSessionState`.

### 3.6. Wyzwania lokacji i Zamek Skarbów (`LocationChallengeModal.tsx`)
**Cel:** Tymczasowe zadania 3–4 pytań (3 formaty) dla lokacji czekających na fizyczne mini-gry z Paczek 2–3 (`Lotnisko`, `Most`, `Śnieżki`), lokacji pobocznych (`Polana Sowy`, `Łąki`) oraz finału w `Zamku Skarbów`.
**Dostępny od:** Kliknięcie wejścia do lokacji innej niż `car_rally` na `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `QuestionSolver` (3–4 zadania) | Sprawdza wiedzę i liczy ocenę mistrzostwa (`1–3 ⭐`), na kluczowych lokacjach przyznaje `🔑` | `handleCorrect` (`LocationChallengeModal.tsx`) | 🟡 |
| `Wróć na Planszę Przygody!` | Aktualizuje gwiazdki, wizyty `×N`, klucze i ewentualnie nowy element awatara | `onComplete` (`LocationChallengeModal.tsx`) | 🟡 |
**Dane:** czyta `reviewWords` i `AVATAR_ITEMS` / zapisuje `stars`, `missionsCompleted`, `unlockedItems` i postęp lokacji.

### 3.7. Leśny Rajd (`Mission1Stage1.tsx`)
**Cel:** Mini-gra jazdy autem w 4 fazach (5 pytań o części auta → wybór auta → quiz o paliwo → jazda fizyczna → skrzynia skarbów).
**Dostępny od:** Wejście na pole `Leśny Rajd` (`car_rally`) na `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `Posłuchaj` / `Wolniej` | Czyta słowo po angielsku (normalnie / wolniej) | `speakEnglish` (`audio.ts`) | 🟡 |
| Opcje odpowiedzi (4 kafelki) | Sprawdza odpowiedź, daje podpowiedź przy błędzie i dopisuje słówko do `reviewWords` | `handleAnswer` (`Mission1Stage1.tsx`) | 🟡 |
| Wybór auta (3 opcje) | Wybiera model auta przed quizem o paliwo | `setSelectedCar` (`Mission1Stage1.tsx`) | 🟡 |
| Skrzynia Skarbów / `Wróć na Planszę` | Przyznaje gwiazdki i losowy przedmiot awatara, po czym aktualizuje ocenę `1–3 ⭐` i `🔑` na planszy | `handleFinishDrive` / `onCompleteSinglePlayer` (`Mission1Stage1.tsx`) | 🟡 |
**Dane:** czyta `CAR_PARTS_POOL`, `VOCABULARY_POOL`, `reviewWords` / zapisuje `stars`, `reviewWords`, `unlockedItems` w `localStorage`.

### 3.8. Mini-gra jazdy autem (`CarDriveGame.tsx`)
**Cel:** 2D fizyczna jazda samochodem po leśnym terenie (zbieranie gwiazdek dopóki starczy paliwa).
**Dostępny od:** Faza `drive` w `Mission1Stage1.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `GAZ!` / `Cofnij` / `SKOK!` | Steruje autem w Phaser + Matter.js (dotyk i klawiatura `← → ↑ Spacja`) | `DriveScene.update` (`CarDriveGame.tsx`) | 🟡 |
| `Zakończ turę` | Kończy przejazd przed czasem i przekazuje zebrane gwiazdki | `onFinish` (`CarDriveGame.tsx`) | 🟡 |
**Dane:** czyta `car`, `fuelPercent`, `physicsLevel` / zwraca `starsCollected`.
