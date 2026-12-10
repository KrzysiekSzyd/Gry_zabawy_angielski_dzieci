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
| Fizyka mini-gier | Phaser 4 + Matter.js | ✅ |
| Dźwięk i lektor | Web Speech API (TTS) + Web Audio API (SFX) | 🟡 |
| Zapis i Dane | `localStorage` (profile, stan planszy, powtórki) + TS (`vocabulary.ts`, `boardMap.ts`) | ✅ |
| Hosting | GitHub Pages (`.github/workflows/deploy.yml`) | 🟡 |
| Multiplayer (etap 2) | Colyseus / Supabase Realtime | 💡 |

### 1.1. Struktura folderów kodu
```text
public/
├── avatars/
│   ├── laura_head.png              # Wycięty portret (głowa i koczek) postaci Laury na przezroczystym tle
│   └── lili_head.png               # Wycięty portret (głowa i włosy) postaci Lili na przezroczystym tle
└── images/
    └── gitgit_web_scene.jpg        # Ilustracja leśnej pajęczyny z pająkiem Gitgitem (wyczyszczony środek sieci)
src/
├── App.tsx                         # Główny stan aplikacji, drużyna i nawigacja (profiles <-> board / mission1)
├── main.tsx                        # Punkt wejścia React
├── index.css                       # Tailwind CSS v4 + style dotykowe i 3D Pop-up
├── types/game.ts                   # Typy (profile, presety Lili/Laury, pytania 3 formatów, stan planszy i grzybki)
├── data/
│   ├── avatarItems.ts              # Stroje (w tym Sweterek Lili i Sweterek ze Słońcem), czapki, dodatki, zwierzaki
│   ├── boardMap.ts                 # Definicja dużej planszy 2.5D (10 węzłów, ścieżki, dekoracje)
│   └── vocabulary.ts               # Części auta, 3 modele aut, Tiger & Friends 1–3 (+ nature/actions), zdania z luką, grzybki i generatory
├── utils/
│   ├── audio.ts                    # Lektor angielski (Web Speech API) + SFX (Web Audio API: m.in. smash, boost, mud, lap, snap, rescue)
│   └── storage.ts                  # Zapis/odczyt profili (startowe Lili i Laura + jednorazowa migracja) i sesji planszy w localStorage
└── components/
    ├── AvatarView.tsx              # Warstwowy renderer awatara SVG + hybrydowe portrety Lili i Laury z przebieraniem
    ├── AvatarCreatorModal.tsx      # Kreator / edytor awatara (Lili vs Laura vs Własny Awatar) i poziomu angielskiego
    ├── ProfileSelectScreen.tsx     # Ekran startowy: wybór drużyny (1–4), trudności fizyki oraz szybki test Pajęczyny
    ├── AdventureBoardScreen.tsx    # Duża plansza 2.5D „Pop-up” z energią tury (3⚡), Grzybkami i wielokrotnym wejściem
    ├── SpiderWebModal.tsx          # 5-pytaniowa Pajęczyna pająka Gitgita w drodze (choice / sentence / spelling + ilustracja)
    ├── MushroomModal.tsx           # Sadzenie i otwieranie znikających Grzybków-Wiadomości
    ├── LocationChallengeModal.tsx  # Zadania lokacji tymczasowych oraz finał Zamku Skarbów
    ├── Mission1Flow.tsx            # Orkiestrator Misji 1 (szybki test Pajęczyny / spięcie Etap 1 → Etap 2 → Skrzynia)
    ├── Mission1Stage1.tsx          # Przebieg turowy Leśnego Rajdu (części auta, wybór auta, paliwo, jazda)
    ├── Mission1Stage2Web.tsx       # Samodzielny Etap 2: Pajęczyna pająka Gitgita (ratowanie przyjaciela / zwierzaka)
    └── CarDriveGame.tsx            # Mini-gra jazdy autem w Phaser 4 + Matter.js (portret Lili/Laury z czapką w kabinie)
```

### 1.2. Model danych
| Kolekcja / tabela / plik | Zawartość | Kto czyta / pisze |
| :--- | :--- | :--- |
| `localStorage` (`druzyna_slow_profiles_v1`, `druzyna_slow_seeded_laura_v1`) | Lista `PlayerProfile`: `id`, `name`, `englishLevel`, `avatar` (`characterPreset`: `'lili'` / `'laura'` / `'custom'`), `unlockedItems`, `stars`, `reviewWords`, `missionsCompleted` | `src/utils/storage.ts` (czyta/pisze; przy pierwszym starcie tworzy profile Lili i Laury, a obecnym graczom jednorazowo dopisuje Laurę) |
| `localStorage` (`druzyna_slow_board_v1`) | `BoardSessionState`: pozycje pionków graczy, aktywna tura, `energyLeft`, gwiazdki/wizyty/klucze na lokacjach, aktywne `mushrooms` | `src/utils/storage.ts`, `AdventureBoardScreen.tsx` |
| `src/data/boardMap.ts` | `BOARD_NODES` (10 lokacji), `BOARD_EDGES`, `BOARD_DECORATIONS`, `DEFAULT_TURN_ENERGY` (`3`), `KEYS_REQUIRED_FOR_CASTLE` (`3`) | `AdventureBoardScreen.tsx` (czyta) |
| `src/data/vocabulary.ts` | `CAR_PARTS_POOL`, `VOCABULARY_POOL` (z `nature`/`actions`), `SENTENCE_QUESTIONS_POOL`, `MUSHROOM_PRESETS`, `CAR_OPTIONS`, generatory Pajęczyny i lokacji | `SpiderWebModal.tsx`, `MushroomModal.tsx`, `LocationChallengeModal.tsx`, `Mission1Stage1.tsx`, `Mission1Stage2Web.tsx` |
| `src/data/avatarItems.ts` | Lista `AVATAR_ITEMS` (startery m.in. `outfit_lili`, `outfit_laura` „Sweterek ze Słońcem” i nagrody ze skrzyń) | `AvatarView.tsx`, `AvatarCreatorModal.tsx`, `LocationChallengeModal.tsx`, `Mission1Flow.tsx`, `Mission1Stage1.tsx`, `Mission1Stage2Web.tsx` |

---

## 2. Nawigacja główna / przepływ

| Element / widok | Prowadzi do | Dostępny od | Status |
| :--- | :--- | :--- | :--- |
| `ProfileSelectScreen` | `AvatarCreatorModal`, `AdventureBoardScreen` lub `Mission1Flow` (`stage2` w szybkim teście) | Start aplikacji | ✅ |
| `AdventureBoardScreen` | `SpiderWebModal` (w drodze) → lokacje (`Mission1Stage1` lub `LocationChallengeModal`), `PlantMushroomModal`, `OpenMushroomModal`, przekazanie telefonu, powrót do `ProfileSelectScreen` | Po wybraniu min. 1 gracza (`Ruszamy na Misję!`) | ✅ |
| `Mission1Flow` | Przepływ `stage1` (`Mission1Stage1`) → `stage2` (`Mission1Stage2Web`) → `chest_reward` → powrót do `ProfileSelectScreen` | Kliknięcie `🕸️ Szybki test: Pajęczyna` | ✅ |

---

## 3. Ekrany / Moduły

### 3.1. Ekran wyboru drużyny (`ProfileSelectScreen.tsx`)
**Cel:** Wybór 1–4 zapisanych bohaterów na wspólną wyprawę, ustawienie poziomu trudności fizyki i wyciszenia dźwięku.
**Dostępny od:** Ekran startowy (`App.tsx`).
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Kafelek bohatera | Dodaje/usuwa gracza z drużyny (max 4); przy pierwszym starcie dostępne gotowe profile Lili i Laury | `handleToggleSelect` (`App.tsx`) / `loadProfiles` (`storage.ts`) | ✅ |
| `+ Nowy Bohater` / ikona ołówka | Otwiera kreator lub edycję awatara | `AvatarCreatorModal` (`ProfileSelectScreen.tsx`) | ✅ |
| Przycisk trudności fizyki | Ustawia `physicsLevel` (1–3) | `onChangePhysicsLevel` (`ProfileSelectScreen.tsx`) | ✅ |
| Przycisk dźwięku (🔊/🔇) | Wycisza lub włącza TTS i SFX | `handleToggleMute` (`App.tsx` / `audio.ts`) | 🟡 |
| `🕸️ Szybki test: Pajęczyna` | Uruchamia od razu Etap 2 Misji 1 w celach szybkiego testu | `onQuickTestWeb` (`App.tsx`) | ✅ |
| `Ruszamy na Misję!` | Uruchamia dużą Planszę Przygody 2.5D (`board`) | `onStartAdventure` (`App.tsx`) | ✅ |
**Dane:** czyta `profiles` z `localStorage` / zapisuje zmiany przez `storage.ts`.

### 3.2. Kreator Awatara (`AvatarCreatorModal.tsx` + `AvatarView.tsx`)
**Cel:** Tworzenie i edycja postaci (imię, poziom angielskiego 1–3, styl „Lili (Ilustracja)”, „Laura (Ilustracja)” lub „Własny Awatar”, pełne przebieranie strojów, czapek, dodatków i zwierzaków).
**Dostępny od:** Kliknięcie `+ Nowy Bohater` lub ikony edycji na kafelku.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Przełącznik `Styl bohatera` | Przełącza między oryginalnymi portretami Lili (`lili_head.png`), Laury (`laura_head.png`) a własnym awatarem SVG | `handleSelectPreset` (`AvatarCreatorModal.tsx`) | ✅ |
| Kafelki przedmiotów | Zmienia strój (`outfit_lili`, `outfit_laura` „Sweterek ze Słońcem” itd.), czapkę, okulary/gogle/szalik i zwierzaka także dla Lili i Laury | `setAvatar` (`AvatarCreatorModal.tsx`) | ✅ |
| `Zapisz Bohatera` | Tworzy lub aktualizuje `PlayerProfile` | `createProfile` / `updateProfile` (`storage.ts`) | ✅ |
**Dane:** czyta `AVATAR_ITEMS`, `public/avatars/lili_head.png` i `public/avatars/laura_head.png` / zapisuje `PlayerProfile`.

### 3.3. Duża Plansza Przygody 2.5D „Pop-up” (`AdventureBoardScreen.tsx`)
**Cel:** Główna nieliniowa plansza turowa (1200×860 px) z przesuwaną kamerą, osobnymi pionkami (w tym Lili i Laury), energią tury (`3⚡`), Grzybkami-Wiadomościami i wielokrotnymi wejściami do lokacji.
**Dostępny od:** Kliknięcie `Ruszamy na Misję!` w `ProfileSelectScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Przeciąganie mapy / `🎯 Wyśrodkuj` | Przesuwa widok palcem/myszką lub centruje z wyprzedzeniem na aktywnym pionku | `handlePointerMove` / `centerOnCoords` (`AdventureBoardScreen.tsx`) | ✅ |
| `3D Pop-up` / `Z góry` | Przełącza pochylenie planszy (32° vs 0°) i pionowy kontrobrót figurek | `setPerspective` (`AdventureBoardScreen.tsx`) | ✅ |
| Sąsiedni węzeł (`🕸️ Idź (1⚡)`) | Animuje spacer do połowy drogi i otwiera 5-pytaniową Pajęczynę pająka Gitgita | `handleMoveToNeighbor` (`AdventureBoardScreen.tsx`) | ✅ |
| `Wejdź do zadania` / `Zagraj ponownie (1⚡)` | Uruchamia `Mission1Stage1` (Rajd) lub `LocationChallengeModal` (pozostałe) | `handleEnterCurrentLocation` (`AdventureBoardScreen.tsx`) | 🟡 |
| `🍄 Zostaw Grzybek` / `🍄 Otwórz Grzybek` | Otwiera modal sadzenia lub odbioru grzybka na bieżącym polu | `PlantMushroomModal` / `OpenMushroomModal` (`AdventureBoardScreen.tsx`) | ✅ |
| `Podaj telefon → [Imię]` / `Odnów Energię` | Przekazuje turę następnemu graczowi, odnawia `3⚡` i pokazuje ekran przekazania | `handleEndTurn` (`AdventureBoardScreen.tsx`) | ✅ |
| `↺ Nowa wyprawa` | Resetuje pozycje i postęp pól na planszy (zachowując profile bohaterów) | `handleResetExpedition` (`AdventureBoardScreen.tsx`) | ✅ |
**Dane:** czyta/zapisuje `BoardSessionState` w `localStorage` (`druzyna_slow_board_v1`) oraz aktualizuje `PlayerProfile`.

### 3.4. Pajęczyna pająka Gitgita w drodze (`SpiderWebModal.tsx`)
**Cel:** Zasadzka pojawiająca się przy każdym przemarszu między lokacjami — wyświetla ilustrację `gitgit_web_scene.jpg` z wyczyszczonym środkiem sieci (w którym siedzi awatar gracza), 5 interaktywnych nici na promieniach oraz 5 pytań w 3 formatach (`choice`, `sentence`, `spelling`).
**Dostępny od:** Kliknięcie sąsiedniego pola na `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Scena pajęczyny pająka Gitgita | Wyświetla ilustrację `gitgit_web_scene.jpg`, podpis `🕷️ Pająk Gitgit`, 5 nici na promieniach sieci i awatara gracza schodzącego pod pustą sieć po 5. pytaniu | `SpiderWebModal` (`SpiderWebModal.tsx`) | ✅ |
| `Posłuchaj` / `Wolniej` | Odtwarza słowo/zdanie po angielsku przez TTS | `speakEnglish` (`audio.ts`) | ✅ |
| Karty odpowiedzi / Input + Kafelki liter | Sprawdza odpowiedź (wybór, luka w zdaniu lub pisownia z normalizacją), przy błędzie daje podpowiedź i dopisuje `wordId` do `reviewWords` | `QuestionSolver` / `handleCorrect` / `handleWrong` (`SpiderWebModal.tsx`) | ✅ |
| `🤝 Poproś kolegę o pomoc` | Odrzuca 2 błędne opcje lub odsłania 1. literę i bank liter | `handleFriendHelp` (`SpiderWebModal.tsx`) | ✅ |
| `Wycofaj się` | Cofa pionek na poprzednie pole bez utraty energii `⚡` | `onRetreat` (`SpiderWebModal.tsx`) | ✅ |
**Dane:** czyta `reviewWords`, `englishLevel` i `public/images/gitgit_web_scene.jpg`; dopisuje/usuwa `reviewWords` i dodaje `+5 ⭐` po przecięciu 5 nitek.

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
**Cel:** Mini-gra jazdy autem w 4 fazach (5 pytań o części auta → wybór auta → quiz o paliwo → jazda fizyczna → skrzynia skarbów / przejście dalej).
**Dostępny od:** Wejście na pole `Leśny Rajd` (`car_rally`) na `AdventureBoardScreen.tsx` lub w `Mission1Flow.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `Posłuchaj` / `Wolniej` | Czyta słowo po angielsku (`fuel_quiz` automatycznie, w `car_parts` widoczne po błędzie/odpowiedzi, żeby nie zdradzać zagadki) | `speakEnglish` (`audio.ts`) | ✅ |
| Opcje odpowiedzi (4 kafelki) | Sprawdza odpowiedź, wygasza/blokuje błędne kafelki (`eliminatedIndices`), blokuje podwójne kliknięcia (`isAdvancing`) i dopisuje słówko do `reviewWords` | `handleAnswer` (`Mission1Stage1.tsx`) | ✅ |
| Wybór auta (3 opcje) | Wybiera model auta (z opisem cechy `taglinePl` i własnymi statystykami fizyki) przed quizem o paliwo | `setSelectedCar` (`Mission1Stage1.tsx`) | ✅ |
| `Wróć na Planszę Przygody!` / `Idź do Etapu 2` | W trybie planszy zwraca ocenę `1–3 ⭐` i `🔑` do `AdventureBoardScreen`; w `Mission1Flow` uruchamia Etap 2 | `onCompleteSinglePlayer` / `onStageComplete` (`Mission1Stage1.tsx`) | ✅ |
**Dane:** czyta `CAR_PARTS_POOL`, `VOCABULARY_POOL`, `reviewWords` / zapisuje `stars`, `reviewWords`, `unlockedItems` w `localStorage`.

### 3.8. Mini-gra jazdy autem (`CarDriveGame.tsx`)
**Cel:** 2D fizyczna jazda samochodem po leśnym terenie (zbieranie gwiazdek, kanistrów paliwa, skoki z ramp, rozbijanie skrzyń i pokonywanie kolejnych okrążeń do mety dopóki starczy paliwa).
**Dostępny od:** Faza `drive` w `Mission1Stage1.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Silnik auta i zawieszenia | 3-punktowe zawieszenie trójkątowe, skok całego auta jednocześnie, 3 sylwetki aut z awatarem (lub portretem Lili/Laury + czapką) w kabinie, auto-prostowanie | `DriveScene.preload` / `createCar` / `handleAfterUpdate` (`CarDriveGame.tsx`) | ✅ |
| Teren i przeszkody | Gładki teren z wektorem normalnym i paralaksą, zsynchronizowane przeszkody fizyczne (`Matter.Image`): skrzynie, kłody/głazy, rampy z gwiazdkami, pasy Turbo, błoto, kanistry `+8s`, flaga METY z okrążeniami (`+5 ⭐`) | `DriveScene.buildLap` (`CarDriveGame.tsx`) | ✅ |
| Pasek postępu i HUD | Wyświetla numer okrążenia, pasek dystansu do mety (`%`), gwiazdki, paliwo, status `⚡ TURBO` i banery bonusowe | `CarDriveGame.tsx` | ✅ |
| `GAZ!` / `Cofnij` / `SKOK!` | Steruje autem w Phaser 4 + Matter.js (dotyk multi-touch `touch-none` i klawiatura `← → ↑ Spacja`) | `DriveScene.update` (`CarDriveGame.tsx`) | ✅ |
| `Zakończ turę` | Kończy przejazd przed czasem i przekazuje zebrane gwiazdki | `onFinishRef` (`CarDriveGame.tsx`) | ✅ |
**Dane:** czyta `car`, `playerAvatar`, `fuelPercent`, `physicsLevel` / zwraca `starsCollected`.

### 3.9. Etap 2 i Orkiestrator szybkiego testu (`Mission1Stage2Web.tsx` + `Mission1Flow.tsx`)
**Cel:** Samodzielny tryb szybkiego testu Pajęczyny pająka Gitgita (ratowanie przyjaciela lub zwierzaka na 5 nici + Skrzynia Skarbów).
**Dostępny od:** Przycisk `🕸️ Szybki test: Pajęczyna` na ekranie startowym.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Scena pajęczyny pająka Gitgita | Wyświetla ilustrację `gitgit_web_scene.jpg` (pusta sieć po ratunku), 5 nici na promieniach sieci, podpis `🕷️ Pająk Gitgit`, neutralne płciowo komunikaty oraz 4 kafelki odpowiedzi (`snap` / `rescue`) | `handleAnswer` (`Mission1Stage2Web.tsx`) | ✅ |
| Skrzynia Skarbów | Sumuje gwiazdki, losuje przedmiot awatara i wraca do `ProfileSelectScreen` | `handleStage2Complete` (`Mission1Flow.tsx`) | ✅ |
**Dane:** czyta `team`, `AVATAR_ITEMS`, `VOCABULARY_POOL`, `reviewWords`, `public/images/gitgit_web_scene.jpg` / zapisuje profil przez `onUpdateProfile`.
