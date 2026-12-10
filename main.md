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
| Fizyka mini-gier | Phaser 4 + Matter.js | ✅ |
| Dźwięk i lektor | Web Speech API (TTS) + Web Audio API (SFX) | 🟡 |
| Zapis i Dane | `localStorage` (profile, ekwipunek, powtórki) + TS/JSON (`vocabulary.ts`) | ✅ |
| Hosting | GitHub Pages (`.github/workflows/deploy.yml`) | 🟡 |
| Multiplayer (etap 2) | Colyseus (Node.js / WebSockets) | 💡 |

### 1.1. Struktura folderów kodu
```text
public/
├── avatars/
│   ├── laura_head.png            # Wycięty portret (głowa i koczek) postaci Laury na przezroczystym tle
│   └── lili_head.png             # Wycięty portret (głowa i włosy) postaci Lili na przezroczystym tle
└── images/
    └── gitgit_web_scene.jpg      # Ilustracja leśnej pajęczyny z pająkiem Gitgitem (wyczyszczony środek sieci)
src/
├── App.tsx                       # Główny stan aplikacji, drużyna i nawigacja
├── main.tsx                      # Punkt wejścia React
├── index.css                     # Tailwind CSS v4 + style dotykowe
├── types/game.ts                 # Typy (PlayerProfile, AvatarConfig z characterPreset: 'custom' | 'lili' | 'laura', WordItem, QuizQuestion, CarOption)
├── data/
│   ├── avatarItems.ts            # Stroje (w tym Sweterek Lili i Sweterek ze Słońcem), czapki, dodatki, zwierzaki
│   └── vocabulary.ts             # Części auta, 3 modele aut, baza Tiger & Friends 1–3 (+ nature/actions), generatory pytań i powtórek
├── utils/
│   ├── audio.ts                  # Lektor angielski (Web Speech API) + SFX (Web Audio API: m.in. smash, boost, mud, lap, snap, rescue)
│   └── storage.ts                # Zapis i odczyt profili w localStorage + startowe profile Lili i Laury (z jednorazową migracją)
└── components/
    ├── AvatarView.tsx            # Warstwowy renderer awatara SVG + hybrydowe portrety Lili i Laury z przebieraniem
    ├── AvatarCreatorModal.tsx    # Kreator / edytor awatara (Lili vs Laura vs Własny Awatar) i poziomu angielskiego
    ├── ProfileSelectScreen.tsx   # Ekran startowy: wybór drużyny (1–4), trudności fizyki oraz szybki test Pajęczyny
    ├── Mission1Flow.tsx          # Orkiestrator Misji 1: Etap 1 → Etap 2 → wspólna Skrzynia Skarbów
    ├── Mission1Stage1.tsx        # Przebieg turowy Etapu 1 Misji 1 (części auta, paliwo, jazda)
    ├── Mission1Stage2Web.tsx     # Etap 2 Misji 1: Pajęczyna pająka Gitgita (ratowanie przyjaciela / zwierzaka)
    └── CarDriveGame.tsx          # Mini-gra jazdy autem w Phaser 4 + Matter.js (portret Lili/Laury z czapką w kabinie)
```

### 1.2. Model danych
| Kolekcja / tabela / plik | Zawartość | Kto czyta / pisze |
| :--- | :--- | :--- |
| `localStorage` (`druzyna_slow_profiles_v1`, `druzyna_slow_seeded_laura_v1`) | Lista `PlayerProfile`: `id`, `name`, `englishLevel`, `avatar` (`characterPreset`: `'lili'` / `'laura'` / `'custom'`), `unlockedItems`, `stars`, `reviewWords`, `missionsCompleted` | `src/utils/storage.ts` (czyta/pisze; przy pierwszym uruchomieniu tworzy profile Lili i Laury, a u obecnych graczy jednorazowo dopisuje Laurę) |
| `src/data/vocabulary.ts` | Pula `CAR_PARTS_POOL`, `VOCABULARY_POOL` (zakres *Tiger & Friends* 1–3 + słówka leśne `nature`/`actions`), `CAR_OPTIONS`, `generateWebRescueQuestions` | `Mission1Stage1.tsx`, `Mission1Stage2Web.tsx` (czyta) |
| `src/data/avatarItems.ts` | Lista `AVATAR_ITEMS` (startery m.in. `outfit_lili`, `outfit_laura` „Sweterek ze Słońcem” i nagrody ze skrzyń) | `AvatarView.tsx`, `AvatarCreatorModal.tsx`, `Mission1Flow.tsx`, `Mission1Stage2Web.tsx` |

---

## 2. Nawigacja główna / przepływ

| Element / widok | Prowadzi do | Dostępny od | Status |
| :--- | :--- | :--- | :--- |
| `ProfileSelectScreen` | `AvatarCreatorModal` lub `Mission1Flow` (`stage1` albo szybki test `stage2`) | Start aplikacji | ✅ |
| `Mission1Flow` | Przepływ etapów: `stage1` (`Mission1Stage1`) → `stage2` (`Mission1Stage2Web`) → `chest_reward` → powrót do `ProfileSelectScreen` | Po wybraniu min. 1 gracza | ✅ |

---

## 3. Ekrany / Moduły

### 3.1. Ekran wyboru drużyny (`ProfileSelectScreen.tsx`)
**Cel:** Wybór 1–4 zapisanych bohaterów na wspólną misję, ustawienie poziomu trudności fizyki i wyciszenia dźwięku.
**Dostępny od:** Ekran startowy (`App.tsx`).
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Kafelek bohatera | Dodaje/usuwa gracza z drużyny (max 4); przy pierwszym starcie dostępne gotowe profile Lili i Laury | `handleToggleSelect` (`App.tsx`) / `loadProfiles` (`storage.ts`) | ✅ |
| `+ Nowy Bohater` / ikona ołówka | Otwiera kreator lub edycję awatara | `AvatarCreatorModal` (`ProfileSelectScreen.tsx`) | ✅ |
| Przycisk trudności fizyki | Ustawia `physicsLevel` (1–3) | `onChangePhysicsLevel` (`ProfileSelectScreen.tsx`) | ✅ |
| Przycisk dźwięku (🔊/🔇) | Wycisza lub włącza TTS i SFX | `handleToggleMute` (`App.tsx` / `audio.ts`) | 🟡 |
| `🕸️ Szybki test: Pajęczyna` | Uruchamia od razu Etap 2 Misji 1 w celach szybkiego testu | `onQuickTestWeb` (`App.tsx`) | ✅ |
| `Ruszamy na Misję!` | Uruchamia pełną Misję 1 od Etapu 1 | `onStartAdventure` (`App.tsx`) | ✅ |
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

### 3.3. Etap 1 Misji 1: Leśny Rajd (`Mission1Stage1.tsx`)
**Cel:** Przeprowadzenie drużyny w turach przez naukę części auta, tankowanie paliwa i jazdę autem.
**Dostępny od:** Start misji w `Mission1Flow.tsx`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| `Posłuchaj` / `Wolniej` | Czyta słowo po angielsku (`fuel_quiz` automatycznie, w `car_parts` widoczne po błędzie/odpowiedzi, żeby nie zdradzać zagadki) | `speakEnglish` (`audio.ts`) | ✅ |
| Opcje odpowiedzi (4 kafelki) | Sprawdza odpowiedź, wygasza/blokuje błędne kafelki (`eliminatedIndices`), blokuje podwójne kliknięcia (`isAdvancing`) i dopisuje słówko do `reviewWords` | `handleAnswer` (`Mission1Stage1.tsx`) | ✅ |
| Wybór auta (3 opcje) | Wybiera model auta (z opisem cechy `taglinePl` i własnymi statystykami fizyki) przed quizem o paliwo | `setSelectedCar` (`Mission1Stage1.tsx`) | ✅ |
| `Zaczynamy kolejną turę` | Przekazuje sterowanie kolejnemu graczowi z drużyny | `startTurnForPlayer` (`Mission1Stage1.tsx`) | ✅ |
| `Idź do Etapu 2: Angielska Pajęczyna 🕸️` | Przekazuje gwiazdki z rajdu do `Mission1Flow` i uruchamia Etap 2 | `onStageComplete` (`Mission1Stage1.tsx`) | ✅ |
**Dane:** czyta `CAR_PARTS_POOL`, `VOCABULARY_POOL`, `reviewWords` / zapisuje `reviewWords` w `localStorage`.

### 3.4. Mini-gra jazdy autem (`CarDriveGame.tsx`)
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

### 3.5. Etap 2 Misji 1: Pajęczyna pająka Gitgita (`Mission1Stage2Web.tsx`)
**Cel:** Kooperacyjne uwolnienie uwięzionego bohatera (w trybie 2–4 graczy) lub zwierzaka-towarzysza / Leśnego Tygryska (w trybie 1 gracza) ze środka leśnej pajęczyny pająka Gitgita przez przecięcie 5 nici odpowiedziami po angielsku.
**Dostępny od:** Po ukończeniu Etapu 1 lub przez przycisk `🕸️ Szybki test: Pajęczyna`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Scena pajęczyny pająka Gitgita | Wyświetla ilustrację `gitgit_web_scene.jpg` (z wyczyszczonym środkiem sieci), podpis `🕷️ Pająk Gitgit`, 5 nakładanych nici dopasowanych do promieni pajęczyny, efekt cięcia `✂️`, neutralny płciowo dymek oraz przejście uwolnionej postaci na mech pod siecią | `Mission1Stage2Web.tsx` | ✅ |
| `Posłuchaj` / `Wolniej` | Czyta słowo z pytania automatycznie oraz na żądanie (normalnie / wolniej) | `speakEnglish` (`audio.ts`) | ✅ |
| Opcje odpowiedzi (4 kafelki) | Przecina kolejną nić (`playSfx('snap')`), wygasza błędne opcje, daje podpowiedź po polsku, dopisuje słówko do `reviewWords` i zmienia ratownika co turę w trybie 2+ graczy | `handleAnswer` (`Mission1Stage2Web.tsx`) | ✅ |
| `Otwórz Skrzynię Skarbów! 🎁` | Przekazuje gwiazdki za ratunek do `Mission1Flow` po przecięciu 5. nici (`playSfx('rescue')`) | `onComplete` (`Mission1Stage2Web.tsx`) | ✅ |
**Dane:** czyta `team`, `AVATAR_ITEMS`, `VOCABULARY_POOL`, `reviewWords`, `public/images/gitgit_web_scene.jpg` / aktualizuje `reviewWords` i zwraca `starsByPlayer`.

### 3.6. Orkiestrator Misji 1 i Skrzynia Skarbów (`Mission1Flow.tsx`)
**Cel:** Spięcie etapów Misji 1 (`stage1` → `stage2` → `chest_reward`) oraz wspólne przyznanie gwiazdek i losowego nowego elementu awatara na koniec misji.
**Dostępny od:** Kliknięcie `Ruszamy na Misję!` lub `🕸️ Szybki test: Pajęczyna`.
| Element / przycisk | Co robi | Funkcja / plik | Status |
| :--- | :--- | :--- | :--- |
| Skrzynia Skarbów | Sumuje gwiazdki z rajdu i pajęczyny, losuje nowy przedmiot dla każdego gracza i zapisuje profil w `localStorage` | `handleStage2Complete` (`Mission1Flow.tsx`) | ✅ |
| `Wróć do Drużyny i Przymierz Nagrody!` | Wraca na ekran startowy z zapisanymi nagrodami | `onExitToMenu` (`Mission1Flow.tsx`) | ✅ |
**Dane:** czyta `team`, `AVATAR_ITEMS` / zapisuje `stars`, `missionsCompleted`, `unlockedItems` przez `onUpdateProfile`.
