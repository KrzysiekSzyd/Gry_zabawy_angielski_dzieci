import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Snowflake,
  Wind,
} from 'lucide-react';
import { WordItem } from '../../types/game';
import {
  CATEGORY_LABELS_PL,
  getMiniGameDistractors,
  selectMiniGameWords,
} from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { shuffleArray } from '../../utils/shuffle';
import { useVoiceAvailability } from '../../utils/useVoiceAvailability';
import { AvatarView } from '../AvatarView';
import {
  SnowballPhysicsCanvas,
  SnowballTargetOption,
} from './SnowballPhysicsCanvas';
import { AudioPromptBar } from './shared/AudioPromptBar';
import { MiniGameRewardScreen } from './shared/MiniGameRewardScreen';
import { useMiniGameProfile } from './shared/useMiniGameProfile';
import { MiniGameResult, StopoverMiniGameProps } from './types';

const WIND_PRESETS_L2 = [0.06, -0.06, 0.08, -0.07, 0.05, -0.06];
const WIND_PRESETS_L3 = [-0.12, 0.13, -0.14, 0.11, -0.15, 0.12];

type SnowballRoundSpec =
  | { mode: 'words'; wordIdx: number }
  | { mode: 'basket'; variant: number };

const ROUND_PLAN: SnowballRoundSpec[] = [
  { mode: 'words', wordIdx: 0 },
  { mode: 'basket', variant: 0 },
  { mode: 'words', wordIdx: 1 },
  { mode: 'words', wordIdx: 2 },
  { mode: 'basket', variant: 1 },
  { mode: 'words', wordIdx: 3 },
];

export const SnowballBattleGame: React.FC<StopoverMiniGameProps> = ({
  node,
  player,
  physicsLevel,
  previousVisits,
  onUpdateProfile,
  onComplete,
  onCancel,
}) => {
  const [words] = useState<WordItem[]>(() =>
    selectMiniGameWords(player.englishLevel, player.wordStats, 4, [
      'clothes',
      'animals',
      'colors',
      'weather',
      'food',
      'toys',
    ])
  );

  const { muted, voiceUnavailable } = useVoiceAvailability();
  const [roundIdx, setRoundIdx] = useState(0);
  const [ammoLeft, setAmmoLeft] = useState(4);
  const [ballInAir, setBallInAir] = useState(false);
  const [roundSolved, setRoundSolved] = useState(false);
  const [hadMistake, setHadMistake] = useState(false);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [hintStage, setHintStage] = useState<0 | 1 | 2>(0);
  const [usedFullHintOnRound, setUsedFullHintOnRound] = useState(false);
  const [fullHintsUsed, setFullHintsUsed] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);
  const [finished, setFinished] = useState<MiniGameResult | null>(null);

  const { recordAttempt, grantCompletionReward } = useMiniGameProfile(
    player,
    onUpdateProfile
  );

  const roundSolvedRef = useRef(false);
  const bonusBasketStarsRef = useRef(0);
  const nextRoundTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (nextRoundTimerRef.current !== null) {
        window.clearTimeout(nextRoundTimerRef.current);
      }
    };
  }, []);

  const currentPlan = ROUND_PLAN[roundIdx] ?? ROUND_PLAN[0];
  const isBasketRound = currentPlan.mode === 'basket';
  const currentTarget =
    currentPlan.mode === 'words' ? words[currentPlan.wordIdx] : undefined;

  const roundTargets = useMemo<SnowballTargetOption[]>(() => {
    if (!currentTarget) return [];
    const distractors = getMiniGameDistractors(currentTarget, player.englishLevel, 2);
    return shuffleArray([currentTarget, ...distractors]).map((w) => ({
      word: w,
      isTarget: w.id === currentTarget.id,
    }));
  }, [currentTarget, player.englishLevel]);

  const windForce =
    physicsLevel === 1
      ? 0
      : physicsLevel === 2
        ? WIND_PRESETS_L2[roundIdx % WIND_PRESETS_L2.length]
        : WIND_PRESETS_L3[roundIdx % WIND_PRESETS_L3.length];

  useEffect(() => {
    if (!finished && currentTarget && !isBasketRound) {
      const t = window.setTimeout(() => speakEnglish(currentTarget.en, 0.9), 260);
      return () => window.clearTimeout(t);
    }
  }, [roundIdx, finished, currentTarget, isBasketRound]);

  const advanceToNextRoundOrFinish = () => {
    if (nextRoundTimerRef.current !== null) {
      window.clearTimeout(nextRoundTimerRef.current);
    }
    nextRoundTimerRef.current = window.setTimeout(() => {
      nextRoundTimerRef.current = null;
      setFeedback(null);
      setHadMistake(false);
      setHintStage(0);
      setUsedFullHintOnRound(false);
      setBallInAir(false);

      if (roundIdx + 1 < ROUND_PLAN.length) {
        roundSolvedRef.current = false;
        setRoundIdx((prev) => prev + 1);
        setAmmoLeft(4);
        setRoundSolved(false);
      } else {
        playSfx('win');
        const effectiveMistakes = totalMistakes + fullHintsUsed;
        const masteryStars: 1 | 2 | 3 =
          effectiveMistakes === 0 ? 3 : effectiveMistakes <= 2 ? 2 : 1;
        const starsEarned = 6 + (masteryStars === 3 ? 2 : 0) + bonusBasketStarsRef.current;

        const result = grantCompletionReward({
          starsEarned,
          masteryStars,
          grantChestItem: node.givesKey && previousVisits === 0,
        });
        setFinished(result);
      }
    }, 850);
  };

  const handleBasketScore = () => {
    if (!isBasketRound || roundSolvedRef.current || roundSolved || finished) return;
    roundSolvedRef.current = true;
    setRoundSolved(true);
    bonusBasketStarsRef.current += 2;
    setFeedback({
      type: 'ok',
      text: '🧺 Brawo! Trafiłeś śnieżką prosto do koszyczka (+2 ⭐ bonus)!',
    });
    advanceToNextRoundOrFinish();
  };

  const handleTargetHit = (word: WordItem, isTarget: boolean) => {
    if (!currentTarget || isBasketRound || roundSolvedRef.current || roundSolved || finished) return;

    if (isTarget) {
      roundSolvedRef.current = true;
      setRoundSolved(true);
      playSfx('correct');

      recordAttempt(currentTarget.id, {
        outcome:
          hadMistake || usedFullHintOnRound
            ? 'correct_after_mistake'
            : 'correct_first_try',
      });

      setFeedback({
        type: 'ok',
        text: `❄️ Celny rzut! „${currentTarget.en}” = ${currentTarget.emoji} (${currentTarget.pl})!`,
      });

      advanceToNextRoundOrFinish();
    } else {
      playSfx('wrong');
      setHadMistake(true);
      setTotalMistakes((prev) => prev + 1);
      setHintStage(2);

      recordAttempt(currentTarget.id, { outcome: 'mistake' });

      setFeedback({
        type: 'hint',
        text: `To był bałwanek „${word.pl}” (${word.en}). Traf bałwanka „${currentTarget.pl}”!`,
      });
      speakEnglish(currentTarget.en, 0.74);
    }
  };

  const windDescription =
    windForce === 0
      ? 'Bezwietrznie'
      : windForce > 0
        ? `Wiatr w prawo ${Math.abs(windForce) > 0.1 ? '➡️➡️' : '➡️'}`
        : `Wiatr w lewo ${Math.abs(windForce) > 0.1 ? '⬅️⬅️' : '⬅️'}`;

  return (
    <div className="fixed inset-0 z-50 bg-cyan-950/75 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-4xl p-4 sm:p-6 shadow-2xl border-2 border-cyan-300 space-y-4 my-auto overflow-x-hidden">
        {/* Nagłówek */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <AvatarView avatar={player.avatar} size="sm" />
            <div>
              <p className="text-xs font-extrabold uppercase text-cyan-600">
                {node.emoji} {node.namePl} • Wizyta #{previousVisits + 1}
              </p>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">
                {finished
                  ? 'Śnieżna bitwa wygrana!'
                  : `Runda ${roundIdx + 1} z ${words.length} • Bitwa na Śnieżki`}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!finished && (
              <>
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 font-bold text-xs">
                  <Wind className="w-3.5 h-3.5 text-sky-600" />
                  {windDescription}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-cyan-100 text-cyan-900 font-black text-xs">
                  <Snowflake className="w-3.5 h-3.5 text-cyan-600" />
                  × {ammoLeft}
                </span>
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Plansza
                </button>
              </>
            )}
          </div>
        </div>

        {!finished && (currentTarget || isBasketRound) ? (
          <div className="space-y-3">
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-cyan-500 transition-all duration-300"
                style={{ width: `${((roundIdx + 1) / ROUND_PLAN.length) * 100}%` }}
              />
            </div>

            {isBasketRound ? (
              <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50 border-2 border-amber-300 p-3 sm:p-3.5 text-center shadow-xs">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-amber-700">
                  🧺 Runda zręcznościowa {roundIdx + 1}/{ROUND_PLAN.length}
                </p>
                <p className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                  Wrzuć śnieżkę ładnym łukiem nad przeszkodą prosto do koszyczka (+2 ⭐)!
                </p>
              </div>
            ) : currentTarget ? (
              <AudioPromptBar
                audioText={currentTarget.en}
                muted={muted}
                theme="cyan"
                compactIcons={false}
                slowButtonVariant="amber"
                extraButtons={
                  hintStage < 2 ? (
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        if (hintStage === 0) {
                          setHintStage(1);
                          speakEnglish(currentTarget.en, 0.72);
                        } else {
                          setHintStage(2);
                          speakEnglish(currentTarget.en, 0.72);
                          if (!hadMistake && !usedFullHintOnRound) {
                            setUsedFullHintOnRound(true);
                            setFullHintsUsed((prev) => prev + 1);
                          }
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-cyan-200 hover:bg-cyan-100 text-cyan-900 font-bold text-xs"
                    >
                      <Eye className="w-4 h-4" />
                      {hintStage === 0
                        ? player.englishLevel >= 3 && !muted && !voiceUnavailable
                          ? 'Pokaż napis'
                          : 'Podpowiedź'
                        : 'Znaczenie PL'}
                    </button>
                  ) : undefined
                }
              >
                <p className="text-[11px] font-extrabold uppercase text-cyan-700">
                  Zburz fort i traf bałwanka ze słowem ({roundIdx + 1}/{ROUND_PLAN.length}):
                </p>
                <p className="text-xl sm:text-2xl font-black text-slate-900">
                  {player.englishLevel >= 3 &&
                  hintStage === 0 &&
                  !muted &&
                  !voiceUnavailable
                    ? '🎧 Posłuchaj uważnie!'
                    : currentTarget.en}
                  {hintStage >= 2 && (
                    <span className="ml-2 text-sm font-bold text-amber-700">
                      ({currentTarget.pl})
                    </span>
                  )}
                </p>
                {((player.englishLevel >= 3 &&
                  hintStage === 0 &&
                  (muted || voiceUnavailable)) ||
                  hintStage >= 1) && (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {player.englishLevel >= 3 &&
                      hintStage === 0 &&
                      (muted || voiceUnavailable) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                          🔇{' '}
                          {muted
                            ? 'Dźwięk wyciszony — napis odkryty'
                            : 'Brak głosu EN — napis odkryty'}
                        </span>
                      )}
                    {hintStage >= 1 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-900 text-[11px] font-bold">
                        {CATEGORY_LABELS_PL[currentTarget.category].emoji} Kategoria:{' '}
                        {CATEGORY_LABELS_PL[currentTarget.category].label}
                      </span>
                    )}
                  </div>
                )}
              </AudioPromptBar>
            ) : null}

            <SnowballPhysicsCanvas
              playerAvatar={player.avatar}
              physicsLevel={physicsLevel}
              roundIndex={roundIdx}
              mode={isBasketRound ? 'basket' : 'words'}
              targets={roundTargets}
              windForce={windForce}
              ammoLeft={ammoLeft}
              roundSolved={roundSolved}
              showPolishLabels={
                player.englishLevel === 1 && hintStage < 2 && !hadMistake
              }
              onSnowballLaunched={() => {
                setBallInAir(true);
                setAmmoLeft((a) => Math.max(0, a - 1));
              }}
              onTargetHit={handleTargetHit}
              onBasketScore={handleBasketScore}
              onSnowballSettled={() => {
                setBallInAir(false);
              }}
            />

            {ammoLeft === 0 && !ballInAir && !roundSolved && (
              <div className="p-3 rounded-2xl bg-sky-100 border border-sky-300 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-sky-950">
                  Zabrakło śnieżek w koszyku — ulep szybko nową porcję!
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('star');
                    setAmmoLeft(3);
                    if (!isBasketRound && currentTarget) {
                      setHintStage((prev) => (prev < 1 ? 1 : prev));
                      speakEnglish(currentTarget.en, 0.72);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-black text-xs sm:text-sm shadow"
                >
                  ❄️ Ulep 3 nowe śnieżki!
                </button>
              </div>
            )}

            {feedback ? (
              <div
                className={`p-3 rounded-2xl text-center font-bold text-sm ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {feedback.text}
              </div>
            ) : (
              <p className="text-[11px] font-bold text-slate-500 text-center">
                Naciągnij procę palcem lub myszą w lewo i w dół, wyceluj kropkowanym łukiem i puść, aby rzucić!
              </p>
            )}
          </div>
        ) : (
          finished && (
            <MiniGameRewardScreen
              icon="❄️🏆"
              title={`Król / Królowa Śniegu: ${player.name}!`}
              result={finished}
              ratingLabel="Ocena bitwy"
              keyBadgeText={
                node.givesKey && previousVisits === 0
                  ? 'Zdobywasz Klucz Śnieżnego Wzgórza!'
                  : undefined
              }
              onContinue={() => onComplete(finished)}
            />
          )
        )}
      </div>
    </div>
  );
};

export default SnowballBattleGame;
