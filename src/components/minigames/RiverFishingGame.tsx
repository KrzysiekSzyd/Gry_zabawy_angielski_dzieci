import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Sparkles, Turtle, Volume2 } from 'lucide-react';
import { WordItem } from '../../types/game';
import { getMiniGameDistractors, selectMiniGameWords } from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { recordWordAttempt } from '../../utils/wordMastery';
import { AvatarView } from '../AvatarView';
import { MiniGameResult, StopoverMiniGameProps } from './types';

interface Swimmer {
  id: string;
  word: WordItem | null; // null = stary but (przeszkoda)
  emoji: string;
  isTarget: boolean;
  isBoot: boolean;
  lane: number; // 0, 1, 2
  dir: 1 | -1;
  speed: number;
  xPct: number;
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
    selectMiniGameWords(player.englishLevel, player.wordStats, 5, [
      'animals',
      'food',
      'nature',
      'colors',
    ])
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [hadMistake, setHadMistake] = useState(false);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [transitionLock, setTransitionLock] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);
  const [castLine, setCastLine] = useState<{ xPct: number; yPct: number; emoji: string } | null>(
    null
  );
  const [finished, setFinished] = useState<MiniGameResult | null>(null);

  const latestProfileRef = useRef(player);
  useEffect(() => {
    latestProfileRef.current = player;
  }, [player]);

  const currentTarget = targets[roundIdx];

  const baseSpeed = physicsLevel === 1 ? 13 : physicsLevel === 2 ? 18 : 24;

  const initialSwimmers = useMemo<Swimmer[]>(() => {
    if (!currentTarget) return [];
    const distractors = getMiniGameDistractors(currentTarget, player.englishLevel, 3);
    const items: { word: WordItem | null; emoji: string; isTarget: boolean; isBoot: boolean }[] = [
      { word: currentTarget, emoji: currentTarget.emoji, isTarget: true, isBoot: false },
      ...distractors.map((w) => ({
        word: w,
        emoji: w.emoji,
        isTarget: false,
        isBoot: false,
      })),
      { word: null, emoji: '🥾', isTarget: false, isBoot: true },
    ];

    // Rozłóż równomiernie na starcie, żeby elementy nie nachodziły na siebie
    const lanes = [0, 1, 2, 0, 1];
    return items.map((item, idx) => {
      const lane = lanes[idx % lanes.length];
      const dir: 1 | -1 = lane % 2 === 0 ? 1 : -1;
      return {
        id: `${roundIdx}_${idx}_${item.word?.id || 'boot'}`,
        word: item.word,
        emoji: item.emoji,
        isTarget: item.isTarget,
        isBoot: item.isBoot,
        lane,
        dir,
        speed: baseSpeed + (idx % 3) * 2.5,
        xPct: (idx * 20 + 10) % 92,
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

  // Płynna pętla animacji płynących rybek/przedmiotów przez bezpośredni DOM transform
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
          el.style.left = `${s.xPct}%`;
          el.style.top = `${LANE_Y_PCT[s.lane]}%`;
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

    window.setTimeout(() => {
      setCastLine(null);
    }, 520);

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

      const updated = recordWordAttempt(latestProfileRef.current, currentTarget.id, {
        outcome: hadMistake ? 'correct_after_mistake' : 'correct_first_try',
      });
      latestProfileRef.current = updated;
      onUpdateProfile(updated);

      setFeedback({
        type: 'ok',
        text: `🎣 Brawo! Złowiono „${currentTarget.en}” (${currentTarget.pl})!`,
      });

      window.setTimeout(() => {
        setFeedback(null);
        setHadMistake(false);
        setTransitionLock(false);

        if (roundIdx + 1 < targets.length) {
          setRoundIdx((prev) => prev + 1);
        } else {
          playSfx('win');
          const masteryStars: 1 | 2 | 3 =
            totalMistakes === 0 ? 3 : totalMistakes <= 2 ? 2 : 1;
          const starsEarned = 4 + (masteryStars === 3 ? 2 : 0);

          const withReward = {
            ...latestProfileRef.current,
            stars: latestProfileRef.current.stars + starsEarned,
            missionsCompleted: latestProfileRef.current.missionsCompleted + 1,
          };
          latestProfileRef.current = withReward;
          onUpdateProfile(withReward);
          setFinished({ starsEarned, masteryStars });
        }
      }, 700);
    } else if (swimmer.word) {
      playSfx('wrong');
      setHadMistake(true);
      setTotalMistakes((prev) => prev + 1);

      const updated = recordWordAttempt(latestProfileRef.current, currentTarget.id, {
        outcome: 'mistake',
      });
      latestProfileRef.current = updated;
      onUpdateProfile(updated);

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
            <div className="flex flex-wrap items-center justify-between gap-2 bg-sky-50 border border-sky-200 rounded-2xl p-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-sky-700">
                  🎣 Kliknij w wodzie pasujący obrazek! Omijaj stare buty 🥾
                </p>
                <p className="text-lg sm:text-xl font-black text-slate-900">
                  Złów: <span className="text-sky-700">„{currentTarget.en}”</span>
                  {(player.englishLevel === 1 || hadMistake) && (
                    <span className="ml-2 text-sm font-bold text-slate-500">
                      ({currentTarget.pl})
                    </span>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakEnglish(currentTarget.en, 0.92)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs shadow-xs"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Posłuchaj
                </button>
                <button
                  type="button"
                  onClick={() => speakEnglish(currentTarget.en, 0.65)}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-sky-800 font-bold text-xs"
                >
                  <Turtle className="w-3.5 h-3.5" />
                  Wolniej
                </button>
              </div>
            </div>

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

              {/* Płynące bąbelki z obrazkami i stary but */}
              {initialSwimmers.map((s) => (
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
                    s.isBoot
                      ? 'bg-amber-100/90 border-amber-400 hover:scale-105'
                      : 'bg-white/95 border-sky-200 hover:border-amber-400 hover:scale-110'
                  }`}
                  aria-label={s.isBoot ? 'Stary but' : s.word?.pl || 'Obiekt'}
                >
                  <span className="text-3xl sm:text-4xl leading-none select-none">{s.emoji}</span>
                  <span className="text-[10px] font-black text-sky-900/70 leading-none mt-0.5">
                    {s.isBoot ? '🥾' : '🐟'}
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
            <div className="text-center py-4 space-y-4">
              <div className="text-5xl">🎣</div>
              <div>
                <h3 className="text-2xl font-black text-emerald-700 flex items-center justify-center gap-2">
                  <Sparkles className="w-6 h-6 text-amber-500" />
                  Brawo, {player.name}! Świetny połów!
                </h3>
                <p className="text-slate-700 font-bold mt-1">
                  Ocena miejsca: {'⭐'.repeat(finished.masteryStars)}
                  {'☆'.repeat(3 - finished.masteryStars)} • Zdobyte gwiazdki:{' '}
                  <span className="text-amber-600">+{finished.starsEarned} ⭐</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  onComplete(finished);
                }}
                className="px-8 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-lg shadow-lg"
              >
                Wróć na Planszę Przygody!
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
};
