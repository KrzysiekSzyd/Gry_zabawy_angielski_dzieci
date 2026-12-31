# main.md — Główna logika programu Gry_zabawy_angielski_dzieci

> **Jedno źródło prawdy o tym, JAK działa aplikacja.**
> Każdy ekran/moduł opisany jest według tego samego szablonu: cel → kiedy dostępny → elementy i przyciski (z nazwą funkcji i pliku) → dane (co czyta/zapisuje) → status.
> AI aktualizuje ten plik przy każdej zmianie w kodzie dotyczącej ekranów, przycisków, funkcji lub danych.

Legenda statusów: `✅ działa` · `🟡 w trakcie / do weryfikacji` · `🔴 błąd` · `⚪ zaplanowane` · `💡 pomysł`

---

## 1. Architektura w skrócie

| Warstwa | Technologia | Status |
| :--- | :--- | :--- |
| Interfejs i awatar | React + TypeScript + Vite 8 + Tailwind CSS (PWA z ikonami PNG i `PwaUpdateBanner`) | ✅ |
| Plansza przygody 2.5D | React (ładowana leniwie `React.lazy`) + CSS 3D `preserve-3d` + `rAF` / `touch-none` + SVG (`AdventureBoardScreen.tsx`) | ✅ |
| Fizyka i zręczność 2D | Phaser 4 + Matter.js (`vendor-phaser`, ładowane leniwie w `CarDriveGame.tsx`, `BridgePhysicsCanvas.tsx`, `SnowballPhysicsCanvas.tsx`) + 5 mini-gier HTML5/rAF (`minigames/`, współdzielone `shared/`) | ✅ |
| Lotnictwo 3D zza ogona | Three.js WebGL (`vendor-three`, ładowane leniwie przez `React.lazy` w `FlightCanvas3D.tsx`, `AirportFlightGame.tsx`) | ✅ |
| Dźwięk i lektor | Web Speech API (TTS z cache głosów `voiceschanged`, opóźnieniem 45 ms po `cancel()`, `resume()` i `useVoiceAvailability.ts`) + Web Audio API (SFX: klik, quiz, auto, pajęczyna, lot, woda, drewno, śnieg, brama) | ✅ |
| Zapis i Dane | `localStorage` (profile, `wordStats`, ustawienia aplikacji `druzyna_slow_settings_v1`, stan planszy), eksport/import kopii `.json` (`ProfileBackupModal.tsx`) + algorytm 60/20/20 (`wordMastery.ts`, `vocabulary.ts`) | ✅ |
| Hosting | GitHub Pages (`.github/workflows/deploy.yml` z bramką `npm test`, PWA Workbox `cleanupOutdatedCaches`/`clientsClaim`/`skipWaiting`) | 🟡 |
| Testy jednostkowe | Vitest (`vitest.config.ts`, `npm test` — 30 testów w 7 plikach: słownik, `60/20/20`, `shuffle`, `avatarShop`, `useSafeTimeouts`, `storage` i labirynt) | ✅ |
| Multiplayer (etap 2) | Colyseus / Supabase Realtime | 💡 |

### 1.1. Struktura folderów kodu
```text
public/
├── icon.svg                        # Ikona wektorowa PWA
├── pwa-192.png                     # Ikona rastrowa Android/PWA 192×192
├── pwa-512.png                     # Ikona rastrowa Android/PWA 512×512
├── pwa-512-maskable.png            # Ikona maskable Android/PWA 512×512
├── apple-touch-icon.png            # Ikona iOS Safari 180×180
├── avatars/
│   ├── koniczynka_head.png         # Wycięty portret (głowa i pomarańczowe spinki) postaci Koniczynki na przezroczystym tle
│   ├── kotek_head.png              # Wycięty portret (głowa z kocimi uszkami i kucykami) postaci Kotka na przezroczystym tle
│   ├── laura_head.png              # Wycięty portret (głowa i koczek) postaci Laury na przezroczystym tle
│   └── lili_head.png               # Wycięty portret (głowa i włosy) postaci Lili na przezroczystym tle
└── images/
    └── gitgit_web_scene.jpg        # Ilustracja leśnej pajęczyny z pająkiem Gitgitem (wyczyszczony środek sieci)
vite.config.ts                      # Konfiguracja Vite 8 + Rolldown `codeSplitting.groups` (`vendor-phaser`, `vendor-three`, `vendor-react`) + Workbox PWA
vitest.config.ts                    # Konfiguracja testów jednostkowych Vitest (environment: node)
src/
├── App.tsx                         # Główny stan aplikacji, `React.lazy` (Plansza, Misja 1, Zamek), eksport/import profili, trwałe ustawienia i `PwaUpdateBanner`
├── main.tsx                        # Punkt wejścia React
├── vite-env.d.ts                   # Typy Vite + `vite-plugin-pwa/react`
├── index.css                       # Tailwind CSS v4 + style dotykowe, 3D Pop-up (`will-change: transform`), `animate-spelling-shake` i `.butterfly-drift-*`
├── types/game.ts                   # Typy (profile, WordMasteryStat z `firstTryCorrect`, `WordCategory` z `prepositions`, `showPolishInSpelling`, plansza, grzybki)
├── data/
│   ├── avatarItems.ts              # 39 elementów (12 startowych + 11 skrzyń + 16 ze Sklepiku za ⭐ `shopPrice`), izolowany `getRewardableItems` oraz `getShopItems`/`purchaseShopItem`
│   ├── boardMap.ts                 # Definicja dużej planszy 2.5D (10 węzłów, ścieżki, dekoracje)
│   ├── vocabulary.ts               # Części auta (7), 3 auta, 167 słów Tiger & Friends 1–3 (z `prepositions` i 49 słowami poz. 3), 36 zdań, generatory z unikalnymi emoji i `shuffleArray`
│   └── __tests__/
│       ├── avatarShop.test.ts      # Testy 16 przedmiotów Sklepiku, izolacji 11 nagród ze skrzyń oraz logiki zakupu za ⭐
│       └── vocabulary.test.ts      # Testy unikalności ID/emoji, spójności `SENTENCE_QUESTIONS_POOL` i generatorów (w tym kategorii Mostu)
├── utils/
│   ├── audio.ts                    # Lektor angielski (Web Speech API, cache głosów, 45 ms po cancel(), resume(), subskrypcja stanu) + SFX (Web Audio API)
│   ├── shuffle.ts                  # Wspólna funkcja `shuffleArray` (Fisher–Yates bez mutacji wejścia)
│   ├── useSafeTimeouts.ts          # Rejestr `createTimeoutRegistry` i hook `useSafeTimeouts` automatycznie czyszczący timery przy odmontowaniu komponentu
│   ├── useVoiceAvailability.ts     # Hook React (`useSyncExternalStore`) zwracający `{ muted, voiceUnavailable }` dla trybów ze słuchu
│   ├── storage.ts                  # Zapis/odczyt profili, `normalizeProfile`, eksport/import kopii `.json` (`exportProfilesBackup`, `parseProfilesBackup`, `mergeImportedProfiles`), ustawień i planszy
│   ├── wordMastery.ts              # Śledzenie `firstTryCorrect` (`recordWordAttempt`) i adaptacyjny dobór `60/20/20` (transformata Schwartza, `preferredLevel`, obsługa `count <= 3`)
│   ├── kitchenTrack.ts             # Geometria zamkniętego toru na stole kuchennym (spline, rekwizyty z podpisami EN, plamy mleka/miodu, pasy Turbo, gwiazdki)
│   └── __tests__/
│       ├── kitchenTrack.test.ts    # Testy geometrii toru, kolizji rekwizytów i położenia gwiazdek/elementów na jezdni
│       ├── shuffle.test.ts         # Testy niemutowalności, wielozbioru i deterministycznego RNG dla `shuffleArray`
│       ├── storage.test.ts         # Testy seedowania, migracji `wordStats`, eksportu/parsowania/scalania kopii `.json`, ustawień i sesji planszy
│       ├── useSafeTimeouts.test.ts # Testy rejestru `createTimeoutRegistry` i anulowania timerów na unmount
│       └── wordMastery.test.ts     # Testy licznika `firstTryCorrect`, proporcji 60/20/20 (w tym `count = 3`) i `preferredLevel`
└── components/
    ├── PwaUpdateBanner.tsx         # Toast aktualizacji PWA (`useRegisterSW` + sprawdzanie na `visibilitychange`)
    ├── ProfileBackupModal.tsx      # Modal eksportu wszystkich/pojedynczych profili `.json` oraz importu w trybie `Połącz` lub `Zastąp`
    ├── AvatarView.tsx              # Warstwowy renderer awatara SVG (m.in. `acc_wings` za tułowiem, 4 stroje, okulary/muszka, 4 czapki sklepowe) + hybrydowe portrety Lili i Laury
    ├── AvatarCreatorModal.tsx      # Kreator/edytor awatara z zakładkami `🎨 Profil i Garderoba` oraz `🛒 Sklepik Leśnego Kupca` (przymierzalnia + `speakEnglish`)
    ├── ProfileSelectScreen.tsx     # Ekran startowy: drużyna (1–4), `💾 Kopia`, przycisk `🛒` na kartach, baner wyprawy, trudność, `⚙️ Strefa Treningowa` i 📖 Słowniczek
    ├── WordDictionaryModal.tsx     # Okno „Osobisty Słowniczek” (🟢 Znam / 🟠 Ćwiczę / 🔵 Nowe, `Bez błędu: X/Y`, filtry w tym `📍 Przyimki`, TTS)
    ├── MiniGameErrorBoundary.tsx   # Zabezpieczenie ErrorBoundary dla mini-gier (przycisk powrotu na planszę/menu przy błędzie sceny)
    ├── AdventureBoardScreen.tsx    # Duża plansza 2.5D (lazy z `App.tsx`) z rAF/zoom/pinch, paskiem „Idź obok:”, Grzybkami i leniwym dispatch mini-gier (`Mission1Stage1` też lazy)
    ├── SpiderWebModal.tsx          # 5-pytaniowa Pajęczyna Gitgita (`useSafeTimeouts`, atomowe `+5 ⭐` przy `Idziemy dalej!`) + współdzielony `QuestionSolver`
    ├── MushroomModal.tsx           # Sadzenie i otwieranie znikających Grzybków-Wiadomości
    ├── LocationChallengeModal.tsx  # Uniwersalny fallback quizowy dla węzłów bez dedykowanej mini-gry (`useSafeTimeouts`)
    ├── Mission1Flow.tsx            # Orkiestrator Misji 1 (lazy z `App.tsx`; leniwe ładowanie `Mission1Stage1` oraz tryb treningowy `isTraining`)
    ├── Mission1Stage1.tsx          # Przebieg turowy Kuchennego Rajdu (lazy; bak `40% + 4×15%`, `quizMistakes`, `compactMode`, leniwe `KitchenRaceGame`)
    ├── Mission1Stage2Web.tsx       # Samodzielny Etap 2: Pajęczyna pająka Gitgita (ratowanie przyjaciela / zwierzaka, przycisk `Pokaż napis`, `useSafeTimeouts`)
    ├── KitchenRaceGame.tsx         # Wyścig z góry po stole kuchennym (Canvas 2D, `lazy`, 3 okrążenia z 3 AI, rekwizyty EN, kółko sterowania + `TURBO`, `⏸️ Pauza`)
    └── minigames/                  # 4 mini-gry przystankowe + 3 duże mini-gry kluczowe + finał Zamku Skarbów
        ├── shared/
        │   ├── AudioPromptBar.tsx      # Wspólny pasek polecenia z przyciskami `Posłuchaj`, `Wolniej` (z obsługą `muted`) i slotem podpowiedzi
        │   ├── MiniGameRewardScreen.tsx # Wspólny ekran podsumowania (ocena 1–3 ⭐, gwiazdki, Klucz, przedmiot awatara, przycisk powrotu)
        │   └── useMiniGameProfile.ts   # Wspólny hook bezpiecznego zapisu prób słówek (`recordAttempt`) i nagród (`grantCompletionReward`) bez przestarzałych refów
        ├── types.ts                # Wspólne typy (`MiniGameResult` z `unlockedItem`, `StopoverMiniGameProps`)
        ├── RiverFishingGame.tsx    # 🌊 Brzeg Rzeki — „Łowienie Rybek” (współdzielone `AudioPromptBar`, `MiniGameRewardScreen`, `useMiniGameProfile`, `clo_boots` wykluczone)
        ├── OwlFlashlightGame.tsx   # 🦉 Polana Sowy — „Nocna Latarka” (`shuffleArray`, `AudioPromptBar`, `MiniGameRewardScreen`, `useMiniGameProfile`, blokada `<180ms`)
        ├── PineBasketGame.tsx      # 🌲 Sosnowy Zakręt — „Leśny Koszyk” (`AudioPromptBar`, `MiniGameRewardScreen`, `useMiniGameProfile`)
        ├── MeadowButterfliesGame.tsx # 🌻 Słoneczna Łąka — „Motylkowe Pary” (`shuffleArray`, `MiniGameRewardScreen`, `useMiniGameProfile`, 6/8 par, L2/L3)
        ├── FlightCanvas3D.tsx      # ✈️ Scena 3D lotu zza ogona w Three.js (`shuffleArray`, `disposeObject3D`, `webglcontextlost`, D-pad 3×2)
        ├── AirportFlightGame.tsx   # ✈️ Chmurne Lotnisko — 6 bramek 60/20/20 (`AudioPromptBar`, `MiniGameRewardScreen`, `useMiniGameProfile`, lazy)
        ├── BridgePhysicsCanvas.tsx # 🌉 Konstruktor kratownicy i test przejazdu w Phaser 4 + Matter.js (dotyk węzłów `44 px`, gumka `28`, węzły `11–12 px`)
        ├── BridgeBuilderGame.tsx   # 🌉 Most nad Rzeką — quiz tematyczny (`AudioPromptBar`, `MiniGameRewardScreen`, `useMiniGameProfile`, `4🪵 + 7🔩`, bonus `+1 ⭐`, lazy)
        ├── SnowballPhysicsCanvas.tsx # ❄️ Zimowa fizyka procy (`SLING_X = 185`), wiatru i fortów z dwuprzebiegową detekcją trafień celu
        ├── SnowballBattleGame.tsx  # ❄️ Śnieżne Wzgórze — „Bitwa na Śnieżki” (`shuffleArray`, `AudioPromptBar`, `MiniGameRewardScreen`, `useMiniGameProfile`, lazy)
        ├── castleMazeGenerator.ts  # 🏰 Generator idealnego labiryntu Zamku Skarbów (DFS + BFS + `shuffleArray` + bramy + patrole)
        ├── __tests__/castleMazeGenerator.test.ts # Testy spójności siatki, ścieżki BFS, 3 bram i gwiazdek labiryntu
        ├── CastleMazeCanvas.tsx    # 🏰 Scena Canvas 2D labiryntu (płynna maska pochodni `fogCanvas`, aura/oczy patroli L3, iskierka-kompas, D-pad)
        └── CastleMazeGame.tsx      # 🏰 Labirynt Zamku Skarbów — 3 Bramy 60/20/20 (`MiniGameRewardScreen`, `useMiniGameProfile`, Wielka Skrzynia, lazy)
```

### 1.2. Model danych
| Kolekcja / tabela / plik | Zawartość | Kto czyta / pisze |
| :--- | :--- | :--- |
| `localStorage` (`druzyna_slow_profiles_v1`, `druzyna_slow_seeded_laura_v1`, `druzyna_slow_seeded_koniczynka_v1`, `druzyna_slow_seeded_kotek_v1`) | Lista `PlayerProfile`: `id`, `name`, `englishLevel`, `avatar`, `unlockedItems`, `stars`, `reviewWords`, `wordStats` (`Record<string, WordMasteryStat>` z `seen`, `correct`, `firstTryCorrect`, `mistakes`, `spellingMistakes`, `streak`, `mastery`, `lastSeenAt`), `missionsCompleted` | `src/utils/storage.ts` (normalizacja `normalizeProfile`, eksport/import kopii `.json` `ProfilesBackupPayload` i scalanie `mergeImportedProfiles`) + `src/utils/wordMastery.ts` |
| `localStorage` (`druzyna_slow_settings_v1`) | `AppSettings`: wybrana drużyna (`selectedIds`), trudność fizyki (`physicsLevel`) oraz wyciszenie (`muted`) | `src/utils/storage.ts` (`loadAppSettings`, `saveAppSettings`), `src/App.tsx` |
| `localStorage` (`druzyna_slow_board_v1`) | `BoardSessionState`: pozycje pionków graczy, aktywna tura, `energyLeft`, gwiazdki/wizyty/klucze na lokacjach, aktywne `mushrooms` (wznawiane niezależnie od kolejności wyboru tej samej drużyny wg `isSameTeamSet`) | `src/utils/storage.ts`, `AdventureBoardScreen.tsx`, `ProfileSelectScreen.tsx` |
| `src/data/boardMap.ts` | `BOARD_NODES` (10 lokacji), `BOARD_EDGES`, `BOARD_DECORATIONS`, `DEFAULT_TURN_ENERGY` (`3`), `KEYS_REQUIRED_FOR_CASTLE` (`3`) | `AdventureBoardScreen.tsx`, `App.tsx` (czyta) |
| `src/data/vocabulary.ts` | `CAR_PARTS_POOL` (7), `VOCABULARY_POOL` (167 w 14 kategoriach z `prepositions` i 49 słowami poz. 3), `ALL_DICTIONARY_WORDS` (174 unikalne emoji), `SENTENCE_QUESTIONS_POOL` (36), `CATEGORY_LABELS_PL`, `MUSHROOM_PRESETS`, `CAR_OPTIONS`, generatory 60/20/20 i `selectMiniGameWords` | Wszystkie quizy, Pajęczyna, `WordDictionaryModal.tsx` i mini-gry w `minigames/` |
| `src/data/avatarItems.ts` | Lista 39 pozycji `AVATAR_ITEMS` (12 startowych, 11 nagród ze skrzyń oraz 16 przedmiotów Sklepiku z `shopPrice`) + `getRewardableItems` (wyłącznie ze skrzyń!), `getShopItems` i `purchaseShopItem` | `AvatarView.tsx`, `AvatarCreatorModal.tsx`, `LocationChallengeModal.tsx`, `AirportFlightGame.tsx`, `BridgeBuilderGame.tsx`, `SnowballBattleGame.tsx`, `CastleMazeGame.tsx`, `Mission1Flow.tsx`, `Mission1Stage1.tsx`, `Mission1Stage2Web.tsx` |

---

## 2. Nawigacja główna / przepływ

| Element / widok | Prowadzi do | Dostępny od | Status |
| :--- | :--- | :--- | :--- |
| `ProfileSelectScreen` | `AvatarCreatorModal` (Profil lub `🛒 Sklepik`), `ProfileBackupModal` (`💾 Kopia`), `WordDictionaryModal`, leniwe `AdventureBoardScreen` lub zwijana Strefa Treningowa (`Mission1Flow` `isTraining` / `CastleMazeGame` `isQuickTest`) | Start aplikacji | ✅ |
| `AdventureBoardScreen` | `SpiderWebModal` (w drodze) → leniwe `Mission1Stage1` (Rajd), 4 mini-gry przystankowe (`minigames/`), 4 leniwe mini-gry (`AirportFlightGame`, `BridgeBuilderGame`, `SnowballBattleGame`, `CastleMazeGame`), `WordDictionaryModal`, `PlantMushroomModal`, `OpenMushroomModal` | Po wybraniu min. 1 gracza (`Ruszamy na Misję!`) | ✅ |
| `Mission1Flow` | Tryb treningowy Pajęczyny (`stage2`, `isTraining` bez skrzyń) lub przepływ `stage1` (lazy `Mission1Stage1`) → `stage2` → `chest_reward` → powrót do `ProfileSelectScreen` | Rozwinięcie `⚙️ Strefa Treningowa` i kliknięcie `🕸️ Trening: Pajęczyna` | ✅ |

---

## 3. Ekrany / Moduły

### 3.1. Ekran wyboru drużyny (`ProfileSelectScreen.tsx`)
**Cel:** Wybór 1–4 zapisanych bohaterów na wspólną wyprawę, otwieranie Sklepiku za gwiazdki i Słowniczka, tworzenie/eksport/import kopii `.json`, ustawienie trudności fizyki i dźwięku oraz bezpieczne wznawianie zapisanej wyprawy.
**Dostępny od:** Ekran startowy (`App.tsx`).
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Kafelek bohatera | Dodaje/usuwa gracza z drużyny (max 4) i pokazuje licznik `📖 Znam: X • Ćwiczę: Y` | `handleToggleSelect` (`App.tsx`) / `getPlayerDictionarySummary` (`wordMastery.ts`) | ✅ |
| Baner `Zapisana wyprawa czeka!` (`Kontynuuj zapisaną wyprawę`) | Pokazuje skład zapisanej drużyny, numer tury i liczbę Kluczy oraz jednym kliknięciem przywraca drużynę i wznawia planszę | `onResumeSavedExpedition` (`App.tsx` / `ProfileSelectScreen.tsx`) | ✅ |
| Ikona książki (`📖`) | Otwiera `WordDictionaryModal` ze słownikiem tego bohatera | `setDictionaryProfile` (`ProfileSelectScreen.tsx`) | ✅ |
| Złoty przycisk koszyka (`🛒` `ShoppingBag`) | Otwiera `AvatarCreatorModal` od razu na zakładce `🛒 Sklepik` dla danego bohatera (reaktywnie przez `editingProfileId`) | `setEditingProfileId` / `setModalInitialTab('shop')` (`ProfileSelectScreen.tsx`) | ✅ |
| `+ Nowy Bohater` / ikona ołówka (`✏️`) | Otwiera kreator lub edycję awatara na zakładce `Profil` | `AvatarCreatorModal` (`ProfileSelectScreen.tsx`) | ✅ |
| Przycisk `💾 Kopia` | Otwiera `ProfileBackupModal` do pobrania lub wczytania kopii zapasowej profili `.json` | `setBackupModalOpen` / `onImportProfiles` (`ProfileSelectScreen.tsx`, `App.tsx`) | ✅ |
| Przycisk trudności fizyki | Ustawia `physicsLevel` (1–3) zapisywane w `druzyna_slow_settings_v1` | `onChangePhysicsLevel` (`App.tsx` / `ProfileSelectScreen.tsx`) | ✅ |
| Przycisk dźwięku (🔊/🔇) | Wycisza lub włącza TTS i SFX oraz utrwala wybór w `druzyna_slow_settings_v1` | `handleToggleMute` (`App.tsx` / `audio.ts`) | ✅ |
| Zwijana sekcja `⚙️ Strefa Treningowa` → `🚗 Test: Kuchenny Rajd 🔑`, `✈️ Test: Lotnisko 3D 🔑`, `🌉 Test: Most 🔑`, `❄️ Test: Śnieżki 🔑`, `🕸️ Trening: Pajęczyna`, `🏰 Trening: Labirynt` | Domyślnie zwinięta (`trainingOpen`); pozwala 1 kliknięciem przetestować wszystkie gry kluczowe (w tym bezpośrednio `KitchenRaceGame` bez quizu), Pajęczynę i Labirynt | `setTrainingOpen` / `onQuickTest*` (`ProfileSelectScreen.tsx`, `App.tsx`) | ✅ |
| `Kontynuuj Wyprawę!` / `Ruszamy na Misję!` + modal ostrzeżenia (`confirmOverwriteOpen`) | Wznawia zapisaną planszę albo ostrzega przed rozpoczęciem nowej wyprawy, jeśli zapisano aktywną sesję dla innej drużyny | `onStartAdventure` / `onStartNewExpedition` (`App.tsx` / `ProfileSelectScreen.tsx`) | ✅ |
**Dane:** czyta `profiles`, `AppSettings` (`druzyna_slow_settings_v1`) i podgląd `savedBoardSession` z `localStorage` / zapisuje zmiany przez `storage.ts`.

### 3.2. Kreator Awatara i Sklepik Leśnego Kupca (`AvatarCreatorModal.tsx` + `AvatarView.tsx`)
**Cel:** Tworzenie i edycja postaci (imię, poziom angielskiego 1–3, styl „Lili (Ilustracja)”, „Laura (Ilustracja)”, „Koniczynka (Ilustracja)”, „Kotek (Ilustracja)” lub „Własny Awatar”, pełne przebieranie strojów, czapek, dodatków i zwierzaków) oraz zakup 16 unikalnych przedmiotów za zebrane gwiazdki `⭐` z żywą przymiarką i angielskim lektorem.
**Dostępny od:** Kliknięcie `+ Nowy Bohater`, ikony edycji (`✏️`) lub koszyka (`🛒`) na kafelku.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Zakładki `🎨 Profil i Garderoba` / `🛒 Sklepik ({stars} ⭐)` | Przełącza widok edycji profilu i Sklepiku Leśnego Kupca; powrót na `Profil` czyści niekupioną przymiarkę (`previewOverrides`) | `handleSwitchTab` (`AvatarCreatorModal.tsx`) | ✅ |
| Przełącznik `Styl bohatera` | Przełącza między oryginalnymi portretami Lili (`lili_head.png`), Laury (`laura_head.png`), Koniczynki (`koniczynka_head.png`), Kotka (`kotek_head.png`) a własnym awatarem SVG | `handleSelectPreset` (`AvatarCreatorModal.tsx`) | ✅ |
| Kafelki przedmiotów w Garderobie | Zmienia odblokowane stroje/czapki/dodatki/zwierzaki (`AVATAR_ITEMS`); zablokowane przedmioty ze sklepiku pokazują cenę `🛒 X ⭐` i przenoszą do Sklepiku, a 11 nagród ze skrzyń ma `🔒` | `renderSlotItems` (`AvatarCreatorModal.tsx`) | ✅ |
| Karty w Sklepiku + filtry kategorii + przycisk `🔊` | Filtruje 16 przedmiotów sklepowych (`Wszystkie`, `Stroje`, `Czapki`, `Dodatki`, `Zwierzaki`), po kliknięciu przymierza rzecz na podglądzie `<AvatarView />` i wymawia nazwę EN (`speakEnglish`) | `handleTryShopItem` (`AvatarCreatorModal.tsx` / `AvatarView.tsx`) | ✅ |
| `Kup za X ⭐` / `Załóż` / `Zdejmij przymiarkę` | Wywołuje `purchaseShopItem` (odejmuje `⭐`, dopisuje do `unlockedItems` i zakłada), odtwarza fanfary + lektora EN oraz zapisuje natychmiast przez `onPurchaseItem` (`onUpdateProfile`) | `handleBuyShopItem` (`AvatarCreatorModal.tsx` / `avatarItems.ts`) | ✅ |
| `Zapisz Bohatera` | Tworzy lub aktualizuje `PlayerProfile`, dodatkowo upewniając się przez `getSafeOwnedAvatar`, że żaden nieposiadany slot z przymiarki nie zostanie zapisany | `handleSubmit` / `getSafeOwnedAvatar` (`AvatarCreatorModal.tsx`) | ✅ |
**Dane:** czyta `AVATAR_ITEMS`, `public/avatars/lili_head.png`, `public/avatars/laura_head.png`, `public/avatars/koniczynka_head.png` i `public/avatars/kotek_head.png` / zapisuje `PlayerProfile` (`stars`, `unlockedItems`, `avatar`).

### 3.3. Duża Plansza Przygody 2.5D „Pop-up” (`AdventureBoardScreen.tsx`)
**Cel:** Główna nieliniowa plansza turowa (1200×860 px) zoptymalizowana pod telefon (płynny gest dotykowy `touch-none` + `rAF`, auto-skala `0.62`, zoom, pasek sąsiednich pól), osobnymi pionkami, energią tury (`3⚡`), Grzybkami i wielokrotnym wejściem; wznawia zapisaną sesję niezależnie od kolejności wyboru tej samej drużyny (`isSameTeamSet`).
**Dostępny od:** Kliknięcie `Ruszamy na Misję!` / `Kontynuuj Wyprawę!` w `ProfileSelectScreen.tsx`.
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
**Dane:** czyta/zapisuje `BoardSessionState` w `localStorage` (`druzyna_slow_board_v1`) z dopasowaniem drużyny po zbiorze ID (`isSameTeamSet`), zachowując aktywną turę oraz aktualizuje `PlayerProfile`.

### 3.4. Pajęczyna pająka Gitgita w drodze (`SpiderWebModal.tsx`)
**Cel:** Zasadzka przy każdym przemarszu między lokacjami — wyświetla ilustrację `gitgit_web_scene.jpg` z wyczyszczonym środkiem sieci, 5 nici oraz 5 pytań w 3 formatach dobieranych w proporcji 60/20/20.
**Dostępny od:** Kliknięcie sąsiedniego pola na `AdventureBoardScreen.tsx` lub w pasku `Idź obok:`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Scena pajęczyny pająka Gitgita | Wyświetla ilustrację `gitgit_web_scene.jpg`, podpis `🕷️ Pająk Gitgit`, 5 nici na promieniach sieci, pasek postępu `whitespace-nowrap` i awatara gracza schodzącego pod pustą sieć po 5. pytaniu | `SpiderWebModal` (`SpiderWebModal.tsx`) | ✅ |
| `Posłuchaj` / `Wolniej` / `👁️ Pokaż napis` | Odtwarza słowo/zdanie po angielsku przez TTS; w trybie ze słuchu oferuje `👁️ Pokaż napis` oraz automatyczne odkrycie wyrazu przy wyciszeniu `muted` / braku głosu EN (`useVoiceAvailability`) | `speakEnglish` (`audio.ts`) / `QuestionSolver` (`SpiderWebModal.tsx`) | ✅ |
| Pytania wyboru (`choice`) i pisowni (`spelling`) (`QuestionSolver`) | W wyborze pokazuje wyraźne `promptEn` bez zdradzającego emoji (`🔊`); w pisowni 2-wierszowy formularz po błędzie czyści zły wpis, zostawia prefiks podpowiedzi, synchronizuje bank liter (`computeUsedBankIndices`) i wyzwala `animate-spelling-shake` | `QuestionSolver` (`SpiderWebModal.tsx`) / `makeChoiceWebQuestion` (`vocabulary.ts`) | ✅ |
| Obsługa odpowiedzi (`handleCorrect` / `handleWrong`) + `Idziemy dalej!` | Czyści timery przez `useSafeTimeouts`, zapisuje postęp przez `recordWordAttempt`, a `+5 ⭐` przyznaje atomowo dopiero przy kliknięciu `Idziemy dalej!` (z guardem `rewardGrantedRef`) | `recordWordAttempt` (`wordMastery.ts`) / `SpiderWebModal.tsx` | ✅ |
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
| `QuestionSolver` (4 zadania) | Sprawdza wiedzę, czyści timery przez `useSafeTimeouts`, zapisuje statystyki przez `recordWordAttempt` i liczy ocenę mistrzostwa (`1–3 ⭐`) | `handleCorrect` / `handleWrong` (`LocationChallengeModal.tsx`) | ✅ |
| Podsumowanie nagrody | Przyznaje gwiazdki i opcjonalny przedmiot awatara | `onComplete` (`LocationChallengeModal.tsx`) | ✅ |
**Dane:** czyta `wordStats`, `reviewWords` i `AVATAR_ITEMS` / zapisuje `stars`, `wordStats`, `missionsCompleted`, `unlockedItems`.

### 3.7. Leśny Rajd (`Mission1Stage1.tsx`)
**Cel:** Mini-gra jazdy autem w 4 fazach (5 pytań o części auta → wybór auta → quiz o paliwo 60/20/20 ze skalą `40% + 4×15% = 100%` → jazda fizyczna w `compactMode` → podsumowanie z oceną `1–3 ⭐` zależną od `quizMistakes` i gwiazdek).
**Dostępny od:** Wejście na pole `Leśny Rajd` (`car_rally`) na `AdventureBoardScreen.tsx` lub w `Mission1Flow.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `Posłuchaj` / `Wolniej` / `👁️ Pokaż napis` | Czyta słowo po angielsku (`fuel_quiz` automatycznie, w `car_parts` widoczne po błędzie/odpowiedzi); w zadaniach ze słuchu udostępnia `👁️ Pokaż napis` i automatyczne odkrycie przy `muted`/braku głosu EN | `speakEnglish` (`audio.ts`) / `useVoiceAvailability` (`Mission1Stage1.tsx`) | ✅ |
| Opcje odpowiedzi (4 kafelki) | Sprawdza odpowiedź (bak startuje od `40%` → `+15%` za dobrą odpowiedź bez błędu), zlicza `quizMistakes`, wygasza błędne kafelki (`eliminatedIndices`) i używa `useSafeTimeouts` | `handleAnswer` (`Mission1Stage1.tsx`) | ✅ |
| Wybór auta (3 opcje) | Wybiera model auta przed quizem o paliwo i resetuje odsłonięcie napisu | `setSelectedCar` (`Mission1Stage1.tsx`) | ✅ |
| `Wróć na Planszę Przygody!` / `Idź do Etapu 2` | Wylicza ocenę `1–3 ⭐` łączącą `quizMistakes` i zebrane gwiazdki oraz przekazuje ją z `🔑` na planszę lub przechodzi do Etapu 2 | `onCompleteSinglePlayer` / `onStageComplete` (`Mission1Stage1.tsx`) | ✅ |
**Dane:** czyta `CAR_PARTS_POOL`, `VOCABULARY_POOL`, `wordStats` / zapisuje `stars`, `wordStats`, `reviewWords`, `unlockedItems`.

### 3.8. Mini-gra wyścigowa po stole kuchennym (`KitchenRaceGame.tsx` + `kitchenTrack.ts`)
**Cel:** Wyścig z widoku z góry w stylu *Micro Machines* (Canvas 2D, bez narzutu Phasera): 3 okrążenia po drewnianym stole kuchennym z 3 autkami AI, rekwizytami śniadaniowymi z podpisami EN, plamami mleka (drift) i miodu (spowolnienie), pasami Turbo, gwiazdkami i bonusem za miejsce na mecie.
**Dostępny od:** Faza `drive` w `Mission1Stage1.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Tor i rekwizyty kuchenne (`kitchenTrack.ts`) | Zamknięty, długi tor Catmull-Rom (`2600×1800`, szerokość `188 px`, 19 punktów kontrolnych), cerata w kratkę, linia Start/Meta, minimapa, 15 rekwizytów z podpisami EN, 6 pasów Turbo, 5 plam mleka, 5 plam miodu i 18 gwiazdek co okrążenie | `TRACK_POINTS` / `KITCHEN_PROPS` / `findNearestTrackPoint` (`kitchenTrack.ts`) | ✅ |
| Autka AI i kolizje | 3 rywali w innych kolorach z własnymi liniami jazdy i skalowaniem tempa wg `physicsLevel` (1–3), miękkie odbijanie między autami i rekwizytami | `KitchenRaceGame.tsx` | ✅ |
| Duża plansza + panel sterowania POD torem | Responsywne płótno (`h-[50svh] sm:h-[52svh]`, oddalony zoom na telefonie) oraz kółko sterowania (`132×132`) i przycisk `TURBO` w osobnym panelu pod planszą (0% zasłaniania toru) + klawiatura strzałki / `WASD` + `Spacja` | `handleJoystickDown` / `handleJoystickMove` (`KitchenRaceGame.tsx`) | ✅ |
| `⏸️ Pauza` / `▶️ Wznów` + auto-pauza + `Zakończ` | Pauzuje fizykę, zegar paliwa i odliczanie (`visibilitychange`); na mecie przyznaje gwiazdki z toru + bonus za miejsce (`1.: +5 ⭐`, `2.: +3 ⭐`, `3.: +2 ⭐`, `4.: +1 ⭐`) | `togglePause` / `triggerFinishRace` (`KitchenRaceGame.tsx`) | ✅ |
**Dane:** czyta `playerName`, `car`, `fuelPercent`, `physicsLevel`, `compactMode` / zwraca `starsCollected`.

### 3.9. Etap 2 i Orkiestrator treningu (`Mission1Stage2Web.tsx` + `Mission1Flow.tsx`)
**Cel:** Tryb treningowy Pajęczyny pająka Gitgita (ratowanie przyjaciela lub zwierzaka na 5 nici bez farmienia przedmiotów awatara w trybie `isTraining`) albo pełna sekwencja Misji 1.
**Dostępny od:** Przycisk `🕸️ Trening: Pajęczyna` w zwijanej Strefie Treningowej na ekranie startowym.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Scena pajęczyny pająka Gitgita | Wyświetla ilustrację `gitgit_web_scene.jpg` (pusta sieć po ratunku), 5 nici, 4 kafelki odpowiedzi, przyciski audio + `👁️ Pokaż napis`, czyści timery przez `useSafeTimeouts` i aktualizuje `wordStats` | `handleAnswer` (`Mission1Stage2Web.tsx`) | ✅ |
| Podsumowanie treningu / Skrzyni | W trybie `isTraining` przyznaje `+2–3 ⭐` i zapisuje słówka w Słowniczku bez losowania unikalnego przedmiotu awatara i bez nabijania `missionsCompleted` | `handleStage2Complete` (`Mission1Flow.tsx`) | ✅ |
**Dane:** czyta `team`, `AVATAR_ITEMS`, `VOCABULARY_POOL`, `wordStats`, `gitgit_web_scene.jpg` / zapisuje profil przez `onUpdateProfile`.

### 3.10. Mini-gry pól przystankowych (`src/components/minigames/`)
**Cel:** 4 krótkie (45–60 s) dotykowe mini-gry zręcznościowo-językowe dla pól pośrednich planszy 2.5D, dobierające słowa wg 60/20/20 (`selectMiniGameWords`) i zapisujące postępy w `wordStats` (wszystkie przejścia chronione przez `useSafeTimeouts`).
**Dostępny od:** Przycisk `Zagraj w mini-grę (1⚡)` po wejściu na jedno z 4 pól w `AdventureBoardScreen.tsx`.
| Pole mapy | Mini-gra i mechanika | Plik | Status |
| :--- | :--- | :--- | :--- |
| 🌊 **Brzeg Rzeki** (`river_bend`) | **Łowienie Rybek:** zarzuć wędkę na falujące bąbelki ze słówkami z lektorem i stanem wyciszenia; omijaj stare buty `🥾` (`clo_boots` wykluczone); łów bonusowe **złote rybki `🐠` (`+1 ⭐`, rundy 2 i 4)**; szybszy nurt na L2/L3 i 2-etapowa podpowiedź | `RiverFishingGame.tsx` | ✅ |
| 🦉 **Polana Sowy** (`owl_crossroad`) | **Nocna Latarka:** tasowanie Fishera-Yatesa, księżyc i **świetliki tła + złoty świetlik bonusowy `✨` (`+1 ⭐`)**, ukrycie emoji w ciemności (`opacity-0`), ochrona przed ślepym kliknięciem (`>= 180 ms`) i `Napis` | `OwlFlashlightGame.tsx` | ✅ |
| 🌲 **Sosnowy Zakręt** (`pine_trail`) | **Leśny Koszyk:** przesuwaj koszyk palcem, przyciskami `W lewo`/`W prawo` lub strzałkami, łapiąc właściwe słówka i unikając szyszek `🌰`; **tasowane paczki dropów (cel nigdy nie spada pierwszy!)**, losowe tory, bonusowe złote gwiazdki `⭐` (do `+3 ⭐`) i 2-etapowa podpowiedź | `PineBasketGame.tsx` | ✅ |
| 🌻 **Słoneczna Łąka** (`sunny_meadow`) | **Motylkowe Pary:** gwarantowane `6` (L1–L2, 2×3) lub `8` (L3, 2×4) unikalnych emoji, animacja lotu na L2/L3, obustronna rejestracja błędu oraz **seria combo (`🔥 Seria ×3 → +1 ⭐ bonus`, do `+2 ⭐`)** | `MeadowButterfliesGame.tsx` | ✅ |
**Dane:** czyta `VOCABULARY_POOL`, `player.wordStats`, `physicsLevel` / aktualizuje `wordStats`, `stars`, `missionsCompleted` i zwraca `masteryStars` (1–3 ⭐) na planszę.

### 3.11. Osobisty Słowniczek gracza (`WordDictionaryModal.tsx`)
**Cel:** Przejrzysty podgląd słówek użytych przez konkretnego gracza, poziomu znajomości (`0–100%`), rzetelnej skuteczności (`Bez błędu: X/Y`), liczby błędów (w tym pisowni) i odsłuchu wymowy.
**Dostępny od:** Ikona `📖` na kafelku gracza (`ProfileSelectScreen.tsx`) lub przycisk `📖 Słowniczek` w nagłówku planszy (`AdventureBoardScreen.tsx`).
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Karty podsumowania (`🟢 Znam świetnie` / `🟠 Ćwiczę` / `🔵 Do odkrycia`) | Pokazują liczbę słów w każdym koszyku i filtrują listę po kliknięciu (`classifyWordBucket` uwzględnia też słowa z `mistakes > 0`) | `getPlayerDictionarySummary` (`wordMastery.ts`) | ✅ |
| Zakładki (`Użyte` / `Znam` / `Ćwiczę` / `Nowe`) + filtr kategorii | Filtrują listę 174 słówek według stanu nauki i 14 działów tematycznych (w tym `📍 Przyimki`) | `WordDictionaryModal` (`WordDictionaryModal.tsx`) | ✅ |
| Pasek opanowania + odznaki błędów + przycisk `🔊` | Wyświetla `%` opanowania, uczciwy licznik `Bez błędu: X/Y` (`firstTryCorrect`), odznaki `Błędy: X` / `⌨️ Pisownia: Y` i odtwarza angielskie słowo głosem | `speakEnglish` (`audio.ts`) | ✅ |
**Dane:** czyta `PlayerProfile.wordStats` i `ALL_DICTIONARY_WORDS` (`vocabulary.ts`).

### 3.12. Chmurne Lotnisko — Lot 3D zza ogona (`AirportFlightGame.tsx` + `FlightCanvas3D.tsx`)
**Cel:** Zręcznościowa mini-gra lotnicza 3D w silniku **Three.js** (ładowana leniwie przez `React.lazy`), łącząca przelot samolotem z perspektywy zza ogona z doborem słówek 60/20/20 i zdobyciem Klucza 🔑.
**Dostępny od:** Kliknięcie `✈️ Startuj samolotem (1⚡)` na polu `airport` w `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Wybór samolotu (3 modele) + `🛫 Startuj w chmury!` | Wybiera malowanie samolotu (`PLANE_OPTIONS`) i uruchamia scenę 3D | `AirportFlightGame` (`AirportFlightGame.tsx`) | ✅ |
| Scena lotu 3D (`WebGLRenderer`, cleanup GPU, `webglcontextlost`) | Zwalnia geometrie/materiały/tekstury fali przez `disposeObject3D` (chroniąc współdzielone `starGeo`/`starMat`/`stormMat`) oraz całą scenę na unmount, obsługuje `webglcontextlost` i wysyła Tęczową Bramę Mety po 6/6 | `FlightCanvas3D` (`FlightCanvas3D.tsx`) | ✅ |
| Sterowanie dotykowe / krzyżak D-pad 3×2 / strzałki / WASD | Prowadzi samolot w korytarzu 3D z przechyleniami skrzydeł za pomocą dotyku nieba albo ergonomicznego krzyżaka D-pad (`↑` nad `← ↓ →`) | `updatePointerTarget` / `keysRef` (`FlightCanvas3D.tsx`) | ✅ |
| `Posłuchaj` / `Wolniej` / `Pokaż napis` lub `Podpowiedź` → `Znaczenie PL` / `Pauza` | Odtwarza szukane słowo głosem (z fallbackiem braku głosu EN), oferuje 2-etapową podpowiedź (`Podpowiedź` → `Znaczenie PL` z karą i ukryciem PL na bramkach) lub pauzuje lot | `speakEnglish` (`audio.ts`) / `AirportFlightGame.tsx` | ✅ |
| Obsługa bramek (`handleGatePass` / `handleGateMissedAll`) | Ignoruje kolizje na już wyeliminowanych bramkach (`g.option.eliminated`), zapisuje `recordWordAttempt`, przyznaje gwiazdki, Klucz 🔑 i nagrodę awatara | `finishFlight` (`AirportFlightGame.tsx`) | ✅ |
**Dane:** czyta `player.wordStats`, `physicsLevel`, `AVATAR_ITEMS`, portret Lili/Laury / zapisuje `wordStats`, `stars`, `missionsCompleted`, `unlockedItems` i `keyCollected`.

### 3.13. Most nad Rzeką (`BridgeBuilderGame.tsx` + `BridgePhysicsCanvas.tsx`)
**Cel:** Fizyczna mini-gra konstrukcyjna w **Phaser 4 + Matter.js** (ładowana leniwie), w której dziecko najpierw zdobywa brakujące wsporniki w tematycznym quizie angielskim, a potem buduje kratownicowy most i testuje przejazd autka.
**Dostępny od:** Kliknięcie `🌉 Zbuduj most (1⚡)` na polu `bridge` w `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Quiz tematyczny materiałów (4 pytania 60/20/20, `['numbers', 'house', 'car_parts', 'school', 'nature']`) + `👁️ Pokaż napis` | Startowy budżet `4🪵 + 7🔩` (za dobrą odpowiedź za 1. razem `+1🪵 +2🔩`), obsługuje `👁️ Pokaż napis`, fallback braku głosu EN, `useSafeTimeouts` i zapisuje `wordStats` | `generateFuelQuestions` / `handleAnswer` (`BridgeBuilderGame.tsx`) | ✅ |
| Narzędzia budowy (`🪵 Droga` / `🔩 Wspornik` / `🗑️ Gumka` / `💡 Podpowiedź` / `↺ Wyczyść`) | Łączy powiększone węzły (`11–12 px`, pierścienie `17–18 px`) z mobilnym chwytem `44 px` (`pointerdown`/`pointerup`) i gumką `28 px` oraz podgląda kratownicę Warrena | `BridgeScene` (`BridgePhysicsCanvas.tsx`) | ✅ |
| `🚗 TESTUJ MOST!` / `🔧 Popraw most` | Tworzy fizyczne piny, deski i auto z zawieszeniem (z zrywaniem przeciążonych więzów dla `physicsLevel >= 2`); po wpadnięciu do wody pozwala poprawić istniejącą konstrukcję | `startPhysicsTest` (`BridgePhysicsCanvas.tsx`) | ✅ |
| Podsumowanie przejazdu + `🏗️ Bonus inżynierski` | Przyznaje `1–3 ⭐` mistrzostwa, `+1 ⭐` bonusu inżynierskiego za oszczędną konstrukcję (`<= 10` na L1 / `<= 14` na L2–L3), Klucz Mostu 🔑 i nagrodę awatara | `handleCrossSuccess` (`BridgeBuilderGame.tsx`) | ✅ |
**Dane:** czyta `VOCABULARY_POOL`, `player.wordStats`, `physicsLevel`, `AVATAR_ITEMS` / zapisuje `wordStats`, `stars`, `missionsCompleted`, `unlockedItems` i `keyCollected`.

### 3.14. Śnieżne Wzgórze — Bitwa na Śnieżki (`SnowballBattleGame.tsx` + `SnowballPhysicsCanvas.tsx`)
**Cel:** Zimowa mini-gra zręcznościowo-fizyczna w **Phaser 4 + Matter.js** (ładowana leniwie): strzelanie śnieżkami z procy z uwzględnieniem wiatru, burzenie fortów ze śniegu i lodu oraz trafianie bałwanków ze słówkami z puli 60/20/20.
**Dostępny od:** Kliknięcie `❄️ Bitwa na śnieżki (1⚡)` na polu `snowballs` w `AdventureBoardScreen.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Zimowa scena 5 fortów + proca (`SLING_X = 185`, `nearSling < 60`) | Przeciąganie w dowolnym miejscu lewej połowy płótna (bez kolizji z krawędzią telefonu) rysuje parabolę z wiatrem (`physicsLevel` 1–3) i burzy bloki oraz bałwanki | `SnowballScene` (`SnowballPhysicsCanvas.tsx`) | ✅ |
| `Posłuchaj` / `Wolniej` / `Pokaż napis` lub `Podpowiedź` → `Znaczenie PL` | Czyta słowo po angielsku (z fallbackiem braku głosu EN) oraz oferuje 2-etapową podpowiedź bez dopasowania PL-PL (kara do `masteryStars` i `correct_after_mistake` na etapie 2) | `SnowballBattleGame` (`SnowballBattleGame.tsx`) | ✅ |
| `❄️ Ulep 3 nowe śnieżki!` | Odnawia amunicję bez utraty postępu rundy, gdy skończą się 4 śnieżki (odtwarza słowo bez zdradzania PL) | `SnowballBattleGame.tsx` | ✅ |
| Dwuprzebiegowa detekcja trafień (`hitsThisFrame`) | Priorytetyzuje trafienie docelowego bałwanka w tej samej klatce ponad ewentualne potrącenie sąsiada, zapisuje `wordStats` i po 5 rundach przyznaje `1–3 ⭐`, Klucz 🔑 i nagrodę | `SnowballPhysicsCanvas.tsx` / `handleTargetHit` (`SnowballBattleGame.tsx`) | ✅ |
**Dane:** czyta `VOCABULARY_POOL`, `player.wordStats`, `physicsLevel`, `AVATAR_ITEMS` / zapisuje `wordStats`, `stars`, `missionsCompleted`, `unlockedItems` i `keyCollected`.

### 3.15. Zamek Skarbów — Labirynt Zamku Skarbów (`CastleMazeGame.tsx` + `CastleMazeCanvas.tsx` + `castleMazeGenerator.ts`)
**Cel:** Finałowa mini-gra Zamku Skarbów (ładowana leniwie przez `React.lazy`): duży losowy labirynt 2D zależny od `physicsLevel` (`13×9`, `15×11`, `17×13`), podzielony na **4 strefy tematyczne** z pętlami/skrótami wewnątrz stref, płynną kamerą, kompaktową minimapą, runami przyspieszenia `⚡`, latarniami `🕯️` (L2–L3) oraz **3 różnymi obowiązkowymi zagadkami-pułapkami** (dopasowanymi do formatów `choice` / `sentence` / `spelling` z puli 60/20/20 + lektor).
**Dostępny od:** Kliknięcie `🏰 Wejdź do Labiryntu (1⚡)` na polu `castle` w `AdventureBoardScreen.tsx` (po zebraniu 3 Kluczy) lub `🏰 Trening: Labirynt` w zwijanej Strefie Treningowej `ProfileSelectScreen.tsx` (`quick_castle`).
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Generator labiryntu (`generateCastleMaze`, `findMazePath`) | Tworzy spójny labirynt `13×9` / `15×11` / `17×13` (DFS + BFS + `assignZones` + `addSameZoneLoops`) z 4 strefami (*Dziedziniec Wejściowy*, *Stara Biblioteka*, *Komnaty Kryształów*, *Sala Tronowa*), 3 nieomijalnymi zagadkami-pułapkami (`lock`, `mirror`, `password`), gwiazdkami `⭐`, runami `⚡`, latarniami `🕯️`, dekoracjami, pochodniami i 2 spokojnymi patrolami (`👻`, `🐉`) tylko na `physicsLevel === 3` | `castleMazeGenerator.ts` | ✅ |
| Scena 2D z kamerą, minimapą i kółkiem sterowania (`CastleMazeCanvas`) | Duże okno (`h-[50svh] sm:h-[52svh]`) z płynną kamerą i cullingiem, kompaktowa minimapa w prawym górnym rogu, gładka maska pochodni `fogCanvas` (powiększana przez `🕯️`), oczka patroli L3, efekt `⚡`, okrągłe kółko sterowania **pod planszą** (0% zasłaniania) + dotyk mapy + klawiatura (`Arrow*`/`WASD`) | `CastleMazeCanvas` (`CastleMazeCanvas.tsx`) | ✅ |
| `✨ Podpowiedź drogi` | Uruchamia na 5.5 s złotą iskierkę-kompas wskazującą najkrótszą ścieżkę BFS do kolejnej zamkniętej zagadki-pułapki lub Skrzyni | `compassTrigger` (`CastleMazeGame.tsx` / `CastleMazeCanvas.tsx`) | ✅ |
| Modal zagadki-pułapki + `Cofnij się do korytarza` | Dopasowuje 3 pytania (`alignQuestionsToTrapKinds`) do 3 motywów (`🔒 Zamek Słowny`, `🪞 Płyta Zaklęć`, `🛡️ Tajne Hasło`) w `QuestionSolver` z lektorem, dźwiękiem `'gate'`, eliminacją opcji lub podpowiedzią liter, albo pozwala cofnąć się po gwiazdki/runy | `handleGateCorrect` / `handleGateWrong` / `handleRetreatFromGate` (`CastleMazeGame.tsx`) | ✅ |
| Finał Wielkiej Skrzyni / Tryb treningowy + `🔄 Nowy labirynt` | Z planszy przyznaje `1–3 ⭐`, gwiazdki (`10 + zebrane ⭐ + bonus`) i gwarantowany przedmiot awatara (lub `+4 ⭐`); w `isQuickTest` daje `+2–3 ⭐` bez dropu strojów i pozwala wylosować nowy duży zamek | `handleReachGoal` / `handleRestartNewMaze` (`CastleMazeGame.tsx`) | ✅ |
**Dane:** czyta `VOCABULARY_POOL` (w tym `prepositions`), `SENTENCE_QUESTIONS_POOL`, `player.wordStats`, `physicsLevel`, `AVATAR_ITEMS` / zapisuje `wordStats`, `stars`, `missionsCompleted`, `unlockedItems`.

> **Wspólny szkielet minigierek (`src/components/minigames/shared/`):** wszystkie 8 minigierek (`RiverFishingGame`, `PineBasketGame`, `OwlFlashlightGame`, `MeadowButterfliesGame`, `AirportFlightGame`, `BridgeBuilderGame`, `SnowballBattleGame`, `CastleMazeGame`) współdzielą hook `useMiniGameProfile` (bezpieczne refy, `recordAttempt`, `grantCompletionReward`), ekran podsumowania `<MiniGameRewardScreen />`, pasek audio `<AudioPromptBar />` (tam gdzie występują przyciski lektora) oraz funkcję Fishera–Yatesa `shuffleArray` (`src/utils/shuffle.ts`).

### 3.16. Kopia zapasowa profili (`ProfileBackupModal.tsx` + `storage.ts`)
**Cel:** Bezpieczne przenoszenie postępów dzieci (gwiazdek `⭐`, odblokowanych strojów i *Osobistego Słowniczka*) między telefonami lub zabezpieczenie przed czyszczeniem danych przeglądarki w 100% lokalnie (plik `.json`).
**Dostępny od:** Przycisk `💾 Kopia` na ekranie startowym (`ProfileSelectScreen.tsx`).
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `📥 Pobierz kopię wszystkich bohaterów (.json)` oraz przyciski pojedyncze | Eksportuje bezpieczny obiekt `ProfilesBackupPayload` (`app: 'druzyna_slow'`, `version: 1`) do pobrania jako plik `.json` | `exportProfilesBackup` (`storage.ts` / `ProfileBackupModal.tsx`) | ✅ |
| Przełącznik trybu `Połącz z obecnymi` vs `Zastąp wszystkich` + wybór pliku | Waliduje strukturę i sanitizuje profile przez `normalizeProfile`, wyświetla podgląd i scala (`Math.max` statystyk/gwiazdek/poziomów + unia `unlockedItems` i `reviewWords`) lub bezpiecznie zastępuje | `parseProfilesBackup` / `mergeImportedProfiles` (`storage.ts`) / `handleImportProfiles` (`App.tsx`) | ✅ |
**Dane:** czyta/zapisuje `PlayerProfile[]` w `druzyna_slow_profiles_v1` (oraz weryfikuje `BoardSessionState` przy trybie `'replace'`).

### 3.17. Code Splitting i aktualizacje PWA (`vite.config.ts`, `index.html`, `PwaUpdateBanner.tsx`)
**Cel:** ~13× szybsze otwieranie ekranu startowego na telefonie, poprawna dostępność zoomu (`viewport`) i bezproblemowa instalacja oraz odświeżanie PWA na iOS/Androidzie.
**Dostępny od:** Automatycznie w całej aplikacji (`App.tsx`).
| Element / mechanizm | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Leniwe ładowanie ekranów i silników (`React.lazy` + `codeSplitting.groups`) | Wydziela `AdventureBoardScreen`, `Mission1Flow`, `Mission1Stage1`, `CarDriveGame`, `vendor-phaser`, `vendor-three` i `vendor-react`; zmniejsza początkowy `index-*.js` z `1 856,59 kB` do `143,52 kB` (`41,77 kB` gzip) | `App.tsx`, `AdventureBoardScreen.tsx`, `Mission1Flow.tsx`, `Mission1Stage1.tsx`, `vite.config.ts` | ✅ |
| Ikony rastrowe + Workbox + `PwaUpdateBanner` | Udostępnia `pwa-192.png`, `pwa-512.png`, `pwa-512-maskable.png`, `apple-touch-icon.png`, usuwa `user-scalable=no` z `index.html`, włącza `cleanupOutdatedCaches`/`clientsClaim`/`skipWaiting` oraz pokazuje pasek `✨ Dostępna nowa wersja gry!` przy powrocie na kartę (`visibilitychange`) | `PwaUpdateBanner.tsx`, `vite.config.ts`, `index.html` | ✅ |
**Dane:** rejestruje Service Worker (`dist/sw.js`, `33` wpisy precache) poprzez `virtual:pwa-register/react`.
