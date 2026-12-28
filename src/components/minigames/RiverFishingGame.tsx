import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Eye } from 'lucide-react';
import { WordItem } from '../../types/game';
import {
  CATEGORY_LABELS_PL,
  getMiniGameDistractors,
  selectMiniGameWords,
} from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { useVoiceAvailability } from '../../utils/useVoiceAvailability';
import { useSafeTimeouts } from '../../utils/useSafeTimeouts';
import { AvatarView } from '../AvatarView';
import { AudioPromptBar } from './shared/AudioPromptBar';
import { MiniGameRewardScreen } from './shared/MiniGameRewardScreen';
import { useMiniGameProfile } from './shared/useMiniGameProfile';
import { MiniGameResult, StopoverMiniGameProps } from './types';

interface Swimmer {
  id: string;
  word: WordItem | null; // null = stary but lub złota rybka
  emoji: string;
  isTarget: boolean;
  isBoot: boolean;
  isGoldenFish: boolean;
  lane: number; // 0, 1, 2
  dir: 1 | -1;
  speed: number;
  xPct: number;
  phase: number;
}

const LANE_Y_PCT = [34, 58, 80];

export const RiverFishingGame: React.FC<StopoverMiniGameProps> = ({
  node,
  player,
  physicsLevel,
  previousVisits,
  onUpdateProfile,
  onComplete,
  onCancel,
}) => {
  const [targets] = useState<WordItem[]>(() =>
    selectMiniGameWords(
      player.englishLevel,
      player.wordStats,
      5,
      ['animals', 'food', 'nature', 'colors'],
      new Set(['clo_boots'])
    )
  );

  const { muted } = useVoiceAvailability();
  const { scheduleTimeout } = useSafeTimeouts();
  const [roundIdx, setRoundIdx] = useState(0);
  const [hadMistake, setHadMistake] = useState(false);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [hintStage, setHintStage] = useState<0 | 1 | 2>(0);
  const [usedFullHintOnRound, setUsedFullHintOnRound] = useState(false);
  const [fullHintsUsed, setFullHintsUsed] = useState(0);
  const [goldenCaughtIds, setGoldenCaughtIds] = useState<string[]>([]);
  const [transitionLock, setTransitionLock] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);
  const [castLine, setCastLine] = useState<{ xPct: number; yPct: number; emoji: string } | null>(
    null
  );
  const [finished, setFinished] = useState<MiniGameResult | null>(null);
  const bonusStarsRef = useRef(0);

  const { recordAttempt, grantCompletionReward } = useMiniGameProfile(
    player,
    onUpdateProfile
  );

  const currentTarget = targets[roundIdx];

  const baseSpeed = physicsLevel === 1 ? 14 : physicsLevel === 2 ? 21 : 28;

  const initialSwimmers = useMemo<Swimmer[]>(() => {
    if (!currentTarget) return [];
    const distractors = getMiniGameDistractors(
      currentTarget,
      player.englishLevel,
      3,
      new Set(['clo_boots'])
    );
    const items: {
      word: WordItem | null;
      emoji: string;
      isTarget: boolean;
      isBoot: boolean;
      isGoldenFish: boolean;
    }[] = [
      { word: currentTarget, emoji: currentTarget.emoji, isTarget: true, isBoot: false, isGoldenFish: false },
      ...distractors.map((w) => ({
        word: w,
        emoji: w.emoji,
        isTarget: false,
        isBoot: false,
        isGoldenFish: false,
      })),
      { word: null, emoji: '🥾', isTarget: false, isBoot: true, isGoldenFish: false },
    ];

    // W rundzie 2 i 4 przepływa bonusowa złota rybka (+1 ⭐)
    if (roundIdx === 1 || roundIdx === 3) {
      items.push({
        word: null,
        emoji: '🐠',
        isTarget: false,
        isBoot: false,
        isGoldenFish: true,
      });
    }

    // Rozłóż równomiernie na starcie, żeby elementy nie nachodziły na siebie
    const lanes = [0, 1, 2, 0, 1, 2];
    return items.map((item, idx) => {
      const lane = lanes[idx % lanes.length];
      const dir: 1 | -1 = lane % 2 === 0 ? 1 : -1;
      return {
        id: `${roundIdx}_${idx}_${item.isGoldenFish ? 'gold' : item.word?.id || 'boot'}`,
        word: item.word,
        emoji: item.emoji,
        isTarget: item.isTarget,
        isBoot: item.isBoot,
        isGoldenFish: item.isGoldenFish,
        lane,
        dir,
        speed: item.isGoldenFish ? baseSpeed * 1.28 : baseSpeed + (idx % 3) * 2.8,
        xPct: (idx * 17 + 10) % 92,
        phase: idx * 1.3,
      };
    });
  }, [currentTarget, player.englishLevel, roundIdx, baseSpeed]);

  const swimmersStateRef = useRef<Swimmer[]>(initialSwimmers);
  const swimmerElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    swimmersStateRef.current = initialSwimmers;
  }, [initialSwimmers]);

  // Lektor wypowiada szukane słowo na starcie rundy
  useEffect(() => {
    if (!finished && currentTarget) {
      const t = window.setTimeout(() => speakEnglish(currentTarget.en, 0.92), 240);
      return () => window.clearTimeout(t);
    }
  }, [roundIdx, finished, currentTarget]);

  // Płynna pętla animacji płynących rybek z falowaniem góra-dół
  useEffect(() => {
    if (finished) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      for (const s of swimmersStateRef.current) {
        if (!transitionLock) {
          s.xPct += s.dir * s.speed * dt;
          if (s.xPct > 106) s.xPct = -8;
          if (s.xPct < -8) s.xPct = 106;
        }
        const el = swimmerElsRef.current[s.id];
        if (el) {
          const bob = Math.sin(now * 0.004 + s.phase) * 3.1;
          el.style.left = `${s.xPct}%`;
          el.style.top = `${LANE_Y_PCT[s.lane] + bob}%`;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [finished, transitionLock, roundIdx]);

  const handleCatch = (swimmer: Swimmer) => {
    if (!currentTarget || transitionLock || finished) return;

    setCastLine({
      xPct: Math.max(8, Math.min(92, swimmer.xPct)),
      yPct: LANE_Y_PCT[swimmer.lane],
      emoji: swimmer.emoji,
    });

    scheduleTimeout(() => {
      setCastLine(null);
    }, 520);

    if (swimmer.isGoldenFish) {
      if (!goldenCaughtIds.includes(swimmer.id)) {
        playSfx('star');
        bonusStarsRef.current = Math.min(2, bonusStarsRef.current + 1);
        setGoldenCaughtIds((prev) => [...prev, swimmer.id]);
        setFeedback({
          type: 'ok',
          text: `✨ Złota rybka złowiona (+1 ⭐)! Teraz złów „${currentTarget.en}”!`,
        });
      }
      return;
    }

    if (swimmer.isBoot) {
      playSfx('mud');
      setFeedback({
        type: 'hint',
        text: `Plusk! Złowiono stary but 🥾 — szukaj dalej słowa „${currentTarget.en}”!`,
      });
      return;
    }

    if (swimmer.isTarget) {
      setTransitionLock(true);
      playSfx('correct');

      recordAttempt(currentTarget.id, {
        outcome:
          hadMistake || usedFullHintOnRound
            ? 'correct_after_mistake'
            : 'correct_first_try',
      });

      setFeedback({
        type: 'ok',
        text: `🎣 Brawo! Złowiono „${currentTarget.en}” (${currentTarget.pl})!`,
      });

      scheduleTimeout(() => {
        setFeedback(null);
        setHadMistake(false);
        setHintStage(0);
        setUsedFullHintOnRound(false);
        setTransitionLock(false);

        if (roundIdx + 1 < targets.length) {
          setRoundIdx((prev) => prev + 1);
        } else {
          playSfx('win');
          const effectiveMistakes = totalMistakes + fullHintsUsed;
          const masteryStars: 1 | 2 | 3 =
            effectiveMistakes === 0 ? 3 : effectiveMistakes <= 2 ? 2 : 1;
          const starsEarned =
            4 + (masteryStars === 3 ? 2 : 0) + bonusStarsRef.current;

          const result = grantCompletionReward({
            starsEarned,
            masteryStars,
            grantChestItem: false,
          });
          setFinished(result);
        }
      }, 700);
    } else if (swimmer.word) {
      playSfx('wrong');
      setHadMistake(true);
      setTotalMistakes((prev) => prev + 1);
      setHintStage(2);

      recordAttempt(currentTarget.id, { outcome: 'mistake' });

      setFeedback({
        type: 'hint',
        text: `To jest „${swimmer.word.en}” (${swimmer.word.pl})! Szukamy „${currentTarget.en}” (${currentTarget.pl}).`,
      });
      speakEnglish(currentTarget.en, 0.72);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl p-4 sm:p-6 shadow-2xl border-2 border-sky-200 space-y-3.5 my-auto overflow-x-hidden">
        {/* Nagłówek */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <AvatarView avatar={player.avatar} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase text-sky-600 truncate">
                {node.emoji} {node.namePl} • Łowienie Rybek • Wizyta #{previousVisits + 1}
              </p>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">
                {finished
                  ? 'Połów zakończony!'
                  : `Złów słowo ${roundIdx + 1} z ${targets.length}`}
              </h2>
            </div>
          </div>

          {!finished && (
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                onCancel();
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Plansza
            </button>
          )}
        </div>

        {!finished && currentTarget ? (
          <>
            {/* Pasek celu i audio */}
            <AudioPromptBar
              audioText={currentTarget.en}
              muted={muted}
              theme="sky"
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
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-sky-900 font-bold text-xs"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {hintStage === 0 ? 'Podpowiedź' : 'Znaczenie PL'}
                  </button>
                ) : undefined
              }
            >
              <p className="text-xs font-bold text-sky-700">
                🎣 Kliknij w wodzie pasujący obrazek! Omijaj stare buty 🥾
              </p>
              <p className="text-lg sm:text-xl font-black text-slate-900">
                Złów: <span className="text-sky-700">„{currentTarget.en}”</span>
                {hintStage >= 2 && (
                  <span className="ml-2 text-sm font-bold text-amber-700">
                    ({currentTarget.pl})
                  </span>
                )}
              </p>
              {hintStage >= 1 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[11px] font-bold">
                  {CATEGORY_LABELS_PL[currentTarget.category].emoji} Kategoria:{' '}
                  {CATEGORY_LABELS_PL[currentTarget.category].label}
                </span>
              )}
            </AudioPromptBar>

            {/* Scena rzeki */}
            <div
              className="relative h-[300px] sm:h-[340px] w-full rounded-3xl overflow-hidden border-2 border-sky-300 shadow-inner select-none"
              style={{
                background:
                  'linear-gradient(180deg, #bbf7d0 0%, #86efac 18%, #7dd3fc 22%, #38bdf8 55%, #0284c7 100%)',
              }}
            >
              {/* Brzeg, łódka i wędka */}
              <div className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10 bg-amber-100/90 px-3 py-1 rounded-full border border-amber-300 text-xs font-black text-amber-900 shadow-xs">
                <span>⛵</span>
                <span>Wędka {player.name}</span>
              </div>

              {/* Dekoracyjne fale */}
              <svg
                viewBox="0 0 600 320"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
              >
                <path
                  d="M 0 110 Q 75 98 150 110 T 300 110 T 450 110 T 600 110"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="4"
                  strokeDasharray="16 14"
                />
                <path
                  d="M 0 185 Q 75 173 150 185 T 300 185 T 450 185 T 600 185"
                  fill="none"
                  stroke="#e0f2fe"
                  strokeWidth="4"
                  strokeDasharray="12 18"
                />
                <path
                  d="M 0 260 Q 75 248 150 260 T 300 260 T 450 260 T 600 260"
                  fill="none"
                  stroke="#bae6fd"
                  strokeWidth="4"
                  strokeDasharray="18 14"
                />
              </svg>

              {/* Linka wędki rzucona po kliknięciu */}
              {castLine && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 w-full h-full z-20"
                >
                  <line
                    x1="50"
                    y1="10"
                    x2={castLine.xPct}
                    y2={castLine.yPct}
                    stroke="#fef08a"
                    strokeWidth="0.9"
                    strokeDasharray="2 1.2"
                  />
                  <circle
                    cx={castLine.xPct}
                    cy={castLine.yPct}
                    r="5.5"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="0.9"
                    opacity="0.85"
                  />
                </svg>
              )}

              {/* Płynące bąbelki z obrazkami, stary but i złota rybka */}
              {initialSwimmers
                .filter((s) => !s.isGoldenFish || !goldenCaughtIds.includes(s.id))
                .map((s) => (
                  <button
                    key={s.id}
                    ref={(el) => {
                      swimmerElsRef.current[s.id] = el;
                    }}
                    type="button"
                    disabled={transitionLock}
                    onClick={() => handleCatch(s)}
                    style={{
                      left: `${s.xPct}%`,
                      top: `${LANE_Y_PCT[s.lane]}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-18 sm:h-18 rounded-full border-3 flex flex-col items-center justify-center shadow-lg transition-transform active:scale-90 cursor-pointer z-10 ${
                      s.isGoldenFish
                        ? 'bg-gradient-to-br from-yellow-100 to-amber-200 border-amber-400 shadow-amber-300/80 ring-2 ring-yellow-300 hover:scale-110'
                        : s.isBoot
                          ? 'bg-amber-100/90 border-amber-400 hover:scale-105'
                          : 'bg-white/95 border-sky-200 hover:border-amber-400 hover:scale-110'
                    }`}
                    aria-label={
                      s.isGoldenFish
                        ? 'Złota rybka bonusowa'
                        : s.isBoot
                          ? 'Stary but'
                          : s.word?.pl || 'Obiekt'
                    }
                  >
                    <span className="text-3xl sm:text-4xl leading-none select-none">{s.emoji}</span>
                    <span className="text-[10px] font-black text-sky-900/70 leading-none mt-0.5">
                      {s.isGoldenFish ? '+1⭐' : s.isBoot ? '🥾' : '🐟'}
                    </span>
                  </button>
                ))}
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
          </>
        ) : (
          finished && (
            <MiniGameRewardScreen
              icon="🎣"
              title={`Brawo, ${player.name}! Świetny połów!`}
              result={finished}
              onContinue={() => onComplete(finished)}
            />
          )
        )}
      </div>
    </div>
  );
};
