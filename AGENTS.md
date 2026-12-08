# AGENTS.md — Zasady współpracy z AI w projekcie Gry_zabawy_angielski_dzieci

> Ten plik jest wczytywany **automatycznie** przez AI na początku każdej rozmowy.
> Wszystko, co tu jest zapisane, obowiązuje **zawsze** — użytkownik nie musi tego powtarzać.
> Zmiana tych zasad = edycja tego pliku (i wpis w `DECYZJE.md`).

---

## 0. Język i styl
- Rozmawiamy i dokumentujemy **po polsku**. Nazwy w kodzie (zmienne, funkcje, pliki) — zgodnie z konwencją w `main.md`.
- Odpowiedzi zwięzłe, konkretne. Gdy coś jest niejasne — **najpierw pytaj, potem rób**. Nie zgaduj intencji użytkownika.

## 1. Mapa plików projektu (co gdzie jest)

| Plik / folder | Do czego służy | Kiedy aktualizować |
| :--- | :--- | :--- |
| `CEL_PROJEKTU.md` | Jednostronicowy opis celu projektu (CO i DLA KOGO budujemy). | Tylko gdy zmienia się cel/zakres — po akceptacji użytkownika. |
| `main.md` | Główna logika programu: ekrany/moduły, przyciski, skróty, funkcje, przepływ danych. | **Przy każdej zmianie w kodzie**, która dodaje/zmienia ekran, przycisk, funkcję lub strukturę danych. |
| `POSTEP.md` | Dziennik pracy: co ostatnio zrobiono, co działa, co nie działa, co dalej, pomysły w toku. | **Na koniec każdej sesji pracy** (każdej rozmowy, w której coś ustalono lub zmieniono). |
| `DECYZJE.md` | Rejestr zatwierdzonych decyzji (numerowane D-001, D-002…). | Gdy użytkownik coś **zatwierdzi** („tak”, „zgadzam się”, „wybieram…”). |
| `SLOWNIK.md` | Słownik pojęć projektu (żeby AI i użytkownik rozumieli słowa tak samo). | Gdy pojawi się nowe pojęcie lub nazwa własna. |
| `chaty/` | Archiwum wszystkich rozmów w formacie `.txt`. | **Każda rozmowa** — patrz punkt 3. |

## 2. Protokół każdej rozmowy (OBOWIĄZKOWY)

### 2.1. Na START rozmowy — zanim cokolwiek zrobisz
1. Przeczytaj `CEL_PROJEKTU.md`, `POSTEP.md` (sekcje „Ostatnia sesja” i „Następne kroki”) oraz `DECYZJE.md`.
2. Jeśli zadanie dotyczy kodu/ekranów — przeczytaj odpowiednią sekcję `main.md`.
3. Jeśli temat był już omawiany (sprawdź `DECYZJE.md`, `POSTEP.md` → „Pomysły”, `chaty/`) — **nawiąż do wcześniejszych ustaleń** zamiast zaczynać od zera, np.: *„Wg D-003 ustaliliśmy X — kontynuuję od tego miejsca”*.
4. Jeśli prośba użytkownika **jest sprzeczna** z zapisaną decyzją — **zatrzymaj się i zapytaj**, czy zmieniamy decyzję.

### 2.2. W TRAKCIE pracy
- Przy większych zadaniach (więcej niż 1–2 pliki kodu) najpierw przedstaw **krótki plan** i poczekaj na akceptację.
- Nie usuwaj i nie przenoś plików użytkownika bez pytania.
- *(Opcjonalnie: jeśli projekt bazuje na starszej wersji / referencji, wskaż tu jej ścieżkę z zasadą „tylko do odczytu”.)*

### 2.3. Na KONIEC każdej odpowiedzi, w której coś zrobiono lub ustalono
1. **Dopisz rozmowę do pliku w `chaty/`** (punkt 3).
2. **Zaktualizuj `POSTEP.md`** — sekcja „Ostatnia sesja” + przesunięcie zadań między listami.
3. Jeśli zmienił się kod/ekrany/przyciski → **zaktualizuj `main.md`**.
4. Jeśli użytkownik coś zatwierdził → **dopisz decyzję do `DECYZJE.md`**.
5. Jeśli pojawiło się nowe pojęcie → **dopisz do `SLOWNIK.md`**.
6. Na końcu odpowiedzi podaj jedną linię: `📝 Zaktualizowano: <lista plików>`.

## 3. Archiwizacja rozmów (`chaty/`)
- **Jedna rozmowa = jeden plik** `.txt`, kodowanie UTF-8.
- Nazwa: `RRRR-MM-DD_NN_krotki_temat.txt` (NN = kolejny numer rozmowy w projekcie, np. `2026-11-13_01_start_projektu.txt`).
- Plik tworzysz przy pierwszej odpowiedzi w rozmowie, a przy kolejnych **dopisujesz** na końcu.
- Format (wzorzec w `chaty/_SZABLON_CHATU.txt`):
  ```
  ================================================================================
  ARCHIWUM KONWERSACJI PROJEKTU: Gry_zabawy_angielski_dzieci
  Data rozpoczęcia: RRRR-MM-DD GG:MM
  ID Konwersacji:   <id>
  ================================================================================

  --------------------------------------------------------------------------------
  [UŻYTKOWNIK — RRRR-MM-DD GG:MM]
  --------------------------------------------------------------------------------
  <pełna treść wiadomości użytkownika — dosłownie>

  --------------------------------------------------------------------------------
  [ASYSTENT — RRRR-MM-DD GG:MM]
  --------------------------------------------------------------------------------
  <treść odpowiedzi; przy długich raportach: streszczenie + nazwa pliku z pełną treścią>
  ```
- Wiadomości użytkownika zapisuj **dosłownie**. Odpowiedzi AI — pełne lub rzetelne streszczenie z listą zmienionych plików.

## 4. Zasady jakości (żeby nie krążyć w kółko)
- **Jedno źródło prawdy:** decyzje tylko w `DECYZJE.md`, stan prac tylko w `POSTEP.md`, logika tylko w `main.md`. Nie duplikuj — linkuj.
- **Definicja „Gotowe” (DoD)** — zadanie jest gotowe dopiero, gdy: działa i zostało sprawdzone (test/uruchomienie) → `main.md` opisuje nowe zachowanie → `POSTEP.md` przeniesiony do „Działa poprawnie”.
- Nie oznaczaj niczego jako „działa”, jeśli nie zostało to faktycznie uruchomione/przetestowane — wtedy status `🟡 w trakcie / do weryfikacji`.
- Statusy używane w dokumentach: `✅ działa` · `🟡 w trakcie / do weryfikacji` · `🔴 nie działa / błąd` · `⚪ zaplanowane` · `💡 pomysł (niezatwierdzony)`.
