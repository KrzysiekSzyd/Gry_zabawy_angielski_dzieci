import React, { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowLeft, Volume2, Turtle, Fuel, Car, Gift, Sparkles, ArrowRight, Eye } from 'lucide-react';
import { CarOption, PhysicsLevel, PlayerProfile, QuizQuestion } from '../types/game';
import { CAR_OPTIONS, generateCarPartQuestions, generateFuelQuestions } from '../data/vocabulary';
import { AvatarItemDef, getRewardableItems } from '../data/avatarItems';
import { AvatarView } from './AvatarView';
import { playSfx, speakEnglish } from '../utils/audio';
import { useVoiceAvailability } from '../utils/useVoiceAvailability';
import { useSafeTimeouts } from '../utils/useSafeTimeouts';
import { recordWordAttempt } from '../utils/wordMastery';

const KitchenRaceGame = lazy(() =>
  import('./KitchenRaceGame').then((m) => ({
    default: m.KitchenRaceGame,
  }))
);

interface Mission1Stage1Props {
  team: PlayerProfile[];
  physicsLevel: PhysicsLevel;
  onUpdateProfile: (updated: PlayerProfile) => void;
  onStageComplete?: (starsByPlayer: Record<string, number>) => void;
  onExitToMenu: () => void;
  onCompleteSinglePlayer?: (result: {
    starsEarned: number;
    masteryStars: 1 | 2 | 3;
    unlockedItem?: AvatarItemDef;
  }) => void;
}

type TurnPhase =
  | 'car_parts'
  | 'choose_car'
  | 'fuel_quiz'
  | 'drive'
  | 'turn_summary'
  | 'stage_complete'
  | 'chest_reward';

interface TurnReward {
  playerId: string;
  playerName: string;
  starsEarned: number;
  masteryStars: 1 | 2 | 3;
  quizMistakes: number;
  unlockedItem?: AvatarItemDef;
}

export const Mission1Stage1: React.FC<Mission1Stage1Props> = ({
  team,
  physicsLevel,
  onUpdateProfile,
  onStageComplete,
  onExitToMenu,
  onCompleteSinglePlayer,
}) => {
  const [turnIndex, setTurnIndex] = useState(0);
  const [phase, setPhase] = useState<TurnPhase>('car_parts');

  const currentPlayer = team[turnIndex];

  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    generateCarPartQuestions(currentPlayer.englishLevel, 5)
  );
  const [qIndex, setQIndex] = useState(0);
  const [hadMistakeOnCurrent, setHadMistakeOnCurrent] = useState(false);
  const [quizMistakes, setQuizMistakes] = useState(0);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [revealedListeningText, setRevealedListeningText] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);

  const { muted, voiceUnavailable } = useVoiceAvailability();
  const { scheduleTimeout } = useSafeTimeouts();

  const [selectedCar, setSelectedCar] = useState<CarOption>(CAR_OPTIONS[0]);
  const [fuelPercent, setFuelPercent] = useState(40);
  const [lastStars, setLastStars] = useState(0);
  const [stage1Stars, setStage1Stars] = useState<Record<string, number>>({});
  const [teamRewards, setTeamRewards] = useState<TurnReward[]>([]);

  // Automatyczne czytanie pytania po angielsku tylko w quizie paliwowym (żeby nie zdradzać odpowiedzi w zagadkach o aucie)
  useEffect(() => {
    if (phase === 'fuel_quiz' && questions[qIndex]) {
      const q = questions[qIndex];
      const timer = window.setTimeout(() => {
        speakEnglish(q.audioText, 0.92);
      }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [phase, qIndex, questions]);

  const startTurnForPlayer = (nextIdx: number) => {
    const nextPlayer = team[nextIdx];
    setTurnIndex(nextIdx);
    setQuestions(generateCarPartQuestions(nextPlayer.englishLevel, 5));
    setQIndex(0);
    setHadMistakeOnCurrent(false);
    setQuizMistakes(0);
    setEliminatedIndices([]);
    setIsAdvancing(false);
    setRevealedListeningText(false);
    setFeedback(null);
    setFuelPercent(40);
    setPhase('car_parts');
  };

  const handleAnswer = (optionIdx: number) => {
    const currentQ = questions[qIndex];
    if (!currentQ || isAdvancing || eliminatedIndices.includes(optionIdx)) return;

    if (optionIdx === currentQ.correctIndex) {
      setIsAdvancing(true);
      playSfx('correct');

      if (phase === 'car_parts') {
        speakEnglish(currentQ.audioText, 0.9);
      }

      const updatedProfile = recordWordAttempt(currentPlayer, currentQ.wordId, {
        outcome: hadMistakeOnCurrent ? 'correct_after_mistake' : 'correct_first_try',
      });
      onUpdateProfile(updatedProfile);

      if (phase === 'fuel_quiz' && !hadMistakeOnCurrent) {
        setFuelPercent((prev) => Math.min(100, prev + 15));
        playSfx('fuel');
      }

      setFeedback({ type: 'ok', text: `Brawo! „${currentQ.promptEn}” — świetnie!` });

      scheduleTimeout(() => {
        setFeedback(null);
        setHadMistakeOnCurrent(false);
        setEliminatedIndices([]);
        setIsAdvancing(false);
        setRevealedListeningText(false);
        if (qIndex + 1 < questions.length) {
          setQIndex((prev) => prev + 1);
        } else if (phase === 'car_parts') {
          setPhase('choose_car');
        } else if (phase === 'fuel_quiz') {
          setPhase('drive');
        }
      }, 650);
    } else {
      playSfx('wrong');
      setHadMistakeOnCurrent(true);
      setQuizMistakes((prev) => prev + 1);
      setEliminatedIndices((prev) => (prev.includes(optionIdx) ? prev : [...prev, optionIdx]));
      onUpdateProfile(
        recordWordAttempt(currentPlayer, currentQ.wordId, {
          outcome: 'mistake',
        })
      );
      setFeedback({
        type: 'hint',
        text: `Podpowiedź: ${currentQ.hintPl} Spróbuj jeszcze raz!`,
      });
      if (phase === 'fuel_quiz') {
        speakEnglish(currentQ.audioText, 0.72);
      }
    }
  };

  const handleFinishDrive = (starsEarned: number) => {
    setLastStars(starsEarned);

    const updatedStage1Stars = {
      ...stage1Stars,
      [currentPlayer.id]: (stage1Stars[currentPlayer.id] ?? 0) + starsEarned,
    };
    setStage1Stars(updatedStage1Stars);

    if (onStageComplete) {
      if (turnIndex + 1 < team.length) {
        setPhase('turn_summary');
      } else {
        setPhase('stage_complete');
      }
      return;
    }

    // Tryb samodzielny (bez orkiestratora): przyznaj gwiazdki i nagrodę od razu
    const masteryStars: 1 | 2 | 3 =
      quizMistakes === 0 && starsEarned >= 8
        ? 3
        : quizMistakes <= 2 && starsEarned >= 4
          ? 2
          : 1;

    const rewardable = getRewardableItems(currentPlayer.unlockedItems);
    const unlockedItem =
      rewardable.length > 0
        ? rewardable[Math.floor(Math.random() * rewardable.length)]
        : undefined;

    const updatedProfile: PlayerProfile = {
      ...currentPlayer,
      stars: currentPlayer.stars + starsEarned,
      missionsCompleted: currentPlayer.missionsCompleted + 1,
      unlockedItems: unlockedItem
        ? [...currentPlayer.unlockedItems, unlockedItem.id]
        : currentPlayer.unlockedItems,
    };
    onUpdateProfile(updatedProfile);

    setTeamRewards((prev) => [
      ...prev,
      {
        playerId: currentPlayer.id,
        playerName: currentPlayer.name,
        starsEarned,
        masteryStars,
        quizMistakes,
        unlockedItem,
      },
    ]);

    if (turnIndex + 1 < team.length) {
      setPhase('turn_summary');
    } else {
      setPhase('chest_reward');
    }
  };

  const renderQuizCard = (badgeText: string, icon: React.ReactNode) => {
    const q = questions[qIndex];
    if (!q) return null;

    const showAudioButtons = phase === 'fuel_quiz' || hadMistakeOnCurrent || isAdvancing;
    const shouldHideListeningWord =
      phase === 'fuel_quiz' &&
      Boolean(q.hideText) &&
      !voiceUnavailable &&
      !revealedListeningText;

    return (
      <div className="bg-white rounded-3xl p-5 sm:p-7 shadow-md border border-emerald-100 max-w-2xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-extrabold">
            {icon}
            {badgeText} ({qIndex + 1}/{questions.length})
          </span>
          {phase === 'fuel_quiz' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 text-xs sm:text-sm font-black">
              <Fuel className="w-4 h-4" />
              Bak: {fuelPercent}%
            </span>
          )}
        </div>

        {/* Pasek postępu */}
        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${((qIndex + 1) / questions.length) * 100}%` }}
          />
        </div>

        {/* Pytanie i lektor */}
        <div className="bg-sky-50 rounded-2xl p-4 sm:p-5 border border-sky-100 space-y-3 text-center">
          <p className="text-slate-700 font-bold text-base sm:text-lg">{q.promptPl}</p>

          {phase === 'fuel_quiz' &&
            (shouldHideListeningWord ? (
              <p className="text-xl sm:text-2xl font-black text-sky-800">
                🎧 Posłuchaj lektora!
              </p>
            ) : (
              <div className="space-y-1">
                <p className="text-2xl sm:text-3xl font-black text-sky-800 tracking-wide">
                  „{q.promptEn}”
                </p>
                {q.hideText && voiceUnavailable && (
                  <p className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                    {muted
                      ? '🔇 Dźwięk wyciszony — pokazano napis'
                      : '🔇 Brak lektora — pokazano napis'}
                  </p>
                )}
              </div>
            ))}

          {showAudioButtons ? (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => speakEnglish(q.audioText, 0.92)}
                title={muted ? 'Dźwięk jest wyciszony' : 'Odtwórz po angielsku'}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm shadow ${
                  muted
                    ? 'bg-slate-200 text-slate-600'
                    : 'bg-sky-600 hover:bg-sky-700 text-white'
                }`}
              >
                <Volume2 className="w-4 h-4" />
                {muted ? 'Posłuchaj (🔇)' : 'Posłuchaj'}
              </button>
              <button
                type="button"
                onClick={() => speakEnglish(q.audioText, 0.65)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-sky-800 font-bold text-sm"
              >
                <Turtle className="w-4 h-4" />
                Wolniej
              </button>
              {shouldHideListeningWord && (
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setRevealedListeningText(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-sky-800 font-bold text-sm"
                >
                  <Eye className="w-4 h-4" />
                  Pokaż napis
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs font-bold text-sky-700/80">
              Przeczytaj opis i wybierz pasującą część — potem usłyszysz wymowę po angielsku!
            </p>
          )}
        </div>

        {/* Opcje odpowiedzi */}
        <div className="grid grid-cols-2 gap-3">
          {q.options.map((opt, idx) => {
            const isEliminated = eliminatedIndices.includes(idx);
            const isCorrectAndDone = isAdvancing && idx === q.correctIndex;
            return (
              <button
                key={idx}
                type="button"
                disabled={isEliminated || isAdvancing}
                onClick={() => handleAnswer(idx)}
                className={`flex flex-col items-center justify-center gap-2 p-4 sm:p-5 rounded-2xl border-2 transition shadow-xs ${
                  isCorrectAndDone
                    ? 'border-emerald-500 bg-emerald-100 scale-[1.02]'
                    : isEliminated
                    ? 'border-slate-100 bg-slate-100 opacity-40 cursor-not-allowed grayscale'
                    : 'border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/50 active:scale-95'
                }`}
              >
                <span className="text-4xl sm:text-5xl">{opt.emoji}</span>
                <span className="font-extrabold text-slate-800 text-base sm:text-lg">
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-2xl text-center font-bold text-sm sm:text-base ${
              feedback.type === 'ok'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-900'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-emerald-50 to-amber-50 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Baner czyja jest tura */}
        <header className="flex items-center justify-between bg-white rounded-3xl p-3.5 sm:p-4 shadow-sm border border-emerald-100">
          <button
            type="button"
            onClick={onExitToMenu}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            {onCompleteSinglePlayer ? 'Plansza' : 'Wyjdź'}
          </button>

          {phase !== 'chest_reward' && phase !== 'stage_complete' && (
            <div className="flex items-center gap-3">
              <AvatarView avatar={currentPlayer.avatar} size="sm" />
              <div>
                <p className="text-[11px] font-bold uppercase text-emerald-600">
                  Teraz tura ({turnIndex + 1}/{team.length})
                </p>
                <p className="font-black text-slate-800 text-base sm:text-lg leading-tight">
                  {currentPlayer.name}
                </p>
              </div>
            </div>
          )}

          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-slate-600 uppercase">
              {onCompleteSinglePlayer ? 'Lokacja na Planszy' : 'Misja 1 • Etap 1'}
            </p>
            <p className="text-sm font-extrabold text-emerald-700">Kuchenny Rajd</p>
          </div>
        </header>

        {/* Faza 1: 5 pytań o części auta */}
        {phase === 'car_parts' &&
          renderQuizCard('Części samochodu', <Car className="w-4 h-4" />)}

        {/* Faza 2: Wybór auta */}
        {phase === 'choose_car' && (
          <div className="bg-white rounded-3xl p-6 shadow-md border border-emerald-100 max-w-2xl mx-auto text-center space-y-5">
            <h2 className="text-2xl font-black text-slate-800">
              🎉 Brawo {currentPlayer.name}! Znasz już części auta!
            </h2>
            <p className="text-slate-600 font-medium">
              Wybierz samochód, którym pojedziesz przez las:
            </p>
            <div className="grid sm:grid-cols-3 gap-3">
              {CAR_OPTIONS.map((car) => (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => {
                    playSfx('correct');
                    setSelectedCar(car);
                    setQuestions(
                      generateFuelQuestions(
                        currentPlayer.englishLevel,
                        currentPlayer.reviewWords,
                        4,
                        currentPlayer.wordStats
                      )
                    );
                    setQIndex(0);
                    setHadMistakeOnCurrent(false);
                    setEliminatedIndices([]);
                    setIsAdvancing(false);
                    setRevealedListeningText(false);
                    setFeedback(null);
                    setPhase('fuel_quiz');
                  }}
                  className="flex flex-col items-center gap-1.5 p-5 rounded-2xl border-2 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 transition shadow-xs"
                >
                  <span className="text-5xl">{car.emoji}</span>
                  <span className="font-black text-slate-800">{car.namePl}</span>
                  <span className="text-xs font-bold text-slate-500">{car.nameEn}</span>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full mt-1">
                    {car.taglinePl}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Faza 3: Pytania o paliwo */}
        {phase === 'fuel_quiz' &&
          renderQuizCard('Zbieramy paliwo!', <Fuel className="w-4 h-4" />)}

        {/* Faza 4: Wyścig po stole kuchennym (Canvas 2D) */}
        {phase === 'drive' && (
          <Suspense
            fallback={
              <div className="bg-white rounded-3xl p-8 shadow-xl border-2 border-amber-200 text-center space-y-2">
                <p className="text-4xl animate-bounce">🏎️</p>
                <p className="font-black text-slate-800">
                  ⏳ Uruchamianie wyścigu na stole kuchennym...
                </p>
              </div>
            }
          >
            <KitchenRaceGame
              playerName={currentPlayer.name}
              playerAvatar={currentPlayer.avatar}
              car={selectedCar}
              fuelPercent={fuelPercent}
              physicsLevel={physicsLevel}
              compactMode={Boolean(onCompleteSinglePlayer)}
              onFinish={handleFinishDrive}
            />
          </Suspense>
        )}

        {/* Podsumowanie tury przed przekazaniem kolejnej osobie */}
        {phase === 'turn_summary' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md border border-amber-200 max-w-xl mx-auto text-center space-y-5">
            <h2 className="text-2xl font-black text-emerald-700">
              🏁 Świetna jazda, {currentPlayer.name}!
            </h2>
            <p className="text-lg font-bold text-slate-700">
              Zebrane gwiazdki: <span className="text-amber-500">⭐ {lastStars}</span>
            </p>
            <div className="bg-sky-50 rounded-2xl p-4 border border-sky-100 space-y-2">
              <p className="text-xs font-bold uppercase text-sky-600">Następna tura</p>
              <div className="flex items-center justify-center gap-3">
                <AvatarView avatar={team[turnIndex + 1].avatar} size="md" />
                <span className="text-xl font-black text-slate-800">
                  {team[turnIndex + 1].name}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                startTurnForPlayer(turnIndex + 1);
              }}
              className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg shadow-lg"
            >
              Zaczynamy kolejną turę
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Przejście z Etapu 1 do Etapu 2: Angielska Pajęczyna */}
        {phase === 'stage_complete' && onStageComplete && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border-2 border-emerald-300 max-w-xl mx-auto text-center space-y-5">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100 text-5xl shadow-inner">
              🕸️
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-emerald-700">
              🏁 Cała drużyna przejechała las!
            </h2>
            <p className="text-slate-600 font-medium">
              Zebraliście w rajdzie <span className="font-black text-amber-600">⭐ {Object.values(stage1Stars).reduce((a, b) => a + b, 0)}</span>! Ale uwaga — z pobliskiej polany słychać wołanie o pomoc...
            </p>
            <div className="grid sm:grid-cols-2 gap-2.5 text-left">
              {team.map((player) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50 border border-emerald-200"
                >
                  <span className="font-extrabold text-slate-800">{player.name}</span>
                  <span className="font-black text-amber-600">
                    ⭐ +{stage1Stars[player.id] ?? 0}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                onStageComplete(stage1Stars);
              }}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg shadow-lg"
            >
              Idź do Etapu 2: Angielska Pajęczyna 🕸️
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Finał etapu: Skrzynia Skarbów dla całej drużyny */}
        {phase === 'chest_reward' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border-2 border-amber-300 max-w-2xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-amber-100 text-5xl shadow-inner">
              🎁
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-amber-700 flex items-center justify-center gap-2">
                <Sparkles className="w-7 h-7 text-amber-500" />
                Skrzynia Skarbów Otwarta!
              </h2>
              <p className="text-slate-600 font-medium mt-1">
                {onCompleteSinglePlayer
                  ? 'Kuchenny Rajd ukończony! Nagrody zapisane w profilu bohatera:'
                  : 'Cała drużyna przejechała Kuchenny Rajd! Oto Wasze nagrody (zapisane na stałe):'}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-left">
              {teamRewards.map((r) => (
                <div
                  key={r.playerId}
                  className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-slate-800 text-lg">{r.playerName}</span>
                    <span className="font-black text-amber-600">⭐ +{r.starsEarned}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-600">
                    Ocena rajdu: {'⭐'.repeat(r.masteryStars)}
                    {'☆'.repeat(3 - r.masteryStars)}{' '}
                    {r.quizMistakes === 0
                      ? '(bezbłędny quiz!)'
                      : `(błędy w quizie: ${r.quizMistakes})`}
                  </p>
                  {r.unlockedItem ? (
                    <p className="text-sm font-bold text-emerald-700 flex items-center gap-1.5">
                      <Gift className="w-4 h-4" />
                      Nowy strój/dodatek: {r.unlockedItem.emoji} {r.unlockedItem.labelPl}!
                    </p>
                  ) : (
                    <p className="text-xs font-bold text-slate-500">
                      Masz już wszystkie przedmioty z tej skrzyni!
                    </p>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                playSfx('click');
                if (onCompleteSinglePlayer) {
                  const first = teamRewards[0];
                  const stars = first?.starsEarned ?? lastStars;
                  const masteryStars: 1 | 2 | 3 =
                    first?.masteryStars ??
                    (quizMistakes === 0 && stars >= 8
                      ? 3
                      : quizMistakes <= 2 && stars >= 4
                        ? 2
                        : 1);
                  onCompleteSinglePlayer({
                    starsEarned: stars,
                    masteryStars,
                    unlockedItem: first?.unlockedItem,
                  });
                } else {
                  onExitToMenu();
                }
              }}
              className="px-8 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg shadow-lg"
            >
              {onCompleteSinglePlayer
                ? 'Wróć na Planszę Przygody!'
                : 'Wróć do Drużyny i Przymierz Nagrody!'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
