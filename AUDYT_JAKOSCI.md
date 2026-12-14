# AUDYT_JAKOSCI.md — Kompleksowy audyt aplikacji i plan poprawy gier

> **Dokument referencyjny projektu `Gry_zabawy_angielski_dzieci` (Drużyna Słów)**  
> Data audytu: **2026-12-14** (stan kodu na commit `83607d5`)  
> Cel: Zidentyfikowanie błędów funkcjonalnych, luk dydaktycznych, problemów UX na telefonie oraz konkretnych sposobów podniesienia jakości wszystkich gier i aplikacji.  
> **Konwencja odwołań:** Każde zgłoszenie ma stały kod (`P1-01`…, `P2-01`…, `P3-01`…, `G-01`…, `PACZKA-Q1`…), dzięki czemu w kolejnych sesjach można zlecać wdrożenia pojedynczych punktów lub całych paczek.

---

## 1. Podsumowanie wykonawcze i metryki techniczne (stan na `2026-12-14`, commit `83607d5`)

**Ogólna ocena:** Aplikacja jest imponująco bogata funkcjonalnie jak na wersję MVP/1.0 — wszystkie 9 aktywnych lokacji planszy 2.5D oraz *Pajęczyna pająka Gitgita* posiadają własne, różnorodne mechaniki (CSS 3D, Canvas 2D, Phaser 4 + Matter.js, Three.js WebGL). Kompilacja TypeScript i Vite (`tsc -b && vite build`) oraz generowanie Service Workera PWA przechodzą czysto bez błędów (kod wyjścia `0`).

### Twarde metryki projektu
- **Kod źródłowy i dane:** ~13 400 linii TypeScript/TSX w `src/`, baza **`139` słówek** (`60` na poziomie 1, `62` na poziomie 2, `17` na poziomie 3) oraz **`32` zdań** w `SENTENCE_QUESTIONS_POOL`.
- **Rozmiar buildu produkcyjnego (`dist/`):**
  - `index-*.js`: **`1 830,54 kB`** (`492,11 kB` gzip) — zawiera cały silnik Phaser 4 + Matter.js ładowany zachłannie już na ekranie startowym!
  - `AirportFlightGame-*.js` (Three.js, lazy): `575,34 kB` (`145,25 kB` gzip)
  - `CastleMazeGame-*.js` (lazy): `33,31 kB` (`11,24 kB` gzip)
  - `BridgeBuilderGame-*.js` (lazy): `24,98 kB` (`8,38 kB` gzip)
  - `SnowballBattleGame-*.js` (lazy): `21,11 kB` (`7,38 kB` gzip)
  - `index-*.css`: `66,48 kB` (`11,31 kB` gzip)
  - **Precache PWA Workbox:** `14` wpisów, łącznie **`2 493,05 KiB`** (~2,5 MB pobierane przy pierwszym otwarciu na telefonie).

**Główne wnioski:** Największy skok jakości przyniosą **nie kolejne nowe lokacje**, lecz:
1. Usunięcie błędów krytycznych powodujących cichą utratę zapisanej wyprawy oraz „psucie” dydaktyki (zdradzanie odpowiedzi identycznym emoji lub polskim podpisem, niedziałające zadania ze słuchu przy wyciszeniu `🔇`).
2. Dopracowanie algorytmu `60/20/20`, statystyk `wordStats` i czystości bazy słówek oraz zdań.
3. Poprawa ergonomii dotyku (Mobile UX), balansu trudności oraz czyszczenia zasobów (WebGL/timery) w mini-grach.
4. Odchudzenie startowego pakietu JS o ok. **85%** poprzez leniwe ładowanie silnika Phaser/Rajdu.

---

## 2. Błędy krytyczne — Priorytet P1 (psują rozgrywkę, dydaktykę lub powodują utratę postępu)

### `P1-01` — Cicha utrata zapisanej wyprawy 2–4 graczy po odświeżeniu strony / ponownym otwarciu PWA — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/App.tsx:15-18`, `src/components/AdventureBoardScreen.tsx:97-112`
- **Mechanizm błędu:** `App.tsx` nie zapisuje w `localStorage` wybranej drużyny (`selectedIds`), poziomu fizyki (`physicsLevel`) ani stanu wyciszenia (`muted`). Po ponownym uruchomieniu aplikacji `selectedIds` zawsze ustawia się domyślnie na pierwszego bohatera (`[initial[0].id]`, np. samą Lili). Gdy dziecko kliknie `Ruszamy na Misję!` bez ręcznego ponownego wybrania dokładnie tej samej drużyny w identycznej kolejności, `AdventureBoardScreen` wykrywa niezgodność `saved.teamIds` z `teamIds`, tworzy nową pustą sesję `createInitialBoardSession(teamIds)` i w `useEffect` (`linia 111`) **natychmiast nadpisuje klucz `druzyna_slow_board_v1`**, bezpowrotnie kasując zebrane Klucze (`🔑`), postęp lokacji, pozycje pionków i Grzybki-Wiadomości.
- **Wpływ na 8-latka:** Dziecko wraca do gry po przerwie, klika duży żółty przycisk startu i niespodziewanie traci wszystkie zdobyte wcześniej Klucze do Zamku z całą drużyną.
- **Sugestia naprawy:** Zapisywać wybrane `selectedIds`, `physicsLevel` i `muted` w `localStorage` (np. `druzyna_slow_settings_v1`), a na `ProfileSelectScreen` pokazywać wyraźny przycisk `▶️ Kontynuuj zapisaną wyprawę (Klucze: X/3, Tura Y — Lili, Laura)` oraz wyświetlać ostrzeżenie przed rozpoczęciem nowej wyprawy, jeśli nadpisze ona istniejącą sesję innej drużyny.

### `P1-02` — Zdradzanie poprawnej odpowiedzi identycznym emoji w pytaniach wyboru (`choice`) na Poziomie 1 i 2 — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/data/vocabulary.ts:790-799` (`makeChoiceWebQuestion`), `src/components/SpiderWebModal.tsx:104-106`, `177-180` (`QuestionSolver`)
- **Mechanizm błędu:** Gdy `hideText === false` (czyli 100% pytań typu `choice` w `SpiderWebModal` na poziomach 1–2 oraz w Bramie #1 `CastleMazeGame` na poziomie 1), `makeChoiceWebQuestion` ustawia `emoji: word.emoji` (np. `🐱`) przy pytaniu `„Który obrazek pasuje do słowa »cat«?”`. `QuestionSolver` wyświetla nad odpowiedziami gigantyczne `🐱` (`text-5xl`), a poniżej znajdują się 4 kafelki z emoji i polskim podpisem — z których dokładnie jeden ma to samo `🐱 kot`. Dziecko dopasowuje obrazek do identycznego obrazka (`🐱 = 🐱`) **bez czytania angielskiego słowa i bez słuchania lektora**.
- **Wpływ na 8-latka:** Gra przestaje uczyć angielskiego słownictwa w najczęstszych zadaniach podróży (Pajęczyna) i w Zamku.
- **Sugestia naprawy:** W pytaniach tekstowo-obrazkowych („Który obrazek pasuje do słowa »cat«?”) w górnym boksie zamiast `word.emoji` wyświetlać wyraźnie samo angielskie słowo (jak robi to `Mission1Stage1.tsx:234-236`), albo odwrotnie: wyświetlać duży obrazek `🐱`, a na 4 przyciskach odpowiedzi umieszczać **angielskie słowa** (`cat`, `dog`, `frog`, `duck`) z odsłuchem po kliknięciu.

### `P1-03` — Pytania „tylko ze słuchu” (`hideText: true`) stają się nierozwiązywalne przy wyciszonym dźwięku (`🔇`) lub braku głosu TTS — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/utils/audio.ts:30`, `src/data/vocabulary.ts:784, 1122, 1192, 1227`, `src/components/SpiderWebModal.tsx`, `src/components/Mission1Stage1.tsx:233`, `src/components/Mission1Stage2Web.tsx:392`, `src/components/minigames/BridgeBuilderGame.tsx:201`, `src/components/minigames/AirportFlightGame.tsx:373`, `src/components/minigames/SnowballBattleGame.tsx:255`
- **Mechanizm błędu:** Po włączeniu wyciszenia `🔇` (np. w samochodzie, przy stole, wieczorem) `speakEnglish()` kończy działanie na pierwszej linii (`if (isMuted) return`), ale żaden generator ani komponent quizowy nie uwzględnia tego przy `hideText`. Na Poziomie 2 i 3 dziecko widzi komunikat `„Posłuchaj lektora i wskaż pasujące słowo”` lub `„🎧 Posłuchaj uważnie!”` i nic nie słyszy — nie ma żadnego tekstu do przeczytania ani przycisku odsłonięcia napisu (wyjątkiem jest `OwlFlashlightGame.tsx:263`, który ma przycisk `👁️ Napis`). To samo dzieje się na urządzeniach bez zainstalowanego głosu TTS.
- **Wpływ na 8-latka:** Blokada przejścia gry albo zgadywanie na ślepo, które nabija błędy w `wordStats` i zniechęca dziecko.
- **Sugestia naprawy:** Gdy `getMuted() === true` lub w przeglądarce brak aktywnych głosów angielskich `en-*`, automatycznie wyłączać ukrywanie tekstu (pokazywać słowo pisane z czytelną etykietą `🔇 Tryb bez głosu`), a dodatkowo w każdym trybie ze słuchu udostępnić awaryjny przycisk `👁️ Pokaż napis`.

### `P1-04` — Przycisk `👁️ Podpowiedź` w Lotnisku 3D i Bitwie na Śnieżki zamienia grę w dopasowywanie polskiego do polskiego (bez kary dla `3⭐`) — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/components/minigames/AirportFlightGame.tsx:225, 376-380, 403-414`, `src/components/minigames/SnowballBattleGame.tsx:258-262, 284-295, 307`, `src/components/minigames/RiverFishingGame.tsx:262`, `src/components/minigames/PineBasketGame.tsx:355`
- **Mechanizm błędu:** Kliknięcie `Podpowiedź` ustawia `hintRevealed = true`, co **jednocześnie** dopisuje polskie tłumaczenie w nagłówku (`cat (kot)`) oraz włącza polskie napisy pod wszystkimi 3 bramkami 3D / wszystkimi 3 bałwankami (`🐱 kot`, `🐶 pies`, `🐸 żaba`). Dodatkowo w *Łowieniu Rybek* i *Leśnym Koszyku* na Poziomie 1 polskie słowo `(kot)` wisi w nagłówku od samego początku rundy. Dziecko czyta wyłącznie po polsku, zalicza odpowiedź jako `correct_first_try` (+28% mastery) i dostaje pełne `3⭐`.
- **Wpływ na 8-latka:** Zamiast uczyć się angielskiego słowa z lektorem i obrazkiem, dziecko klika przycisk `Podpowiedź` i rozwiązuje łatwe dopasowanie „kot → kot”.
- **Sugestia naprawy:** Wprowadzić stopniowaną pomoc: na starcie pokazywać wyłącznie angielskie słowo + lektor (obrazek w grze sam pełni rolę wizualnego znaczenia!). Kliknięcie `Podpowiedź` powinno najpierw przeczytać słowo wolniej i wskazać kategorię / pierwszą literę lub pokazać samo słowo angielskie (w trybie ze słuchu), a pełne tłumaczenie polskie odkrywać dopiero po błędzie lub przy jawnym koszcie (zapis próby jako `correct_after_mistake`).

### `P1-05` — Zepsute odsłanianie podpowiedzi literowej w zadaniach pisowni (`QuestionSolver`) po błędnym wpisie — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/components/SpiderWebModal.tsx:33-36, 131-148, 374-377`, `src/components/LocationChallengeModal.tsx:139-142`, `src/components/minigames/CastleMazeGame.tsx:216-219`
- **Mechanizm błędu:** Po błędnym wpisaniu słowa (np. `kote` zamiast `cat`) rodzic zwiększa `revealedPrefixCount` (`+1`), ale `QuestionSolver` nie czyści błędnego `typedAnswer` (resetuje go tylko przy zmianie `question.id`). W okienkach podpowiedzi warunek to `const hinted = !typedChar && i < revealedPrefixCount` (`linia 133`), więc błędne litery wpisane przez dziecko **zasłaniają żółte okienko podpowiedzi** (`C`), dopóki dziecko ręcznie nie skasuje całego wyrazu klawiszem `⌫`. Ponadto ręczne wpisanie liter w `<input>` czyści `usedBankIndices` (`linia 196`), przez co dziecko może kliknąć w te same litery w banku liter ponownie.
- **Wpływ na 8-latka:** Dziecko dostaje komunikat o podpowiedzi, ale jej nie widzi pod swoimi błędnymi literami — musi wielokrotnie klikać `⌫`.
- **Sugestia naprawy:** Po błędnej odpowiedzi (`onWrong`) automatycznie czyścić błędny wpis (lub ustawiać `typedAnswer` na odsłonięty prefiks `expectedClean.slice(0, revealedPrefixCount)`) oraz wyliczać `usedBankIndices` dynamicznie z bieżącego `typedAnswer`, a okienkom dodać delikatną animację ostrzegawczą (`shake`).

### `P1-06` — Błędne przypisanie statystyk `wordStats` w 7 z 32 zdań (22% puli `SENTENCE_QUESTIONS_POOL`) — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/data/vocabulary.ts:326-337, 391-402, 419-443, 497-521, 590-601`
- **Mechanizm błędu:** Pole `wordId` w 7 zdaniach wskazuje na rzeczownik podany już w gotowej części zdania zamiast na słowo sprawdzane w luce (`answer`):
  1. `sent_l1_frog` (`„The frog is ___.”`, `answer: 'green'`) → zapisuje postęp dla `ani_frog` zamiast `col_green`.
  2. `sent_l1_banana` (`„The banana is ___.”`, `answer: 'yellow'`) → zapisuje `foo_banana` zamiast `col_yellow`.
  3. `sent_l2_parrot` (`„Look! That colourful parrot can ___ high!”`, `answer: 'fly'`) → zapisuje `ani_parrot` zamiast `act_fly`.
  4. `sent_l2_spider` (`„A big spider has got ___ legs.”`, `answer: 'eight'`) → zapisuje `ani_spider` zamiast `num_eight`.
  5. `sent_l2_on_table` (`on`), `sent_l2_under_bed` (`under`), `sent_l3_in_box` (`in`) → sprawdzają przyimki miejsca (których nie ma w `VOCABULARY_POOL`!), a błędy i trafienia dopisują do słówek `hou_table` (stół), `hou_bed` (łóżko) i `clo_glasses` (okulary).
- **Wpływ na 8-latka:** *Osobisty Słowniczek* i dobór `60/20/20` błędnie oznaczają słówka (np. dziecko nie umiało przyimka `under`, a gra każe mu powtarzać słówko `bed`).
- **Sugestia naprawy:** Przypisać poprawne `wordId` (`col_green`, `col_yellow`, `act_fly`, `num_eight`) oraz dodać kategorię `prepositions` (`in`, `on`, `under`, `behind`, `next to`) do `VOCABULARY_POOL` ze spójnymi ikonkami poglądowymi.

### `P1-07` — Niezawodność lektora Web Speech API (pusta lista głosów przy starcie, ucinanie mowy po `cancel()`, zawieszanie kolejki) — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/utils/audio.ts:29-51`
- **Mechanizm błędu:** (1) `speechSynthesis.getVoices()` w Chrome/Android/Safari podczas pierwszych wywołań po starcie aplikacji zwraca `[]` zanim nadejdzie zdarzenie `voiceschanged`; brak przypisanego `utterance.voice` na telefonie z polskim systemem potrafi uruchomić polski głos czytający angielskie słowa z polską fonetyką lub zamilknąć na pierwszym pytaniu; (2) synchroniczne wywołanie `window.speechSynthesis.cancel()` i natychmiastowe `speak(utterance)` w tej samej klatce w silnikach WebKit/Chromium często gubi nową kwestię; (3) brak `speechSynthesis.resume()` po uśpieniu zakładki na telefonie.
- **Wpływ na 8-latka:** Brak głosu na pierwszym pytaniu po starcie albo ucinanie wymowy przy szybkim kliknięciu przycisku `Wolniej`.
- **Sugestia naprawy:** Wprowadzić inicjalizację i cache głosów na `speechSynthesis.onvoiceschanged` (preferując wyraźne głosy `en-GB`/`en-US`), dodać ~40 ms opóźnienia między `cancel()` a `speak()` z anulowaniem starszego tokena oraz wywołanie `speechSynthesis.resume()` przed odtwarzaniem.

---

## 3. Błędy ważne — Dydaktyka, Słownik, Logika i Wycieki Zasobów (Priorytet P2)

### `P2-01` — Zduplikowane, sprzeczne i mylące emoji w `vocabulary.ts` powodujące niejednoznaczne pytania — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/data/vocabulary.ts:53-276`, `src/data/avatarItems.ts:45`, `src/components/minigames/RiverFishingGame.tsx:72`
- **Zweryfikowane kolizje w bazie 139 słówek:**
  - **4 pary identycznych emoji:**
    - `🧥` = `jacket` (kurtka) **i** `coat` (płaszcz)
    - `☀️` = `sun` (słońce) **i** `sunny` (słonecznie)
    - `🏞️` = `river` (rzeka) **i** `lake` (jezioro — ta sama kategoria `nature` i ten sam poziom `2`!)
    - `🖍️` = `draw` (rysować) **i** `crayon` (kredka)
    W `makeChoiceWebQuestion` (`linia 781`) oraz `generateFuelQuestions` (`linia 1188`) brak deduplikacji emoji (inaczej niż w `getMiniGameDistractors`), więc dwa identyczne obrazki mogą wystąpić obok siebie w jednym pytaniu! Co więcej, w pisowni na poziomie 3 (`QuestionSolver:124` ukrywa `meaningPl`) dziecko widzi samo `☀️` lub `🧥` i nie wie, czy ma wpisać `sun`/`sunny` albo `jacket`/`coat`.
  - **Zamienione czapki i sprzeczność z kreatorem awatara:** W `vocabulary.ts:170-171` słowo `hat` (czapka) ma `🧢`, a `cap` (czapka z daszkiem) ma `👒` (kapelusz damski), podczas gdy w `avatarItems.ts:45` `🧢` jest podpisane jako `Cap — Czapka z daszkiem`.
  - **Mylące piktogramy:** `hou_table` (stół) ma emoji krzesła `🪑` (w pisowni dziecko wpisze `chair`!), `hou_chair` ma fotel lotniczy `💺`, `sch_desk` (ławka) ma pień drewna `🪵`, `sch_rubber` (gumka) ma plaster `🩹`, `car_roof` (dach) ma namiot `⛺`. Z kolei w `RiverFishingGame` przeszkoda „stary but” używa `🥾`, czyli identycznego emoji co słówko `clo_boots` (`boots`), które może pojawić się jako rybka-dystraktor!
- **Sugestia naprawy:** Rozdzielić wszystkie 4 duplikaty (np. `coat` → `🧥`/`🥼` lub prosty piktogram SVG, `lake` → `🛶`/`💧`, `draw` → `🎨`, `sunny` → `🌤️`), zamienić `hat` (`🎩`/`👒`) z `cap` (`🧢`), wykluczyć `🥾` z dystraktorów *Łowienia Rybek*, a w pisowni przy niejednoznacznych ikonach zawsze pokazywać `meaningPl` lub dedykowaną ikonę SVG (szczególnie dla `table`/`desk`/`rubber`).

### `P2-02` — Algorytm 60/20/20 (`selectAdaptiveWords`) blokuje nowe słówka przy `count = 3` (Zamek) i opóźnia Poziom 2–3 — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/utils/wordMastery.ts:131-151, 193-195`, `src/data/vocabulary.ts:120-276`
- **Mechanizm błędu:**
  1. Dla `count = 3` (np. 3 Magiczne Bramy Zamku lub 3 pytania na przystanku) wzór `targetMastered = Math.round(3 * 0.6) = 2` i `targetWeak = Math.max(1, Math.round(3 * 0.2)) = 1` daje **`targetNew = Math.max(0, 3 - 2 - 1) = 0`**. Gdy dziecko ma już min. 2 znane i 1 słabsze słowo, tryby 3-pytaniowe nigdy nie losują nowych słówek.
  2. Lista `freshOrdered` (`linie 147-151`) ustawia sztywno najpierw **wszystkie 60 słów Poziomu 1**, potem **wszystkie 62 słowa Poziomu 2**, a dopiero na końcu **`17` słów Poziomu 3**. Dziecko ustawione na `Poziom 3 (Wyzwanie)` przez dziesiątki gier dostaje jako „nowe” wyłącznie podstawowe słowa Poziomu 1 (`cat`, `red`, `one`). Dodatkowo Poziom 3 ma tylko 17 słów (`12%` całej bazy).
  3. Komparatory `.sort((a, b) => ... + (Math.random() - 0.5) * 4000)` (`linie 134, 143`) naruszają przechodniość sortowania w V8.
- **Sugestia naprawy:** Zastąpić losowy komparator deterministycznym kluczem losowym (`Schwartzian transform`); w `freshOrdered` preferować poziom wybrany w profilu (np. 70% nowych z docelowego poziomu + 30% niższych); rozbudować Poziom 3 z 17 do ok. 45 słówek; przy `count <= 3` losować podział `weak`/`new` probabilistycznie.

### `P2-03` — Zawyżona skuteczność `✓ correct/seen` w `WordDictionaryModal` mimo wielu błędów w tym samym pytaniu — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/utils/wordMastery.ts:34-74`, `src/components/WordDictionaryModal.tsx:258`
- **Mechanizm błędu:** Każdy błędny klik wywołuje `recordWordAttempt(..., { outcome: 'mistake' })`, które dla znanego wcześniej słowa (`prev.seen >= 1`) nie podnosi `seen` (`Math.max(prev.seen, 1)`), natomiast poprawne dokończenie tego samego pytania chwilę później wywołuje `correct_after_mistake`, które podbija **zarówno `seen + 1`, jak i `correct + 1`**. W rezultacie słowo z 5 błędami potrafi mieć w Słowniczku zapis `✓ 3/3` (pozornie 100% skuteczności obok odznaki `Błędy: 5`). Przy pierwszym spotkaniu słowa (`prev.seen === 0`) błąd ustawia `seen = 1`, a poprawka w tym samym pytaniu podbija `seen = 2`, licząc jedno pytanie jako dwie ekspozycje.
- **Sugestia naprawy:** Zapisać wynik pytania pojedynczym wywołaniem po zakończeniu rundy/pytania (z liczbą błędów w tym pytaniu) albo śledzić osobno `firstTryCorrect` i w Słowniczku wyświetlać czytelne `Bez błędu: X/Y`.

### `P2-04` — Wyciek pamięci GPU / WebGL w *Chmurnym Lotnisku 3D* oraz ponowne naliczanie błędu na już wykreślonej bramce — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/components/minigames/FlightCanvas3D.tsx:502-513, 790-811, 844-852`
- **Mechanizm błędu:**
  1. `clearWaveObjects()` przy każdej fali zwalnia wyłącznie tekstury `activeTextures`, ale **nie wywołuje `.dispose()` na geometriach (`TorusGeometry`, `SphereGeometry`, `BoxGeometry`) ani materiałach (`MeshLambertMaterial`, `SpriteMaterial`)**, a przy unmount sceny (`linie 844-852`) nie zwalnia zasobów tła, wysp, chmur ani modelu samolotu. Na iOS Safari i słabszych telefonach wielokrotne loty prowadzą do wycieku pamięci GPU / utraty kontekstu WebGL.
  2. W kolizji bramek (`linie 792-800`) przekreślone po błędzie, wyszarzone bramki (`g.option.eliminated === true`) nadal zachowują aktywny hitbox — wlecenie w przekreśloną bramkę podczas ponownego nalotu **po raz drugi nabija błąd w `totalMistakes` i obniża `mastery`**.
- **Sugestia naprawy:** Dodać pomocnik `disposeObject3D(root)`, współdzielić stałe geometrie między falami, obsłużyć zdarzenie `webglcontextlost`, a przy `g.option.eliminated` traktować przelot jak nawrót bez naliczania drugiego błędu.

### `P2-05` — Nieczyszczone timery `setTimeout` przy wyjściu z mini-gier (`← Plansza`) potrafią dopisać nagrodę bez zużycia energii `⚡` — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/components/minigames/RiverFishingGame.tsx:148, 176-198`, `OwlFlashlightGame.tsx:139-164`, `MeadowButterfliesGame.tsx:99-128`, `BridgeBuilderGame.tsx:85-96`, `SpiderWebModal.tsx:340-359`, `LocationChallengeModal.tsx:87-123`, `Mission1Stage1.tsx:116-128`, `Mission1Stage2Web.tsx:128-152`
- **Mechanizm błędu:** W odróżnieniu od `SnowballBattleGame` i `CastleMazeGame`, powyższe komponenty uruchamiają `window.setTimeout` bez czyszczenia w `useEffect` przy odmontowaniu. Jeśli gracz po ostatnim pytaniu (w oknie 520–780 ms) kliknie `← Plansza` lub `Wycofaj się`, callback wykona się po zamknięciu modalu — przyzna gwiazdki i przedmiot w profilu, nie wywołując `recordLocationCompletion` na planszy (energia `⚡` pozostaje nienaruszona). Ponadto w `SpiderWebModal.tsx:354` `+5 ⭐` zapisuje się zanim gracz kliknie `Idziemy dalej!`.
- **Sugestia naprawy:** Wydzielić bezpieczny rejestr timerów (`useSafeTimeouts`) czyszczony przy odmontowaniu komponentu oraz przyznawać nagrodę w *Pajęczynie* atomowo z zejściem z modalu.

### `P2-06` — Tryby „Szybki test” na ekranie startowym pozwalają w kilka minut odblokować całą garderobę bez grania na planszy — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/components/ProfileSelectScreen.tsx:253-285`, `src/App.tsx:92-128`, `src/components/minigames/CastleMazeGame.tsx:247-269, 460-469`, `src/components/Mission1Flow.tsx:50-64`
- **Mechanizm błędu:** Deweloperskie przyciski `🕸️ Szybki test: Pajęczyna` i `🏰 Szybki test: Labirynt` stoją na głównym ekranie obok `Ruszamy na Misję!`. W szczególności `CastleMazeGame` w `isQuickTest` przyznaje `+10..23 ⭐`, gwarantowany przedmiot ze skrzyni i ma przycisk `🔄 Nowy labirynt`, dzięki czemu jedno dziecko (zawsze `activeTeam[0]`) może w 3 minuty odblokować wszystkie 11 unikalnych ubrań/zwierzaków omijając Klucze i Planszę, po czym skrzynie w głównej grze przestają dawać jakiekolwiek przedmioty.
- **Wpływ na 8-latka:** Znika motywacja do zbierania 3 Kluczy i współpracy z drużyną na planszy, a gracze 2–4 w ogóle nie biorą udziału w `quick_castle`.
- **Sugestia naprawy:** Przenieść szybkie testy do zwijanego panelu `⚙️ Strefa Treningowa (bez Kluczy)` — nadal utrwalają słówka w `wordStats` i dają drobne `+2..3 ⭐` treningowe, ale unikalne nagrody ze skrzyń zostawić wyłącznie dla prawdziwych wypraw na Planszy Przygody.

### `P2-07` — W *Moście nad Rzeką* budżet startowy (`8🪵 + 12🔩`) pozwala zbudować pełną kratownicę z podpowiedzi nawet przy `0/4` z angielskiego — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/components/minigames/BridgeBuilderGame.tsx:31-33, 41-42`, `src/components/minigames/BridgePhysicsCanvas.tsx:62-78`
- **Mechanizm błędu:** Wzorcowa kratownica `HINT_TEMPLATE` wymaga dokładnie **`4` desek drogi i `11` wsporników**. Tymczasem gracz otrzymuje na starcie aż **`8` desek i `12` wsporników** przed rozwiązaniem któregokolwiek pytania z angielskiego! Dodatkowe materiały za poprawne odpowiedzi (`+1🪵 +2🔩`) są więc zbędne, co osłabia zasadę z `CEL_PROJEKTU.md` („angielski jest paliwem do fizycznej zabawy”). Dodatkowo quiz wykorzystuje `generateFuelQuestions` zamiast puli tematycznej mostu.
- **Sugestia naprawy:** Ustawić startowy budżet na **`4🪵 + 7🔩`** (na poziomie 1 z filarem wystarczy na prosty most, ale na poziomie 2–3 do zbudowania trójkątnej kratownicy trzeba zdobyć dodatkowe wsporniki w quizie angielskim) oraz dodać `+1 ⭐` bonusu inżynierskiego za oszczędne użycie materiałów.

### `P2-08` — Zbyt małe punkty zaczepienia mostu na telefonie (~21 px) oraz ryzyko gestu „Wstecz” przy naciąganiu procy na Śnieżnym Wzgórzu — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/components/minigames/BridgePhysicsCanvas.tsx:251, 278`, `src/components/minigames/SnowballPhysicsCanvas.tsx:27, 327-331, 742-773`
- **Mechanizm błędu:**
  1. W *Moście nad Rzeką* canvas `860×440` na ekranie `375 px` skaluje się do ~`325 px` (`~0,38×`). Promień łapania węzła `maxDist = 28` daje realnie **`~10,6 px` promienia (~21 px średnicy)** — ponad 2× mniej niż wygodny cel dotykowy dla 8-latka (`44×44 px`).
  2. W *Bitwie na Śnieżki* proca stoi przy `SLING_X = 148` (~55 px od lewej krawędzi na telefonie), a instrukcja każe ciągnąć **w lewo i w dół**. Na iOS i Androidzie z nawigacją gestami pociągnięcie przy lewej krawędzi łatwo wywołuje systemowy gest „Wstecz” albo kończy się na ramce telefonu przed pełnym naciągiem (`maxPull = 135`).
  3. W `SnowballPhysicsCanvas.tsx:742-773` jeśli spadający fort przewróci w tej samej klatce sąsiedniego błędnego bałwanka oraz właściwego bałwanka, pętla najpierw rejestruje **błąd językowy**, a ułamek milisekundy później zwycięstwo w rundzie.
- **Sugestia naprawy:** Powiększyć promień łapania węzłów mostu do `44` i rysowane węzły do `11 px`; w *Bitwie na Śnieżki* przesunąć procę lekko w prawo (`SLING_X = 185`) z możliwością wygodnego naciągu w dowolnym miejscu lewej połowy sceny oraz przed pętlą kar sprawdzać, czy w bieżącej klatce został trafiony `isTarget === true`.

### `P2-09` — Niespójne zasady oceny `1–3 ⭐`, brak wpływu `physicsLevel` w *Motylkowych Parach* i jednostronne naliczanie błędu pary — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/components/Mission1Stage1.tsx:530`, `src/components/minigames/MeadowButterfliesGame.tsx:29-46, 133-140, 174-175`, `CastleMazeGame.tsx:245`, `BridgeBuilderGame.tsx:122`, `RiverFishingGame.tsx:186`
- **Mechanizm błędu:**
  1. W *Leśnym Rajdzie* (`Mission1Stage1.tsx:530`) ocena lokacji `1–3 ⭐` zależy wyłącznie od liczby gwiazdek zebranych autem (`>= 12 → 3⭐`), całkowicie ignorując błędy popełnione w 9 pytaniach quizu! W pozostałych grach `3⭐` wymaga `0` błędów (6 gier) lub `<= 1` błędu (Zamek, Most).
  2. W *Motylkowych Parach* (`MeadowButterfliesGame`) `physicsLevel` zmienia jedynie tekst w nagłówku (`Spokojne łąki` / `Letni wietrzyk` / `Szybkie motyle`), nie wpływając na mechanikę; błąd w parze obciąża wyłącznie słowo z prawej kolumny (`rightWord`), dzięki czemu `leftWord` dostaje później `correct_first_try`; ponadto filtr unikalnych emoji po fakcie może skrócić grę z 6 do 5 par.
- **Sugestia naprawy:** Powiązać `masteryStars` w *Leśnym Rajdzie* również z liczbą błędów quizu; w *Motylkowych Parach* dobierać gwarantowane 6 unikalnych emoji, zapisywać błąd dla obu słów z pomylonej pary i powiązać `physicsLevel` np. z liczbą par w fali lub delikatnym ruchem kart.

### `P2-10` — *Nocna Latarka* pozwala klikać obiekty w ciemności bez świecenia, a w *Labiryncie* na Poziomie 3 duszki wyskakują z kwadratowej mgły — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/components/minigames/OwlFlashlightGame.tsx:309-349`, `src/components/minigames/CastleMazeCanvas.tsx:403-410, 730-783`
- **Mechanizm błędu:**
  1. W *Nocnej Latarce* wszystkie 6 ukrytych obiektów ma widoczną iskierkę `✨`, `opacity-25` i aktywne kliknięcie mimo braku oświetlenia (`beamOverlay` ma `pointer-events-none`). Na komputerze można klikać na ślepo bez przesuwania latarki, a na telefonie pierwsze dotknięcie ekranu w celu włączenia latarki potrafi od razu kliknąć ukryty przycisk pod palcem i nabić błąd.
  2. W *Labiryncie Zamku Skarbów* na `physicsLevel === 3` patrole (`👻`, `🐉`, prędkość do `1.8 kom./s`) rysowane są **pod** ciemnymi kwadratami mgły wojny (`0.88` dla pól poza zasięgiem `1.68` komórki), przez co mogą wyskoczyć tuż przed bohaterem z czasem reakcji poniżej `0,7 s`.
- **Sugestia naprawy:** W *Nocnej Latarce* zablokować wybór nieoświetlonego obiektu (pierwsze dotknięcie tylko włącza światło, a złapanie działa na obiekcie podświetlonym `isLit` lub przyciskiem `🔦 Złap w świetle latarki`); w *Labiryncie* zastąpić ostre kwadraty mgły gładką winietą pochodni oraz dodać ostrzegawczą poświatę oczu patrolu na dystansie `2.5` komórki.

### `P2-11` — Długość *Leśnego Rajdu* w trybie 2–4 graczy i brak pauzy w trakcie jazdy autem — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/components/CarDriveGame.tsx:60, 83-95, 1294`, `src/components/Mission1Stage1.tsx:63, 110`
- **Mechanizm błędu:** (1) Bak w `Mission1Stage1` zaczyna od `50%`, a 4 poprawne odpowiedzi po `+15%` zatrzymują się na `Math.min(100, prev + 15)`, więc czwarte pytanie daje zaledwie `+5%` (`95% → 100%`). (2) `100%` paliwa oznacza `150 sekund` jazdy + po `+8 s` za każdy kanister na okrążeniach = ponad **3 minuty jazdy + 9 pytań** dla jednego gracza, co w drużynie 3–4 osobowej wydłuża czekanie pozostałych dzieci do ~4–5 minut na jedną kolejkę. (3) Brak przycisku `Pauza` i obsługi `visibilitychange` — zablokowanie telefonu w trakcie jazdy zużywa całe paliwo w tle.
- **Sugestia naprawy:** W trybie Planszy Przygody (`onCompleteSinglePlayer`) skrócić przejazd do dynamicznych ~60–90 s (z bonusem paliwowym zwiększającym mnożnik gwiazdek lub czas Turbo zamiast mnożenia minut czekania), wyrównać skalę `40% + 4 × 15% = 100%` oraz dodać przycisk `⏸️ Pauza` z auto-pauzą na `document.hidden`.

### `P2-12` — Ogromny pakiet startowy JS (`1,83 MB` / `492 kB` gzip) przez statyczny import Phasera na ekranie wyboru profilu — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/App.tsx:7-8`, `src/components/AdventureBoardScreen.tsx:49`, `src/components/Mission1Stage1.tsx:7`, `src/components/CarDriveGame.tsx:2`
- **Mechanizm błędu:** Mimo że 4 duże mini-gry korzystają już z `React.lazy`, `CarDriveGame.tsx` importuje `phaser` statycznie i jest wciągany bezpośrednio przez `Mission1Stage1` → `AdventureBoardScreen` → `App.tsx`. Telefon musi pobrać i sparsować cały silnik Phaser 4 + Matter.js jeszcze przed wyświetleniem ekranu startowego Lili i Laury.
- **Sugestia naprawy:** Wydzielić `AdventureBoardScreen`, `Mission1Flow` i `CarDriveGame` do `React.lazy` oraz skonfigurować chunkowanie `phaser` i `three` w `vite.config.ts` — pakiet startowy zmniejszy się z **`1,83 MB` do ok. `200–240 kB`** (~8× szybsze otwieranie na telefonie). *(Wdrożono w `D-021` poprzez `React.lazy` + `Suspense` i `build.rolldownOptions.output.codeSplitting.groups`: główny chunk `index-*.js` spadł do **`143,52 kB`**, tj. `41,77 kB` gzip!)*

---

## 4. Architektura, PWA, Testy i Funkcje Utrzymaniowe (Priorytet P3)

### `P3-01` — Braki w konfiguracji PWA na iOS/Androidzie oraz blokada zoomu dostępności w `index.html` — ✅ wdrożono (2026-12-14)
- **Gdzie:** `vite.config.ts:14-39`, `index.html:5-8`, `public/`
- **Problem:** (1) Manifest i `index.html` wskazują wyłącznie na `icon.svg`. iOS Safari potrzebuje `<link rel="apple-touch-icon" href="apple-touch-icon.png">` (`180×180`), a Android WebAPK preferuje rastrowe ikony PNG `192×192` i `512×512` (`any` + `maskable`); (2) atrybuty `maximum-scale=1.0, user-scalable=no` w `index.html` pogarszają dostępność (wystarczy obecne `touch-action: manipulation` w `src/index.css`); (3) `registerType: 'autoUpdate'` nie ma włączonego `clientsClaim`/`skipWaiting` ani powiadomienia o nowej wersji, co utrudnia odświeżanie PWA na fizycznych telefonach po publikacji na GitHub Pages.
- **Sugestia naprawy:** Wygenerować `pwa-192.png`, `pwa-512.png` i `apple-touch-icon.png`, ustawić `workbox: { cleanupOutdatedCaches: true, clientsClaim: true, skipWaiting: true }` + lekki komunikat aktualizacji oraz usunąć `user-scalable=no`. *(Wdrożono w `D-021`: 4 ikony PNG w `public/`, odblokowany viewport + meta Apple, Workbox + `PwaUpdateBanner.tsx`.)*

### `P3-02` — Duplikacja logiki w 9 mini-grach i monolityczne komponenty (`1000–1724` linii) — ✅ wdrożono (2026-12-14)
- **Gdzie:** `AdventureBoardScreen.tsx` (`1724` linii), `CarDriveGame.tsx` (`1533`), `vocabulary.ts` (`1280`), `CastleMazeCanvas.tsx` (`1096`), `BridgePhysicsCanvas.tsx` (`1000`), `FlightCanvas3D.tsx` (`979`), `src/components/minigames/*.tsx`
- **Problem:** Każda mini-gra powiela `shuffleLocal`, `latestProfileRef`, ekran końcowy nagrody/klucza/przedmiotu, logikę `getRewardableItems`, przyciski `Posłuchaj` / `Wolniej` oraz wzór na `masteryStars`. Utrudnia to spójne zmiany (np. wprowadzenie stopniowanych podpowiedzi czy efektów świętowania wymaga modyfikacji 8–9 plików).
- **Sugestia naprawy:** Wydzielić współdzielone moduły: `<MiniGameRewardScreen />`, `<AudioPromptBar />` (obsługujący `muted` i stopniowaną podpowiedź) oraz hook `useMiniGameSession(player, onUpdateProfile)`, a `vocabulary.ts` podzielić na `words.ts`, `sentences.ts` i `questionGenerators.ts`. *(Wdrożono wydzielenie `src/utils/shuffle.ts`, `useMiniGameProfile.ts`, `AudioPromptBar.tsx` i `MiniGameRewardScreen.tsx` we wszystkich minigrach i `vocabulary.ts`/`wordMastery.ts`/`castleMazeGenerator.ts` wg `D-021`.)*

### `P3-03` — Brak automatycznych testów jednostkowych i walidatora słownika — ✅ wdrożono (2026-12-14)
- **Gdzie:** `package.json`, `.github/workflows/deploy.yml`
- **Problem:** Brak `vitest` i `eslint`. Przy ręcznym dopisywaniu słówek lub zadań łatwo o duplikat emoji, rozjechane `wordId` w zdaniu albo regresję w `selectAdaptiveWords` lub `generateCastleMaze`.
- **Sugestia naprawy:** Dodać lekki zestaw testów `Vitest` (~30 testów działających w <1 s w CI przed deployem): spójność ID i unikalność emoji w `vocabulary.ts`, zgodność `wordId <-> answer` w `SENTENCE_QUESTIONS_POOL`, proporcje `selectAdaptiveWords` dla `count = 1..6`, przechodniość każdego labiryntu BFS oraz migrację `storage.ts`.

### `P3-04` — Brak eksportu / kopii zapasowej profilu dziecka (`localStorage`) — ✅ wdrożono (2026-12-14)
- **Gdzie:** `src/utils/storage.ts`
- **Problem:** Wyczyszczenie danych Safari/Chrome lub zmiana telefonu powoduje bezpowrotną utratę gwiazdek, odblokowanych strojów i całego *Osobistego Słowniczka* dziecka.
- **Sugestia naprawy:** Dodać w oknie edycji bohatera przycisk eksportu/importu profilu do pliku `.json` lub krótkiego kodu przenoszenia / QR (100% lokalnie, zero backendu — naturalny krok przed `D-004`). *(Wdrożono w `D-021`: `normalizeProfile`, `exportProfilesBackup`, `parseProfilesBackup`, `mergeImportedProfiles` oraz `ProfileBackupModal.tsx` pod przyciskiem `💾 Kopia`.)*

---

## 5. Przegląd i ocena jakości wszystkich 10 gier / trybów (Karty Gier `G-01`..`G-10`)

Legenda ocen: skala **1–5 ⭐** osobno dla **Zabawy**, **Dydaktyki** i **Mobile UX**.

| ID | Gra / Moduł | Zabawa | Dydaktyka | Mobile UX | Co działa świetnie | Najlepsze usprawnienia na 8 lat |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **`G-01`** | **Plansza Przygody 2.5D + Grzybki**<br>`AdventureBoardScreen.tsx`, `MushroomModal.tsx` | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | Płynna kamera `rAF` z bezwładnością i `pinch-to-zoom`, pasek `Idź obok:` pod kciuk, sympatyczne Grzybki-Wiadomości ze zwrotami EN. | 1) Naprawa zapisu drużyny (`P1-01`).<br>2) **Uroczysty finał drużynowy** po Zamku (wspólny portret 1–4 bohaterów w koronach + suma słówek).<br>3) Losowe **Złote Pola / Tęczowe Bonusy** („Dziś na Łące 2× ⭐!”) zachęcające do planowania trasy. |
| **`G-02`** | **Pajęczyna pająka Gitgita**<br>`SpiderWebModal.tsx`, `Mission1Stage2Web.tsx` | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | Klimatyczna ilustracja Gitgita, 3 formaty pytań, 2-wierszowy formularz pisowni mieszczący się na 375 px, pomoc kolegi z drużyny. | 1) Usunięcie zdradzającego emoji (`P1-02`) i naprawa podpowiedzi literowej (`P1-05`).<br>2) **„Złota nitka” powtórki** — błędne słówko wraca raz jeszcze pod koniec tej samej Pajęczyny.<br>3) Krótkie angielskie dymki Gitgita (*„Almost!”*, *„Nice spelling!”*). |
| **`G-03`** | **Leśny Rajd**<br>`Mission1Stage1.tsx`, `CarDriveGame.tsx` | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | Satysfakcjonujące 3-punktowe zawieszenie Matter.js, skok całego auta, portret Lili/Laury w czapce, skrzynie, rampy i pasy Turbo. | 1) Skrócenie jazdy turowej na planszy do ~75 s + `Pauza` (`P2-11`).<br>2) Powiązanie `masteryStars` z wynikami quizu (`P2-09`).<br>3) **Angielski w samej jeździe** — rozwidlenie z dwoma bramkami słownymi (poprawny znak daje Turbo, błędny kieruje na błoto!). |
| **`G-04`** | **Chmurne Lotnisko 3D**<br>`AirportFlightGame.tsx`, `FlightCanvas3D.tsx` | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ | Prawdziwy widok 3D zza ogona samolotu, przebudowa fal bez resetu WebGL, Tęczowa Brama Mety, przycisk `Pauza`. | 1) Cleanup geometrii/materiałów i wyłączenie kolizji wykreślonej bramki (`P2-04`) + stopniowana `Podpowiedź` (`P1-04`).<br>2) Zmiana liniowych strzałek `[← ↑ ↓ →]` na ergonomiczny krzyżak D-pad / wirtualny wolant.<br>3) **Finałowe pierścienie z literami** układające krótkie słowo przed metą. |
| **`G-05`** | **Most nad Rzeką**<br>`BridgeBuilderGame.tsx`, `BridgePhysicsCanvas.tsx` | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ | Genialna fizyka kratownicy z kolorami naprężeń na żywo, `🔧 Popraw most` bez utraty projektu, czytelny szablon Warrena. | 1) Większy promień chwytu węzłów na telefonie `28 → 44` (`P2-08`).<br>2) Balans budżetu `4🪵 + 7🔩`, żeby quiz dawał potrzebne wsporniki (`P2-07`) + tematyczne pytania.<br>3) **3 pojazdy testowe o różnej masie** (łazik → van → ciężarówka ze skarbem). |
| **`G-06`** | **Śnieżne Wzgórze (Bitwa na Śnieżki)**<br>`SnowballBattleGame.tsx`, `SnowballPhysicsCanvas.tsx` | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ | Świetna parabola lotu z wiatrem, 5 różnych fortów ze śniegu i lodu, bezstresowe lepienie nowych śnieżek. | 1) Odsunięcie procy od lewej krawędzi i priorytet trafienia celu nad sąsiadem (`P2-08`).<br>2) Poprawa `Podpowiedzi` (`P1-04`).<br>3) Przy `❄️ Ulep 3 nowe śnieżki!` dodać **1 szybkie pytanie po angielsku** jako warunek nowej amunicji. |
| **`G-07`** | **Labirynt Zamku Skarbów**<br>`CastleMazeGame.tsx`, `CastleMazeCanvas.tsx` | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | Generator DFS+BFS z gwarantowaną ścieżką, *corner assist* na zakrętach, duży D-pad, iskierka-kompas, blokada WASD w `INPUT`. | 1) Losowa kolejność formatów 3 Bram + odblokowanie nowych słów przy `count = 3` (`P2-02`).<br>2) Gładka mgła pochodni i poświata duszków na poz. 3 (`P2-10`).<br>3) Uroczyste **konfetti i fanfary** przy otwarciu Wielkiej Skrzyni. |
| **`G-08`** | **Brzeg Rzeki (Łowienie Rybek)**<br>`RiverFishingGame.tsx` | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | Płynne pływanie w `rAF`, czytelna linka wędki, dobre tempo fal. | 1) Ukrycie polskiego tłumaczenia na poz. 1 przed błędem (`P1-04`) i wykluczenie `🥾` z dystraktorów (`P2-01`).<br>2) Animacja wyciągania rybki do łódki oraz **Złota Rybka (+2 ⭐)**. |
| **`G-09`** | **Polana Sowy (Nocna Latarka)**<br>`OwlFlashlightGame.tsx` | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | Najlepszy trening rozumienia ze słuchu w grze, klimatyczny ciemny las, wzorcowy przycisk `👁️ Napis`. | 1) Blokada klikania nieoświetlonych obiektów w ciemności (`P2-10`).<br>2) Zamiana `.sort(() => Math.random() - 0.5)` na tasowanie Fishera-Yatesa.<br>3) Powolne przemykanie obiektów między krzakami na `physicsLevel === 3`. |
| **`G-10`** | **Sosnowy Zakręt i Słoneczna Łąka**<br>`PineBasketGame.tsx`, `MeadowButterfliesGame.tsx` | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | *Leśny Koszyk* ma wzorcowy cleanup i obsługę refów; *Motylkowe Pary* świetnie łączą czytanie ze słuchem po kliknięciu kwiatka. | 1) W *Koszyku* schować polskie słowo na poz. 1 przed błędem (`P1-04`) i dodać podskok koszyka.<br>2) W *Motylkach* powiązać `physicsLevel` z rozgrywką, obciążać oba słowa z błędnej pary i zapewnić 6 unikalnych emoji (`P2-09`). |

---

## 6. Propozycje rozwoju produktu i zaangażowania 8-latków (Nowe funkcje o wysokiej wartości)

1. **Sklepik Leśnego Kupca za gwiazdki `⭐` z angielskim lektorem ubrań** *(rozwinięcie pomysłu z `POSTEP.md`)*:  
   Obecnie po zebraniu 11 przedmiotów ze skrzyń gwiazdki `⭐` są jedynie biernym licznikiem. Dodanie w `AvatarCreatorModal.tsx` zakładki sklepu z 15–20 nowymi strojami, czapkami i zwierzakami kupowanymi za `⭐` — gdzie kliknięcie przymierza przedmiot i czyta po angielsku np. *„Red scarf!”*, *„Gold crown!”*, *„Baby dragon!”* — zamieni gwiazdki w realną walutę motywującą do powrotów.
2. **Natychmiastowa mikro-powtórka błędu w tej samej sesji („Druga szansa na koniec mini-gry”):**  
   Jeśli dziecko pomyli się na słówku `bridge`, po zakończeniu rundy zasadniczych pojawia się krótka bonusowa runda *„Pokaż, że już pamiętasz!”* z tym samym słowem. To najskuteczniejsza metoda utrwalania pamięciowego dla 8-latków.
3. **System Odznak / Naklejek Odkrywcy w `WordDictionaryModal`:**  
   Kolekcjonerskie naklejki za opanowanie działów tematycznych (np. *„Poskromiacz Kolorów — 10/10 🟢”*, *„Mistrz Pisowni — 10 wyrazów bez błędu”*, *„Przyjaciel Zwierząt”*) dają czytelny cel edukacyjny poza samą planszą.
4. **Drobne wyzwania kooperacyjne w trybie „Podaj telefon” (`AdventureBoardScreen`):**  
   - *„Wspólne Ognisko”* — gdy dwa pionki spotkają się na jednym polu, mogą rozwiązać szybki duet pytań za `+2 ⭐` dla obu graczy.  
   - *„Grzybek-Zagadka”* — gracz A wybiera słówko ze swojego słowniczka jako ukrytą zagadkę-niespodziankę dla gracza B (`+2 ⭐` dla obu po odgadnięciu!).
5. **Kącik Rodzica + Kopia Zapasowa Profilu (QR / kod / plik JSON):**  
   Ukryty za prostym zabezpieczeniem dla dorosłych (np. `7 + 5 = ?`) panel rodzica na ekranie startowym: szybki przegląd słówek sprawiających trudność wszystkim dzieciom, wybór akcentu lektora (`en-GB` / `en-US`), przełącznik widoczności trybów treningowych oraz eksport/import profili (`P3-04` / `D-004`).

---

## 7. Rekomendowany plan wdrożenia (4 gotowe paczki do realizacji krok po kroku)

Każda paczka jest zaprojektowana na 1–2 spójne sesje robocze zakończone kompilacją i testem w przeglądarce:

- **`PACZKA-Q1` — Krytyczne poprawki stabilności, dźwięku i dydaktyki — ✅ wdrożono (2026-12-14)** *(najwyższy priorytet i zwrot jakości)*:
  - ✅ `P1-01` (zapis wybranej drużyny/ustawień w `druzyna_slow_settings_v1` i ochrona zapisanej wyprawy przed nadpisaniem)
  - ✅ `P1-02` (usunięcie zdradzania odpowiedzi identycznym emoji w pytaniach wyboru)
  - ✅ `P1-03` (bezpieczna obsługa `muted` / braku głosu EN oraz awaryjny przycisk `👁️ Pokaż napis` w trybach ze słuchu)
  - ✅ `P1-04` (dwuetapowa `Podpowiedź` bez dopasowania polsko-polskiego i bez auto-PL na Poziomie 1)
  - ✅ `P1-05` (naprawa okienek podpowiedzi literowej, czyszczenia błędu, banku liter i animacji `shake` w `QuestionSolver`)
  - ✅ `P1-07` (stabilny `speakEnglish` z cache głosów `voiceschanged`, opóźnieniem 45 ms po `cancel()` i `resume()`)

- **`PACZKA-Q2` — Czystość Słownika, Zdania i Algorytm `60/20/20` — ✅ wdrożono (2026-12-14)**:
  - ✅ `P1-06` (naprawa `wordId` w 7 zdaniach + kategoria przyimków `prepositions`)
  - ✅ `P2-01` (rozdzielenie zduplikowanych i mylących emoji w bazie 174 słówek + wykluczenie `clo_boots` + `showPolishInSpelling` + deduplikacja opcji)
  - ✅ `P2-02` (transformata Schwartza, `preferredLevel` ~70/30, odblokowanie nowych słówek przy `count <= 3`, losowa kolejność 3 Bram Zamku + rozbudowa Poziomu 3 do 49 słów)
  - ✅ `P2-03` (`firstTryCorrect` i etykieta `Bez błędu: X/Y` w `WordDictionaryModal`)
  - ✅ `P3-03` (testy automatyczne `Vitest` — 18 testów dla bazy słów, zdań, `60/20/20`, `storage` i labiryntu + krok `npm test` w CI)

- **`PACZKA-Q3` — Dopieszczanie Gier i Mobile UX — ✅ wdrożono (2026-12-14)**:
  - ✅ `P2-04` (pełny `disposeObject3D` Three.js, `webglcontextlost`, pomijanie wyeliminowanych bramek i ergonomiczny D-pad 3×2 w Lotnisku)
  - ✅ `P2-05` (bezpieczne czyszczenie timerów `useSafeTimeouts` w 8 komponentach + atomowe `+5 ⭐` w `SpiderWebModal`)
  - ✅ `P2-06` (zwijana `⚙️ Strefa Treningowa (bez Kluczy i skrzyń)` w `ProfileSelectScreen`, nagrody `+2–3 ⭐` bez dropu strojów awatara)
  - ✅ `P2-07` i `P2-08` (budżet Mostu `4🪵 + 7🔩`, kategorie tematyczne, bonus inżynierski `+1 ⭐`, dotyk węzłów `44 px`; proca Śnieżek `SLING_X = 185`, `nearSling < 60` i priorytet trafienia celu w klatce)
  - ✅ `P2-09`, `P2-10`, `P2-11` (ocena `1–3 ⭐` Rajdu z błędami quizu, 6/8 par z unikalnymi emoji i animacją L2/L3 + obustronne błędy w Motylkach, Fisher-Yates + blokada ciemności `< 180 ms` w Sowie, gładka maska `fogCanvas` i aura patroli L3 w Labiryncie, skala `40% + 4×15%`, krótszy rajd `compactMode` oraz `⏸️ Pauza / ▶️ Wznów` z `visibilitychange` w Rajdzie)

- **`PACZKA-Q4` — Wydajność (~13× lżejszy start), PWA, Kopia zapasowa i Sklepik za `⭐` — ✅ wdrożono (2026-12-14)**:
  - ✅ `P2-12` (`React.lazy` + `Suspense` dla Planszy, Misji 1, Stage 1 i `CarDriveGame` + `codeSplitting.groups` Rolldown w `vite.config.ts`: spadek `index-*.js` z `1 856,59 kB` do **`143,52 kB`**, tj. `41,77 kB` gzip)
  - ✅ `P3-01` (4 rastrowe ikony PNG `pwa-192.png`, `pwa-512.png`, `pwa-512-maskable.png`, `apple-touch-icon.png` + usunięcie `user-scalable=no` + Workbox `cleanupOutdatedCaches`/`clientsClaim`/`skipWaiting` + `PwaUpdateBanner.tsx`)
  - ✅ `P3-02` (wydzielone `shuffle.ts`, `useMiniGameProfile.ts`, `AudioPromptBar.tsx` i `MiniGameRewardScreen.tsx` użyte w słowniku, generatorach i wszystkich minigrach)
  - ✅ `P3-04` (eksport/import profili `.json` `merge`/`replace` z `normalizeProfile` w `storage.ts` + `ProfileBackupModal.tsx` pod przyciskiem `💾 Kopia`) oraz **Sklepik Leśnego Kupca za gwiazdki `⭐`** (16 przedmiotów za `⭐` odizolowanych od skrzyń, grafiki SVG w `AvatarView.tsx`, przymierzalnia z lektorem EN w `AvatarCreatorModal.tsx`) — zweryfikowano `30/30` testami `Vitest` i QA w przeglądarce na porcie `4177` (`0` błędów)
