import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye } from 'lucide-react';
import { QuizQuestion } from '../../types/game';
import { generateFuelQuestions } from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { useVoiceAvailability } from '../../utils/useVoiceAvailability';
import { useSafeTimeouts } from '../../utils/useSafeTimeouts';
import { AvatarView } from '../AvatarView';
import { BridgePhysicsCanvas } from './BridgePhysicsCanvas';
import { AudioPromptBar } from './shared/AudioPromptBar';
import { MiniGameRewardScreen } from './shared/MiniGameRewardScreen';
import { useMiniGameProfile } from './shared/useMiniGameProfile';
import { MiniGameResult, StopoverMiniGameProps } from './types';

type BridgePhase = 'materials_quiz' | 'build_and_test' | 'summary';

export const BridgeBuilderGame: React.FC<StopoverMiniGameProps> = ({
  node,
  player,
  physicsLevel,
  previousVisits,
  onUpdateProfile,
  onComplete,
  onCancel,
}) => {
  const [phase, setPhase] = useState<BridgePhase>('materials_quiz');
  const [questions] = useState<QuizQuestion[]>(() =>
    generateFuelQuestions(player.englishLevel, player.reviewWords, 4, player.wordStats, [
      'numbers',
      'house',
      'car_parts',
      'school',
      'nature',
    ])
  );
  const [qIndex, setQIndex] = useState(0);
  const [hadMistakeOnCurrent, setHadMistakeOnCurrent] = useState(false);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [quizMistakes, setQuizMistakes] = useState(0);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [revealedListeningText, setRevealedListeningText] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);

  const { muted, voiceUnavailable } = useVoiceAvailability();
  const { scheduleTimeout } = useSafeTimeouts();

  const [roadBudget, setRoadBudget] = useState(4);
  const [strutBudget, setStrutBudget] = useState(7);
  const [summaryResult, setSummaryResult] = useState<MiniGameResult | null>(null);
  const [summaryMeta, setSummaryMeta] = useState<{
    beamsUsed: number;
    engineeringBonus: number;
    starsCollected: number;
  } | null>(null);

  const { recordAttempt, grantCompletionReward } = useMiniGameProfile(
    player,
    onUpdateProfile
  );

  const currentQ = questions[qIndex];

  useEffect(() => {
    if (phase === 'materials_quiz' && currentQ) {
      const t = window.setTimeout(() => speakEnglish(currentQ.audioText, 0.92), 240);
      return () => window.clearTimeout(t);
    }
  }, [phase, qIndex, currentQ]);

  const handleAnswer = (optIdx: number) => {
    if (!currentQ || isAdvancing || eliminatedIndices.includes(optIdx)) return;

    if (optIdx === currentQ.correctIndex) {
      setIsAdvancing(true);
      playSfx('correct');

      recordAttempt(currentQ.wordId, {
        outcome: hadMistakeOnCurrent ? 'correct_after_mistake' : 'correct_first_try',
      });

      if (!hadMistakeOnCurrent) {
        setRoadBudget((r) => r + 1);
        setStrutBudget((s) => s + 2);
        playSfx('wood');
      }

      setFeedback({
        type: 'ok',
        text: !hadMistakeOnCurrent
          ? `Brawo! „${currentQ.promptEn}” — bonus materiałów: +1 deska i +2 wsporniki!`
          : `Świetnie! „${currentQ.promptEn}” — idziemy dalej!`,
      });

      scheduleTimeout(() => {
        setFeedback(null);
        setHadMistakeOnCurrent(false);
        setEliminatedIndices([]);
        setIsAdvancing(false);
        setRevealedListeningText(false);

        if (qIndex + 1 < questions.length) {
          setQIndex((prev) => prev + 1);
        } else {
          setPhase('build_and_test');
        }
      }, 650);
    } else {
      playSfx('wrong');
      setHadMistakeOnCurrent(true);
      setQuizMistakes((m) => m + 1);
      setEliminatedIndices((prev) => [...prev, optIdx]);

      recordAttempt(currentQ.wordId, { outcome: 'mistake' });

      setFeedback({
        type: 'hint',
        text: `Podpowiedź: ${currentQ.hintPl} Spróbuj kolejnego kafelka!`,
      });
      speakEnglish(currentQ.audioText, 0.72);
    }
  };

  const handleCrossSuccess = ({
    attempts,
    beamsUsed,
    starsCollected = 0,
  }: {
    attempts: number;
    beamsUsed: number;
    starsCollected?: number;
  }) => {
    if (summaryResult) return;

    const totalPenalty = quizMistakes + Math.max(0, attempts - 1);
    const masteryStars: 1 | 2 | 3 =
      totalPenalty <= 1 ? 3 : totalPenalty <= 3 ? 2 : 1;
    const ecoThreshold = physicsLevel === 1 ? 10 : 14;
    const engineeringBonus = beamsUsed <= ecoThreshold ? 1 : 0;
    const starsEarned =
      6 +
      (masteryStars === 3 ? 3 : masteryStars === 2 ? 1 : 0) +
      engineeringBonus +
      starsCollected;

    const result = grantCompletionReward({
      starsEarned,
      masteryStars,
      grantChestItem: node.givesKey && previousVisits === 0,
    });

    setSummaryMeta({ beamsUsed, engineeringBonus, starsCollected });
    setSummaryResult(result);
    setPhase('summary');
  };

  const shouldHidePrompt =
    Boolean(currentQ?.hideText) && !voiceUnavailable && !revealedListeningText;

  return (
    <div className="fixed inset-0 z-50 bg-sky-950/75 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-4xl p-4 sm:p-6 shadow-2xl border-2 border-sky-300 space-y-4 my-auto overflow-x-hidden">
        {/* Nagłówek */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <AvatarView avatar={player.avatar} size="sm" />
            <div>
              <p className="text-xs font-extrabold uppercase text-sky-600">
                {node.emoji} {node.namePl} • Wizyta #{previousVisits + 1}
              </p>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">
                {phase === 'materials_quiz'
                  ? `Zdobądź deski na most (${qIndex + 1}/${questions.length})`
                  : phase === 'build_and_test'
                    ? 'Zbuduj most i przetestuj przejazd!'
                    : 'Most wytrzymał — przejazd udany!'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 font-black text-xs">
              🪵 {roadBudget} • 🔩 {strutBudget}
            </span>
            {phase !== 'summary' && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Plansza
              </button>
            )}
          </div>
        </div>

        {/* Faza 1: Quiz o materiały */}
        {phase === 'materials_quiz' && currentQ && (
          <div className="space-y-4">
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${((qIndex + 1) / questions.length) * 100}%` }}
              />
            </div>

            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 space-y-2">
              <p className="text-sm font-bold text-slate-700">{currentQ.promptPl}</p>
              <AudioPromptBar
                audioText={currentQ.audioText}
                muted={muted}
                theme="sky"
                compactIcons={false}
                listenLabel="Posłuchaj"
                mutedLabel="Posłuchaj (🔇)"
                listenTitle={muted ? 'Dźwięk jest wyciszony' : 'Odtwórz po angielsku'}
                slowButtonVariant="amber"
                extraButtons={
                  shouldHidePrompt ? (
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        setRevealedListeningText(true);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-sky-900 font-bold text-xs"
                    >
                      <Eye className="w-4 h-4" />
                      Pokaż napis
                    </button>
                  ) : undefined
                }
              >
                <p className="text-2xl font-black text-sky-900">
                  {shouldHidePrompt ? '🎧 Posłuchaj lektora!' : currentQ.promptEn}
                </p>
                {!shouldHidePrompt && currentQ.hideText && voiceUnavailable && (
                  <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                    {muted
                      ? '🔇 Dźwięk wyciszony — pokazano napis'
                      : '🔇 Brak lektora — pokazano napis'}
                  </span>
                )}
              </AudioPromptBar>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {currentQ.options.map((opt, idx) => {
                const isEliminated = eliminatedIndices.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isEliminated || isAdvancing}
                    onClick={() => handleAnswer(idx)}
                    className={`p-4 rounded-2xl border-2 text-center transition flex flex-col items-center gap-1.5 ${
                      isEliminated
                        ? 'bg-slate-100 border-slate-200 opacity-35 line-through cursor-not-allowed'
                        : 'bg-white border-sky-200 hover:border-sky-400 hover:bg-sky-50 active:scale-95 shadow-xs'
                    }`}
                  >
                    <span className="text-3xl">{opt.emoji}</span>
                    <span className="font-black text-slate-800 text-sm sm:text-base">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-2xl text-center font-bold text-sm ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>
        )}

        {/* Faza 2: Budowanie mostu i fizyczny przejazd */}
        {phase === 'build_and_test' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-amber-950 flex flex-wrap items-center justify-between gap-2">
              <span>
                Połóż brązowe deski na pomarańczowych punktach od brzegu do brzegu i podeprzyj
                je szarymi wspornikami!
              </span>
              <span className="font-black text-amber-800">
                Fizyka {physicsLevel}/3 {physicsLevel === 1 ? '(z filarem)' : '(bez filaru)'}
              </span>
            </div>

            <BridgePhysicsCanvas
              playerAvatar={player.avatar}
              physicsLevel={physicsLevel}
              roadBudget={roadBudget}
              strutBudget={strutBudget}
              onCrossSuccess={handleCrossSuccess}
              onAttemptFailed={() => {
                // Komunikat błędu obsługiwany bezpośrednio pod planszą z przyciskiem „Popraw most”
              }}
            />
          </div>
        )}

        {/* Faza 3: Podsumowanie */}
        {phase === 'summary' && summaryResult && (
          <MiniGameRewardScreen
            icon="🌉🏆"
            title={`Mistrz Konstrukcji: ${player.name}!`}
            result={summaryResult}
            ratingLabel="Ocena mostu"
            extraContent={
              summaryMeta && (summaryMeta.engineeringBonus > 0 || summaryMeta.starsCollected > 0) ? (
                <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                  {summaryMeta.starsCollected > 0 && (
                    <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-amber-800 bg-amber-50 border border-amber-300 px-3.5 py-1.5 rounded-full">
                      ⭐ Gwiazdki na moście: +{summaryMeta.starsCollected} ⭐
                    </p>
                  )}
                  {summaryMeta.engineeringBonus > 0 && (
                    <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 rounded-full">
                      🏗️ Bonus inżynierski: +{summaryMeta.engineeringBonus} ⭐ (oszczędna konstrukcja:{' '}
                      {summaryMeta.beamsUsed} elementów!)
                    </p>
                  )}
                </div>
              ) : undefined
            }
            keyBadgeText={
              node.givesKey && previousVisits === 0
                ? 'Zdobywasz Klucz Mostu nad Rzeką!'
                : undefined
            }
            onContinue={() => onComplete(summaryResult)}
          />
        )}
      </div>
    </div>
  );
};

export default BridgeBuilderGame;
