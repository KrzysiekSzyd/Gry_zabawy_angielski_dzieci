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
| Plansza przygody 2.5D | React + CSS 3D `preserve-3d` + `rAF` / `touch-none` + SVG (`AdventureBoardScreen.tsx`) | ✅ |
| Fizyka i zręczność 2D | Phaser 4 + Matter.js (`CarDriveGame.tsx`, `BridgePhysicsCanvas.tsx`, `SnowballPhysicsCanvas.tsx`) + 5 mini-gier HTML5/rAF (`minigames/`, w tym `CastleMazeCanvas.tsx`) | ✅ |
| Lotnictwo 3D zza ogona | Three.js WebGL ładowane leniwie przez `React.lazy` (`FlightCanvas3D.tsx`, `AirportFlightGame.tsx`) | ✅ |
| Dźwięk i lektor | Web Speech API (TTS) + Web Audio API (SFX: klik, quiz, auto, pajęczyna, lot, woda, drewno, śnieg, brama) | 🟡 |
| Zapis i Dane | `localStorage` (profile, `wordStats`, stan planszy) + algorytm 60/20/20 (`wordMastery.ts`, `vocabulary.ts`) | ✅ |
| Hosting | GitHub Pages (`.github/workflows/deploy.yml`, PWA Workbox do 5 MB) | 🟡 |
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
├── App.tsx                         # Główny stan aplikacji, drużyna i nawigacja (profiles <-> board / mission1 / quick_castle)
├── main.tsx                        # Punkt wejścia React
├── index.css                       # Tailwind CSS v4 + style dotykowe i 3D Pop-up (`will-change: transform`)
├── types/game.ts                   # Typy (profile, WordMasteryStat, presety Lili/Laury, pytania, plansza, grzybki)
├── data/
│   ├── avatarItems.ts              # Stroje (Sweterek Lili, Sweterek ze Słońcem), czapki, dodatki, zwierzaki
│   ├── boardMap.ts                 # Definicja dużej planszy 2.5D (10 węzłów, ścieżki, dekoracje)
│   └── vocabulary.ts               # Części auta (7), 3 auta, 132 słowa Tiger & Friends 1–3, 32 zdania, generatory adaptacyjne
├── utils/
│   ├── audio.ts                    # Lektor angielski (Web Speech API) + SFX (Web Audio API, w tym `'gate'`)
│   ├── storage.ts                  # Zapis/odczyt profili (migracja wordStats z reviewWords) i sesji planszy w localStorage
│   └── wordMastery.ts              # Śledzenie opanowania słówek (recordWordAttempt) i algorytm doboru 60/20/20 (selectAdaptiveWords)
└── components/
    ├── AvatarView.tsx              # Warstwowy renderer awatara SVG + hybrydowe portrety Lili i Laury z przebieraniem
    ├── AvatarCreatorModal.tsx      # Kreator / edytor awatara (Lili vs Laura vs Własny Awatar) i poziomu angielskiego
    ├── ProfileSelectScreen.tsx     # Ekran startowy: drużyna (1–4), trudność, szybki test Pajęczyny i Labiryntu oraz 📖 Słowniczek
    ├── WordDictionaryModal.tsx     # Okno „Osobisty Słowniczek” (🟢 Znam / 🟠 Ćwiczę / 🔵 Nowe, filtry, błędy pisowni, TTS)
    ├── MiniGameErrorBoundary.tsx   # Zabezpieczenie ErrorBoundary dla mini-gier (przycisk powrotu na planszę/menu przy błędzie sceny)
    ├── AdventureBoardScreen.tsx    # Duża plansza 2.5D z płynnym rAF/zoom/pinch, paskiem „Idź obok:”, Grzybkami i leniwym dispatch mini-gier
    ├── SpiderWebModal.tsx          # 5-pytaniowa Pajęczyna Gitgita + współdzielony `QuestionSolver` (2-wierszowy formularz pisowni)
    ├── MushroomModal.tsx           # Sadzenie i otwieranie znikających Grzybków-Wiadomości
    ├── LocationChallengeModal.tsx  # Uniwersalny fallback quizowy dla węzłów bez dedykowanej mini-gry
    ├── Mission1Flow.tsx            # Orkiestrator Misji 1 (szybki test Pajęczyny / spięcie Etap 1 → Etap 2 → Skrzynia)
    ├── Mission1Stage1.tsx          # Przebieg turowy Leśnego Rajdu (części auta, wybór auta, paliwo, jazda)
    ├── Mission1Stage2Web.tsx       # Samodzielny Etap 2: Pajęczyna pająka Gitgita (ratowanie przyjaciela / zwierzaka)
    ├── CarDriveGame.tsx            # Mini-gra jazdy autem w Phaser 4 + Matter.js (portret Lili/Laury z czapką w kabinie)
    └── minigames/                  # 4 mini-gry przystankowe + 3 duże mini-gry kluczowe + finał Zamku Skarbów
        ├── types.ts                # Wspólne typy (`MiniGameResult` z `unlockedItem`, `StopoverMiniGameProps`)
        ├── RiverFishingGame.tsx    # 🌊 Brzeg Rzeki — „Łowienie Rybek”
        ├── OwlFlashlightGame.tsx   # 🦉 Polana Sowy — „Nocna Latarka”
        ├── PineBasketGame.tsx      # 🌲 Sosnowy Zakręt — „Leśny Koszyk”
        ├── MeadowButterfliesGame.tsx # 🌻 Słoneczna Łąka — „Motylkowe Pary”
        ├── FlightCanvas3D.tsx      # ✈️ Scena 3D lotu zza ogona w Three.js (Chmurne Lotnisko)
        ├── AirportFlightGame.tsx   # ✈️ Chmurne Lotnisko — wybór samolotu, 6 bramek 60/20/20, Brama Mety (lazy)
        ├── BridgePhysicsCanvas.tsx # 🌉 Konstruktor kratownicy i test przejazdu w Phaser 4 + Matter.js
        ├── BridgeBuilderGame.tsx   # 🌉 Most nad Rzeką — quiz materiałów + budowa + test przejazdu (lazy)
        ├── SnowballPhysicsCanvas.tsx # ❄️ Zimowa fizyka procy, wiatru i fortów w Phaser 4 + Matter.js
        ├── SnowballBattleGame.tsx  # ❄️ Śnieżne Wzgórze — „Bitwa na Śnieżki” 5 rund 60/20/20 (lazy)
        ├── castleMazeGenerator.ts  # 🏰 Generator idealnego labiryntu Zamku Skarbów (DFS + BFS + bramy + patrole)
        ├── CastleMazeCanvas.tsx    # 🏰 Scena Canvas 2D labiryntu (mgła pochodni, bramy, iskierka-kompas, D-pad)
        └── CastleMazeGame.tsx      # 🏰 Labirynt Zamku Skarbów — 3 Magiczne Bramy 60/20/20 i Wielka Skrzynia (lazy)
```

### 1.2. Model danych
| Kolekcja / tabela / plik | Zawartość | Kto czyta / pisze |
| :--- | :--- | :--- |
| `localStorage` (`druzyna_slow_profiles_v1`, `druzyna_slow_seeded_laura_v1`) | Lista `PlayerProfile`: `id`, `name`, `englishLevel`, `avatar`, `unlockedItems`, `stars`, `reviewWords`, `wordStats` (`Record<string, WordMasteryStat>` z `seen`, `correct`, `mistakes`, `spellingMistakes`, `streak`, `mastery`, `lastSeenAt`), `missionsCompleted` | `src/utils/storage.ts` (czyta/pisze i migruje stare `reviewWords` do `wordStats`) + `src/utils/wordMastery.ts` |
| `localStorage` (`druzyna_slow_board_v1`) | `BoardSessionState`: pozycje pionków graczy, aktywna tura, `energyLeft`, gwiazdki/wizyty/klucze na lokacjach, aktywne `mushrooms` | `src/utils/storage.ts`, `AdventureBoardScreen.tsx` |
| `src/data/boardMap.ts` | `BOARD_NODES` (10 lokacji), `BOARD_EDGES`, `BOARD_DECORATIONS`, `DEFAULT_TURN_ENERGY` (`3`), `KEYS_REQUIRED_FOR_CASTLE` (`3`) | `AdventureBoardScreen.tsx`, `App.tsx` (czyta) |
| `src/data/vocabulary.ts` | `CAR_PARTS_POOL` (7), `VOCABULARY_POOL` (132), `ALL_DICTIONARY_WORDS` (139), `SENTENCE_QUESTIONS_POOL` (32), `CATEGORY_LABELS_PL`, `MUSHROOM_PRESETS`, `CAR_OPTIONS`, generatory 60/20/20 i `selectMiniGameWords` | Wszystkie quizy, Pajęczyna, `WordDictionaryModal.tsx` i mini-gry w `minigames/` |
| `src/data/avatarItems.ts` | Lista `AVATAR_ITEMS` (startery m.in. `outfit_lili`, `outfit_laura` „Sweterek ze Słońcem” i 11 nagród ze skrzyń) | `AvatarView.tsx`, `AvatarCreatorModal.tsx`, `LocationChallengeModal.tsx`, `AirportFlightGame.tsx`, `BridgeBuilderGame.tsx`, `SnowballBattleGame.tsx`, `CastleMazeGame.tsx`, `Mission1Flow.tsx`, `Mission1Stage1.tsx`, `Mission1Stage2Web.tsx` |

---

## 2. Nawigacja główna / przepływ

| Element / widok | Prowadzi do | Dostępny od | Status |
| :--- | :--- | :--- | :--- |
| `ProfileSelectScreen` | `AvatarCreatorModal`, `WordDictionaryModal`, `AdventureBoardScreen`, `Mission1Flow` (`stage2`) lub `CastleMazeGame` (`quick_castle`) | Start aplikacji | ✅ |
| `AdventureBoardScreen` | `SpiderWebModal` (w drodze) → `Mission1Stage1` (Rajd), 4 mini-gry przystankowe (`minigames/`), 4 leniwe mini-gry (`AirportFlightGame`, `BridgeBuilderGame`, `SnowballBattleGame`, `CastleMazeGame`), `WordDictionaryModal`, `PlantMushroomModal`, `OpenMushroomModal` | Po wybraniu min. 1 gracza (`Ruszamy na Misję!`) | ✅ |
| `Mission1Flow` | Przepływ `stage1` (`Mission1Stage1`) → `stage2` (`Mission1Stage2Web`) → `chest_reward` → powrót do `ProfileSelectScreen` | Kliknięcie `🕸️ Szybki test: Pajęczyna` | ✅ |

---

## 3. Ekrany / Moduły

### 3.1. Ekran wyboru drużyny (`ProfileSelectScreen.tsx`)
**Cel:** Wybór 1–4 zapisanych bohaterów na wspólną wyprawę, wgląd w postępy słownictwa, ustawienie trudności fizyki i dźwięku.
**Dostępny od:** Ekran startowy (`App.tsx`).
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Kafelek bohatera | Dodaje/usuwa gracza z drużyny (max 4) i pokazuje licznik `📖 Znam: X • Ćwiczę: Y` | `handleToggleSelect` (`App.tsx`) / `getPlayerDictionarySummary` (`wordMastery.ts`) | ✅ |
| Ikona książki (`📖`) | Otwiera `WordDictionaryModal` ze słownikiem tego bohatera | `setDictionaryProfile` (`ProfileSelectScreen.tsx`) | ✅ |
| `+ Nowy Bohater` / ikona ołówka | Otwiera kreator lub edycję awatara | `AvatarCreatorModal` (`ProfileSelectScreen.tsx`) | ✅ |
| Przycisk trudności fizyki | Ustawia `physicsLevel` (1–3) | `onChangePhysicsLevel` (`ProfileSelectScreen.tsx`) | ✅ |
| Przycisk dźwięku (🔊/🔇) | Wycisza lub włącza TTS i SFX | `handleToggleMute` (`App.tsx` / `audio.ts`) | 🟡 |
| `🕸️ Szybki test: Pajęczyna` | Uruchamia od razu Etap 2 Misji 1 w celach szybkiego testu | `onQuickTestWeb` (`App.tsx`) | ✅ |
| `🏰 Szybki test: Labirynt` | Uruchamia od razu `CastleMazeGame` (`quick_castle`) bez zbierania 3 Kluczy | `onQuickTestCastle` (`App.tsx`) | ✅ |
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
**Cel:** Główna nieliniowa plansza turowa (1200×860 px) zoptymalizowana pod telefon (płynny gest dotykowy `touch-none` + `rAF`, auto-skala `0.62`, zoom, pasek sąsiednich pól), osobnymi pionkami, energią tury (`3⚡`), Grzybkami i wielokrotnym wejściem.
**Dostępny od:** Kliknięcie `Ruszamy na Misję!` w `ProfileSelectScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Przeciąganie / szczypanie mapy (`touch-none`) | Przesuwa mapę bezpośrednio w `requestAnimationFrame` (`will-change: transform`) z bezwładnością i obsługą 2-palcowego pinch-to-zoom; odroczone `setPointerCapture` po przekroczeniu 8 px | `handlePointerDown` / `handlePointerMove` / `endPointerInteraction` (`AdventureBoardScreen.tsx`) | ✅ |
| Pasek zoomu (`−` / `+` / `Cała mapa` / `🧭`) | Skokowo przybliża/oddala, przełącza widok całej mapy lub centruje na aktywnym pionku | `handleStepZoom` / `handleToggleFullMap` / `centerOnCoords` (`AdventureBoardScreen.tsx`) | ✅ |
| `3D Pop-up` / `Z góry` | Przełącza pochylenie planszy (22° na telefonie / 32° na desktopie vs 0°) i pionowy kontrobrót figurek | `setPerspective` (`AdventureBoardScreen.tsx`) | ✅ |
| `📖 Słowniczek` (w nagłówku) | Otwiera `WordDictionaryModal` dla aktualnego gracza | `setDictionaryOpen` (`AdventureBoardScreen.tsx`) | ✅ |
| Pasek `Idź obok:` pod mapą + węzły na planszy | Pozwala jednym dotknięciem przejść na dowolne sąsiednie pole bez przewijania mapy (animacja spaceru → Pajęczyna Gitgita) | `handleMoveToNeighbor` (`AdventureBoardScreen.tsx`) | ✅ |
| `🚗 Jedź na Leśny Rajd` / `Zagraj w mini-grę` / `Startuj samolotem` / `Zbuduj most` / `Bitwa na śnieżki` / `🏰 Wejdź do Labiryntu` | Uruchamia `Mission1Stage1` (Rajd w `MiniGameErrorBoundary`), 4 mini-gry przystankowe, lub 4 leniwe mini-gry (`AirportFlightGame`, `BridgeBuilderGame`, `SnowballBattleGame`, `CastleMazeGame`) | `handleEnterCurrentLocation` (`AdventureBoardScreen.tsx`) | ✅ |
| `🍄 Zostaw Grzybek` / `🍄 Otwórz Grzybek` | Otwiera modal sadzenia lub odbioru grzybka na bieżącym polu | `PlantMushroomModal` / `OpenMushroomModal` (`AdventureBoardScreen.tsx`) | ✅ |
| `Podaj telefon → [Imię]` / `Odnów Energię` | Przekazuje turę następnemu graczowi, odnawia `3⚡` i pokazuje ekran przekazania | `handleEndTurn` (`AdventureBoardScreen.tsx`) | ✅ |
| `↺ Nowa wyprawa` | Resetuje pozycje i postęp pól na planszy (zachowując gwiazdki i słowniczek bohaterów) | `handleResetExpedition` (`AdventureBoardScreen.tsx`) | ✅ |
**Dane:** czyta/zapisuje `BoardSessionState` w `localStorage` (`druzyna_slow_board_v1`) oraz aktualizuje `PlayerProfile`.

### 3.4. Pajęczyna pająka Gitgita w drodze (`SpiderWebModal.tsx`)
**Cel:** Zasadzka przy każdym przemarszu między lokacjami — wyświetla ilustrację `gitgit_web_scene.jpg` z wyczyszczonym środkiem sieci, 5 nici oraz 5 pytań w 3 formatach dobieranych w proporcji 60/20/20.
**Dostępny od:** Kliknięcie sąsiedniego pola na `AdventureBoardScreen.tsx` lub w pasku `Idź obok:`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Scena pajęczyny pająka Gitgita | Wyświetla ilustrację `gitgit_web_scene.jpg`, podpis `🕷️ Pająk Gitgit`, 5 nici na promieniach sieci i awatara gracza schodzącego pod pustą sieć po 5. pytaniu | `SpiderWebModal` (`SpiderWebModal.tsx`) | ✅ |
| `Posłuchaj` / `Wolniej` | Odtwarza słowo/zdanie po angielsku przez TTS | `speakEnglish` (`audio.ts`) | ✅ |
| Formularz pisowni (`QuestionSolver`) | Na telefonie i desktopie rozbity na 2 wiersze: wiersz 1 `<input min-w-0 flex-1 enterKeyHint="done">` + przycisk `⌫`, wiersz 2 pełnoszerokościowy przycisk `✅ Sprawdź odpowiedź` + opcjonalne kafelki liter | `QuestionSolver` (`SpiderWebModal.tsx`) | ✅ |
| Obsługa odpowiedzi (`handleCorrect` / `handleWrong`) | Zapisuje postęp słowa przez `recordWordAttempt` (błąd pisowni obniża `mastery` mocniej i podbija `spellingMistakes`) oraz synchronizuje `reviewWords` | `recordWordAttempt` (`wordMastery.ts`) | ✅ |
| `🤝 Poproś kolegę o pomoc` | Odrzuca 2 błędne opcje lub odsłania 1. literę i bank liter | `handleFriendHelp` (`SpiderWebModal.tsx`) | ✅ |
| `Wycofaj się` | Cofa pionek na poprzednie pole bez utraty energii `⚡` | `onRetreat` (`SpiderWebModal.tsx`) | ✅ |
**Dane:** czyta `wordStats`, `reviewWords`, `englishLevel` i `gitgit_web_scene.jpg`; zapisuje `wordStats`, `reviewWords` i `+5 ⭐`.

### 3.5. Grzybki-Wiadomości (`MushroomModal.tsx`)
**Cel:** Pozostawianie wiadomości-niespodzianek na planszy (`PlantMushroomModal`), które znikają z mapy po odczytaniu przez innego gracza (`OpenMushroomModal`).
**Dostępny od:** Przyciski grzybka na `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Lista presetów (`MUSHROOM_PRESETS`) + dopisek | Odtwarza wybrany zwrot po angielsku i sadzi grzybek na polu (`0⚡`, raz na turę) | `PlantMushroomModal` (`MushroomModal.tsx`) | ✅ |
| `Super! (+1 ⭐) — Grzybek znika` | Czyta wiadomość z lektorem, przyznaje `+1 ⭐` i usuwa grzybek z sesji | `OpenMushroomModal` (`MushroomModal.tsx`) | ✅ |
**Dane:** zapisuje/usuwa rekordy `MushroomMessage` w `BoardSessionState`.

### 3.6. Fallback wyzwań tekstowych (`LocationChallengeModal.tsx`)
**Cel:** Uniwersalny modal 4 zadań tekstowych (zastąpiony w *Zamku Skarbów* przez `CastleMazeGame` w sekcji `3.15`, zachowany jako awaryjny fallback dla innych/nowych węzłów).
**Dostępny od:** Gdy węzeł nie znajduje się w `STOPOVER_GAME_IDS` ani `LAZY_MINIGAME_IDS` w `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `QuestionSolver` (4 zadania) | Sprawdza wiedzę, zapisuje statystyki przez `recordWordAttempt` i liczy ocenę mistrzostwa (`1–3 ⭐`) | `handleCorrect` / `handleWrong` (`LocationChallengeModal.tsx`) | ✅ |
| Podsumowanie nagrody | Przyznaje gwiazdki i opcjonalny przedmiot awatara | `onComplete` (`LocationChallengeModal.tsx`) | ✅ |
**Dane:** czyta `wordStats`, `reviewWords` i `AVATAR_ITEMS` / zapisuje `stars`, `wordStats`, `missionsCompleted`, `unlockedItems`.

### 3.7. Leśny Rajd (`Mission1Stage1.tsx`)
**Cel:** Mini-gra jazdy autem w 4 fazach (5 pytań o części auta → wybór auta → quiz o paliwo 60/20/20 → jazda fizyczna → skrzynia skarbów / przejście dalej).
**Dostępny od:** Wejście na pole `Leśny Rajd` (`car_rally`) na `AdventureBoardScreen.tsx` lub w `Mission1Flow.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `Posłuchaj` / `Wolniej` | Czyta słowo po angielsku (`fuel_quiz` automatycznie, w `car_parts` widoczne po błędzie/odpowiedzi) | `speakEnglish` (`audio.ts`) | ✅ |
| Opcje odpowiedzi (4 kafelki) | Sprawdza odpowiedź, wygasza błędne kafelki (`eliminatedIndices`), blokuje podwójne kliknięcia i zapisuje postęp w `wordStats` | `handleAnswer` (`Mission1Stage1.tsx`) | ✅ |
| Wybór auta (3 opcje) | Wybiera model auta przed quizem o paliwo | `setSelectedCar` (`Mission1Stage1.tsx`) | ✅ |
| `Wróć na Planszę Przygody!` / `Idź do Etapu 2` | Zwraca ocenę `1–3 ⭐` i `🔑` na planszę lub przechodzi do Etapu 2 w `Mission1Flow` | `onCompleteSinglePlayer` / `onStageComplete` (`Mission1Stage1.tsx`) | ✅ |
**Dane:** czyta `CAR_PARTS_POOL`, `VOCABULARY_POOL`, `wordStats` / zapisuje `stars`, `wordStats`, `reviewWords`, `unlockedItems`.

### 3.8. Mini-gra jazdy autem (`CarDriveGame.tsx`)
**Cel:** 2D fizyczna jazda samochodem po leśnym terenie (zbieranie gwiazdek, kanistrów paliwa, skoki z ramp, rozbijanie skrzyń i pokonywanie kolejnych okrążeń do mety dopóki starczy paliwa).
**Dostępny od:** Faza `drive` w `Mission1Stage1.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Silnik auta i zawieszenia | 3-punktowe zawieszenie trójkątowe, skok całego auta jednocześnie, 3 sylwetki aut z awatarem (lub portretem Lili/Laury + czapką) w kabinie, auto-prostowanie | `DriveScene.preload` / `createCar` / `handleAfterUpdate` (`CarDriveGame.tsx`) | ✅ |
| Teren i przeszkody | Gładki teren z wektorem normalnym i paralaksą, zsynchronizowane przeszkody fizyczne (`Matter.Image`): skrzynie, kłody/głazy, rampy z gwiazdkami, pasy Turbo, błoto, kanistry `+8s`, flaga METY z okrążeniami (`+5 ⭐`) | `DriveScene.buildLap` (`CarDriveGame.tsx`) | ✅ |
| `GAZ!` / `Cofnij` / `SKOK!` | Steruje autem w Phaser 4 + Matter.js (dotyk multi-touch `touch-none` i klawiatura `← → ↑ Spacja`) | `DriveScene.update` (`CarDriveGame.tsx`) | ✅ |
| `Zakończ turę` | Kończy przejazd przed czasem i przekazuje zebrane gwiazdki | `onFinishRef` (`CarDriveGame.tsx`) | ✅ |
**Dane:** czyta `car`, `playerAvatar`, `fuelPercent`, `physicsLevel` / zwraca `starsCollected`.

### 3.9. Etap 2 i Orkiestrator szybkiego testu (`Mission1Stage2Web.tsx` + `Mission1Flow.tsx`)
**Cel:** Samodzielny tryb szybkiego testu Pajęczyny pająka Gitgita (ratowanie przyjaciela lub zwierzaka na 5 nici + Skrzynia Skarbów).
**Dostępny od:** Przycisk `🕸️ Szybki test: Pajęczyna` na ekranie startowym.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Scena pajęczyny pająka Gitgita | Wyświetla ilustrację `gitgit_web_scene.jpg` (pusta sieć po ratunku), 5 nici, 4 kafelki odpowiedzi i aktualizuje `wordStats` | `handleAnswer` (`Mission1Stage2Web.tsx`) | ✅ |
| Skrzynia Skarbów | Sumuje gwiazdki, losuje przedmiot awatara i wraca do `ProfileSelectScreen` | `handleStage2Complete` (`Mission1Flow.tsx`) | ✅ |
**Dane:** czyta `team`, `AVATAR_ITEMS`, `VOCABULARY_POOL`, `wordStats`, `gitgit_web_scene.jpg` / zapisuje profil przez `onUpdateProfile`.

### 3.10. Mini-gry pól przystankowych (`src/components/minigames/`)
**Cel:** 4 krótkie (45–60 s) dotykowe mini-gry zręcznościowo-językowe dla pól pośrednich planszy 2.5D, dobierające słowa wg 60/20/20 (`selectMiniGameWords`) i zapisujące postępy w `wordStats`.
**Dostępny od:** Przycisk `Zagraj w mini-grę (1⚡)` po wejściu na jedno z 4 pól w `AdventureBoardScreen.tsx`.
| Pole mapy | Mini-gra i mechanika | Plik | Status |
| :--- | :--- | :--- | :--- |
| 🌊 **Brzeg Rzeki** (`river_bend`) | **Łowienie Rybek:** zarzuć wędkę na przepływające po rzece bąbelki ze słówkami z lektorem; omijaj stare buty `🥾` (5 rund, prędkość zależna od `physicsLevel`) | `RiverFishingGame.tsx` | ✅ |
| 🦉 **Polana Sowy** (`owl_crossroad`) | **Nocna Latarka:** przesuwaj palcem świetlny stożek w ciemnym lesie, podświetlaj ukryte zwierzaki/przedmioty i klikaj właściwy ze słuchu + przycisk `Napis` (5 rund) | `OwlFlashlightGame.tsx` | ✅ |
| 🌲 **Sosnowy Zakręt** (`pine_trail`) | **Leśny Koszyk:** przesuwaj koszyk palcem, przyciskami `W lewo`/`W prawo` lub strzałkami, żeby łapać spadające właściwe słówka i unikać szyszek `🌰` (5 rund) | `PineBasketGame.tsx` | ✅ |
| 🌻 **Słoneczna Łąka** (`sunny_meadow`) | **Motylkowe Pary:** łącz motylki (obrazki) z kwiatkami (angielskimi nazwami z lektorem) w 2 falach po 3 pary (6 par łącznie) | `MeadowButterfliesGame.tsx` | ✅ |
**Dane:** czyta `VOCABULARY_POOL`, `player.wordStats`, `physicsLevel` / aktualizuje `wordStats`, `stars`, `missionsCompleted` i zwraca `masteryStars` (1–3 ⭐) na planszę.

### 3.11. Osobisty Słowniczek gracza (`WordDictionaryModal.tsx`)
**Cel:** Przejrzysty podgląd słówek użytych przez konkretnego gracza, poziomu znajomości (`0–100%`), liczby błędów (w tym pisowni) i odsłuchu wymowy.
**Dostępny od:** Ikona `📖` na kafelku gracza (`ProfileSelectScreen.tsx`) lub przycisk `📖 Słowniczek` w nagłówku planszy (`AdventureBoardScreen.tsx`).
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Karty podsumowania (`🟢 Znam świetnie` / `🟠 Ćwiczę` / `🔵 Do odkrycia`) | Pokazują liczbę słów w każdym koszyku i filtrują listę po kliknięciu | `getPlayerDictionarySummary` (`wordMastery.ts`) | ✅ |
| Zakładki (`Użyte` / `Znam` / `Ćwiczę` / `Nowe`) + filtr kategorii | Filtrują listę 139 słówek według stanu nauki i działu tematycznego | `WordDictionaryModal` (`WordDictionaryModal.tsx`) | ✅ |
| Pasek opanowania + odznaki błędów + przycisk `🔊` | Wyświetla `%` opanowania, skuteczność `✓`, licznik `Błędy: X` / `⌨️ Pisownia: Y` i odtwarza angielskie słowo głosem | `speakEnglish` (`audio.ts`) | ✅ |
**Dane:** czyta `PlayerProfile.wordStats` i `ALL_DICTIONARY_WORDS` (`vocabulary.ts`).

### 3.12. Chmurne Lotnisko — Lot 3D zza ogona (`AirportFlightGame.tsx` + `FlightCanvas3D.tsx`)
**Cel:** Zręcznościowa mini-gra lotnicza 3D w silniku **Three.js** (ładowana leniwie przez `React.lazy`), łącząca przelot samolotem z perspektywy zza ogona z doborem słówek 60/20/20 i zdobyciem Klucza 🔑.
**Dostępny od:** Kliknięcie `✈️ Startuj samolotem (1⚡)` na polu `airport` w `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Wybór samolotu (3 modele) + `🛫 Startuj w chmury!` | Wybiera malowanie samolotu (`PLANE_OPTIONS`) i uruchamia scenę 3D | `AirportFlightGame` (`AirportFlightGame.tsx`) | ✅ |
| Scena lotu 3D (`WebGLRenderer`, chmury, wyspy, samolot ze śmigłem i portretem pilota) | Przesuwa świat i 3 bramki ze słówkami (`TorusGeometry` + karty Canvas 2D), gwiazdki ⭐, balony i chmury burzowe ⚡; po 6/6 bramek wysyła Tęczową Bramę Mety | `FlightCanvas3D` (`FlightCanvas3D.tsx`) | ✅ |
| Sterowanie dotykowe / `⬅️ ⬆️ ⬇️ ➡️` / strzałki / WASD | Prowadzi samolot w korytarzu 3D z przechyleniami skrzydeł (`roll`/`pitch`) | `updatePointerTarget` / `keysRef` (`FlightCanvas3D.tsx`) | ✅ |
| `Posłuchaj` / `Wolniej` / `Podpowiedź` / `Pauza` | Odtwarza szukane słowo głosem, odsłania polski podpis na kartach bramek lub pauzuje lot | `speakEnglish` (`audio.ts`) | ✅ |
| Obsługa bramek (`handleGatePass` / `handleGateMissedAll`) | Zapisuje postęp słowa (`recordWordAttempt`), wykreśla błędne bramki do ponownego nalotu, a na koniec przyznaje gwiazdki, Klucz 🔑 i nagrodę awatara | `finishFlight` (`AirportFlightGame.tsx`) | ✅ |
**Dane:** czyta `player.wordStats`, `physicsLevel`, `AVATAR_ITEMS`, portret Lili/Laury / zapisuje `wordStats`, `stars`, `missionsCompleted`, `unlockedItems` i `keyCollected`.

### 3.13. Most nad Rzeką (`BridgeBuilderGame.tsx` + `BridgePhysicsCanvas.tsx`)
**Cel:** Fizyczna mini-gra konstrukcyjna w **Phaser 4 + Matter.js** (ładowana leniwie), w której dziecko najpierw zdobywa dodatkowe deski i wsporniki w angielskim quizie, a potem buduje kratownicowy most i testuje przejazd autka.
**Dostępny od:** Kliknięcie `🌉 Zbuduj most (1⚡)` na polu `bridge` w `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Quiz materiałów (4 pytania 60/20/20) | Zwiększa budżet materiałów (start `8🪵 + 12🔩`, za dobrą odpowiedź za 1. razem `+1🪵 +2🔩`) i zapisuje `wordStats` | `handleAnswer` (`BridgeBuilderGame.tsx`) | ✅ |
| Narzędzia budowy (`🪵 Droga` / `🔩 Wspornik` / `🗑️ Gumka` / `💡 Podpowiedź` / `↺ Wyczyść`) | Pozwalają łączyć węzły siatki kratownicy dotykiem/myszą i podglądać sprawdzoną kratownicę Warrena | `BridgeScene` (`BridgePhysicsCanvas.tsx`) | ✅ |
| `🚗 TESTUJ MOST!` / `🔧 Popraw most` | Tworzy fizyczne piny, deski i auto z zawieszeniem (z filtrowaniem kolizji, naprężeniami na żywo i zrywaniem przeciążonych więzów dla `physicsLevel >= 2`); po wpadnięciu do wody pozwala poprawić istniejącą konstrukcję | `startPhysicsTest` (`BridgePhysicsCanvas.tsx`) | ✅ |
| Podsumowanie przejazdu | Przyznaje `1–3 ⭐` mistrzostwa, gwiazdki, Klucz Mostu 🔑 i nagrodę awatara | `handleCrossSuccess` (`BridgeBuilderGame.tsx`) | ✅ |
**Dane:** czyta `VOCABULARY_POOL`, `player.wordStats`, `physicsLevel`, `AVATAR_ITEMS` / zapisuje `wordStats`, `stars`, `missionsCompleted`, `unlockedItems` i `keyCollected`.

### 3.14. Śnieżne Wzgórze — Bitwa na Śnieżki (`SnowballBattleGame.tsx` + `SnowballPhysicsCanvas.tsx`)
**Cel:** Zimowa mini-gra zręcznościowo-fizyczna w **Phaser 4 + Matter.js** (ładowana leniwie): strzelanie śnieżkami z procy z uwzględnieniem wiatru, burzenie fortów ze śniegu i lodu oraz trafianie bałwanków ze słówkami z puli 60/20/20.
**Dostępny od:** Kliknięcie `❄️ Bitwa na śnieżki (1⚡)` na polu `snowballs` w `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Zimowa scena 5 fortów + proca z parabolą (`SnowballPhysicsCanvas`) | Przeciąganie palcem/myszą rysuje kropkowaną trajektorię z wiatrem (`physicsLevel` 1–3) i wystrzeliwuje śnieżkę burzącą bloki śniegu/lodu oraz bałwanki | `SnowballScene` (`SnowballPhysicsCanvas.tsx`) | ✅ |
| `Posłuchaj` / `Wolniej` / `Podpowiedź` | Czyta słowo po angielsku i opcjonalnie pokazuje polskie podpisy pod emotkami bałwanków | `SnowballBattleGame` (`SnowballBattleGame.tsx`) | ✅ |
| `❄️ Ulep 3 nowe śnieżki!` | Odnawia amunicję bez utraty postępu rundy, gdy skończą się 4 śnieżki | `SnowballBattleGame.tsx` | ✅ |
| Obsługa trafień (`handleTargetHit`) | Zapisuje wynik w `wordStats`, po 5 rundach przyznaje `1–3 ⭐`, gwiazdki, Klucz Śnieżnego Wzgórza 🔑 i nagrodę awatara | `handleTargetHit` (`SnowballBattleGame.tsx`) | ✅ |
**Dane:** czyta `VOCABULARY_POOL`, `player.wordStats`, `physicsLevel`, `AVATAR_ITEMS` / zapisuje `wordStats`, `stars`, `missionsCompleted`, `unlockedItems` i `keyCollected`.

### 3.15. Zamek Skarbów — Labirynt Zamku Skarbów (`CastleMazeGame.tsx` + `CastleMazeCanvas.tsx` + `castleMazeGenerator.ts`)
**Cel:** Finałowa mini-gra Zamku Skarbów (ładowana leniwie przez `React.lazy`): losowy labirynt 2D zależny od `physicsLevel` (`7×5`, `9×7`, `11×8`), w którym dziecko prowadzi awatara przez 3 Magiczne Bramy ze zadaniami z angielskiego (60/20/20 + lektor), zbiera ukryte gwiazdki i otwiera *Wielką Skrzynię Skarbów* w Sali Tronowej.
**Dostępny od:** Kliknięcie `🏰 Wejdź do Labiryntu (1⚡)` na polu `castle` w `AdventureBoardScreen.tsx` (po zebraniu 3 Kluczy) lub `🏰 Szybki test: Labirynt` w `ProfileSelectScreen.tsx` (`quick_castle`).
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Generator labiryntu (`generateCastleMaze`, `findMazePath`) | Tworzy spójny labirynt (Recursive Backtracker + BFS) z Salą Tronową, 3 Magicznymi Bramami na głównej ścieżce, gwiazdkami `⭐`, pochodniami i do 2 patroli (`👻`, `🐉`) na `physicsLevel === 3` | `castleMazeGenerator.ts` | ✅ |
| Scena 2D labiryntu + D-pad (`CastleMazeCanvas`) | Obsługuje ruch palcem, dużym D-padem `⬆️ ⬅️ ⬇️ ➡️` i klawiaturą (`Arrow*`/`WASD`, wyłączoną w `INPUT`), światło pochodni / mgłę wojny (`physicsLevel >= 2`) oraz cząsteczki iskier | `CastleMazeCanvas` (`CastleMazeCanvas.tsx`) | ✅ |
| `✨ Podpowiedź drogi` | Uruchamia na 4.5 s złotą iskierkę-kompas wskazującą najkrótszą ścieżkę BFS do kolejnej zamkniętej bramy lub Skrzyni | `compassTrigger` (`CastleMazeGame.tsx` / `CastleMazeCanvas.tsx`) | ✅ |
| Modal Magicznej Bramy + `Cofnij się do korytarza` | Otwiera `QuestionSolver` (wybór/zdanie/pisownia) z lektorem, dźwiękiem `'gate'`, eliminacją błędnych opcji lub podpowiedzią liter, albo pozwala cofnąć się przed bramę | `handleGateCorrect` / `handleGateWrong` / `handleRetreatFromGate` (`CastleMazeGame.tsx`) | ✅ |
| Finał Wielkiej Skrzyni + `🔄 Nowy labirynt` | Przyznaje `1–3 ⭐` mistrzostwa, gwiazdki (`10 + zebrane ⭐ + bonus`), gwarantowany przedmiot awatara (lub `+4 ⭐`), a w `isQuickTest` pozwala wylosować nowy labirynt | `handleReachGoal` / `handleRestartNewMaze` (`CastleMazeGame.tsx`) | ✅ |
**Dane:** czyta `VOCABULARY_POOL`, `SENTENCE_QUESTIONS_POOL`, `player.wordStats`, `physicsLevel`, `AVATAR_ITEMS` / zapisuje `wordStats`, `stars`, `missionsCompleted`, `unlockedItems`.
