import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Sparkles, Turtle, Volume2 } from 'lucide-react';
import { WordItem } from '../../types/game';
import { getMiniGameDistractors, selectMiniGameWords } from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { recordWordAttempt } from '../../utils/wordMastery';
import { AvatarView } from '../AvatarView';
import { MiniGameResult, StopoverMiniGameProps } from './types';

interface FallingDrop {
  id: string;
  word: WordItem | null; // null = szyszka (przeszkoda)
  emoji: string;
  isTarget: boolean;
  isPinecone: boolean;
  xPct: number;
  yPct: number;
  speedPct: number;
}

export const PineBasketGame: React.FC<StopoverMiniGameProps> = ({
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
      'food',
      'nature',
      'animals',
      'school',
    ])
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [hadMistake, setHadMistake] = useState(false);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [transitionLock, setTransitionLock] = useState(false);
  const [drops, setDrops] = useState<FallingDrop[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);
  const [finished, setFinished] = useState<MiniGameResult | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const basketElRef = useRef<HTMLDivElement | null>(null);
  const basketXRef = useRef(50);
  const keysHeldRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const dropsRef = useRef<FallingDrop[]>([]);
  const dropElsRef = useRef<Record<string, HTMLDivElement | null>>({});
  const spawnCounterRef = useRef(0);
  const transitionLockRef = useRef(false);
  const hadMistakeRef = useRef(false);
  const totalMistakesRef = useRef(0);
  const roundIdxRef = useRef(0);

  const latestProfileRef = useRef(player);
  useEffect(() => {
    latestProfileRef.current = player;
  }, [player]);

  const onUpdateProfileRef = useRef(onUpdateProfile);
  useEffect(() => {
    onUpdateProfileRef.current = onUpdateProfile;
  }, [onUpdateProfile]);

  useEffect(() => {
    transitionLockRef.current = transitionLock;
  }, [transitionLock]);

  useEffect(() => {
    hadMistakeRef.current = hadMistake;
  }, [hadMistake]);

  useEffect(() => {
    totalMistakesRef.current = totalMistakes;
  }, [totalMistakes]);

  useEffect(() => {
    roundIdxRef.current = roundIdx;
  }, [roundIdx]);

  const currentTarget = targets[roundIdx];
  const fallSpeedBase = physicsLevel === 1 ? 23 : physicsLevel === 2 ? 29 : 36;
  const spawnIntervalMs = physicsLevel === 1 ? 1050 : physicsLevel === 2 ? 900 : 760;

  useEffect(() => {
    if (!finished && currentTarget) {
      const t = window.setTimeout(() => speakEnglish(currentTarget.en, 0.92), 240);
      return () => window.clearTimeout(t);
    }
  }, [roundIdx, finished, currentTarget]);

  // Obsługa klawiatury Left/Right i A/D
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysHeldRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysHeldRef.current.right = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysHeldRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysHeldRef.current.right = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const moveBasketToPct = (nextX: number) => {
    const clamped = Math.max(10, Math.min(90, nextX));
    basketXRef.current = clamped;
    if (basketElRef.current) {
      basketElRef.current.style.left = `${clamped}%`;
    }
  };

  // Główna pętla spadających słówek i kolizji z koszykiem
  useEffect(() => {
    if (finished || !currentTarget) return;

    transitionLockRef.current = false;
    setTransitionLock(false);
    dropsRef.current = [];
    setDrops([]);
    spawnCounterRef.current = 0;

    const distractors = getMiniGameDistractors(currentTarget, player.englishLevel, 4);

    const createDrop = (): FallingDrop => {
      const step = spawnCounterRef.current++;
      // Co drugi spadający element to gwarantowany cel, czasem szyszka, reszta dystraktory
      const isTarget = step % 2 === 0;
      const isPinecone = !isTarget && step % 5 === 3;
      const randWrong = distractors[step % Math.max(1, distractors.length)] || currentTarget;

      // Dobierz xPct tak, aby kolejne dropy nie spadały na siebie
      const lanes = [16, 33, 50, 67, 84];
      const laneIdx = (step * 2 + Math.floor(Math.random() * 2)) % lanes.length;
      const xPct = lanes[laneIdx] + (Math.random() * 6 - 3);

      return {
        id: `drop_${roundIdxRef.current}_${step}_${Math.random().toString(36).slice(2, 5)}`,
        word: isPinecone ? null : isTarget ? currentTarget : randWrong,
        emoji: isPinecone ? '🌰' : isTarget ? currentTarget.emoji : randWrong.emoji,
        isTarget,
        isPinecone,
        xPct: Math.max(11, Math.min(89, xPct)),
        yPct: -8,
        speedPct: fallSpeedBase + Math.random() * 5,
      };
    };

    // Startuj od 1 elementu od razu
    const firstDrop = createDrop();
    dropsRef.current = [firstDrop];
    setDrops([firstDrop]);

    let lastTs = performance.now();
    let spawnAccMs = 0;
    let rafId = 0;
    let roundDoneTimer: number | null = null;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      // Sterowanie klawiaturą / przytrzymanym przyciskiem
      if (keysHeldRef.current.left) {
        moveBasketToPct(basketXRef.current - 68 * dt);
      }
      if (keysHeldRef.current.right) {
        moveBasketToPct(basketXRef.current + 68 * dt);
      }

      if (!transitionLockRef.current) {
        spawnAccMs += dt * 1000;
        let listChanged = false;

        if (spawnAccMs >= spawnIntervalMs && dropsRef.current.length < 5) {
          spawnAccMs = 0;
          dropsRef.current = [...dropsRef.current, createDrop()];
          listChanged = true;
        }

        const nextDrops: FallingDrop[] = [];
        for (const d of dropsRef.current) {
          d.yPct += d.speedPct * dt;

          // Kolizja z koszykiem (y ~ 78..91%, x ~ +/-13%)
          const caught =
            d.yPct >= 77 && d.yPct <= 91 && Math.abs(d.xPct - basketXRef.current) <= 13;

          if (caught) {
            listChanged = true;
            if (d.isPinecone) {
              playSfx('mud');
              setFeedback({
                type: 'hint',
                text: `Auć, twarda szyszka 🌰! Łap słówko „${currentTarget.en}”!`,
              });
            } else if (d.isTarget) {
              transitionLockRef.current = true;
              setTransitionLock(true);
              playSfx('correct');

              const updated = recordWordAttempt(latestProfileRef.current, currentTarget.id, {
                outcome: hadMistakeRef.current ? 'correct_after_mistake' : 'correct_first_try',
              });
              latestProfileRef.current = updated;
              onUpdateProfileRef.current(updated);

              setFeedback({
                type: 'ok',
                text: `🧺 Złapano „${currentTarget.en}” (${currentTarget.pl})! Super refleks!`,
              });

              roundDoneTimer = window.setTimeout(() => {
                setFeedback(null);
                setHadMistake(false);
                hadMistakeRef.current = false;
                setTransitionLock(false);
                transitionLockRef.current = false;

                if (roundIdxRef.current + 1 < targets.length) {
                  setRoundIdx((prev) => prev + 1);
                } else {
                  playSfx('win');
                  const mistakes = totalMistakesRef.current;
                  const masteryStars: 1 | 2 | 3 =
                    mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
                  const starsEarned = 4 + (masteryStars === 3 ? 2 : 0);

                  const withReward = {
                    ...latestProfileRef.current,
                    stars: latestProfileRef.current.stars + starsEarned,
                    missionsCompleted: latestProfileRef.current.missionsCompleted + 1,
                  };
                  latestProfileRef.current = withReward;
                  onUpdateProfileRef.current(withReward);
                  setFinished({ starsEarned, masteryStars });
                }
              }, 700);
            } else if (d.word) {
              playSfx('wrong');
              hadMistakeRef.current = true;
              setHadMistake(true);
              totalMistakesRef.current += 1;
              setTotalMistakes((prev) => prev + 1);

              const updated = recordWordAttempt(latestProfileRef.current, currentTarget.id, {
                outcome: 'mistake',
              });
              latestProfileRef.current = updated;
              onUpdateProfileRef.current(updated);

              setFeedback({
                type: 'hint',
                text: `Do koszyka wpadło „${d.word.en}” (${d.word.pl}) — łap „${currentTarget.en}” (${currentTarget.pl})!`,
              });
              speakEnglish(currentTarget.en, 0.72);
            }
            continue;
          }

          if (d.yPct > 106) {
            listChanged = true;
            continue;
          }

          const el = dropElsRef.current[d.id];
          if (el) {
            el.style.top = `${d.yPct}%`;
          }
          nextDrops.push(d);
        }

        if (listChanged) {
          dropsRef.current = nextDrops;
          setDrops([...nextDrops]);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (roundDoneTimer !== null) window.clearTimeout(roundDoneTimer);
    };
  }, [finished, currentTarget, player.englishLevel, fallSpeedBase, spawnIntervalMs, targets.length]);

  const handleStagePointer = (clientX: number) => {
    const stage = stageRef.current;
    if (!stage || finished) return;
    const rect = stage.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    moveBasketToPct(pct);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl p-4 sm:p-6 shadow-2xl border-2 border-emerald-200 space-y-3.5 my-auto overflow-x-hidden">
        {/* Nagłówek */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <AvatarView avatar={player.avatar} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase text-emerald-700 truncate">
                {node.emoji} {node.namePl} • Leśny Koszyk • Wizyta #{previousVisits + 1}
              </p>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">
                {finished
                  ? 'Koszyk pełen słówek!'
                  : `Złap do koszyka ${roundIdx + 1} z ${targets.length}`}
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
            <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-emerald-700">
                  🧺 Przesuwaj koszyk palcem lub przyciskami i łap słowo! Unikaj szyszek 🌰
                </p>
                <p className="text-lg sm:text-xl font-black text-slate-900">
                  Złap: <span className="text-emerald-700">„{currentTarget.en}”</span>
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
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Posłuchaj
                </button>
                <button
                  type="button"
                  onClick={() => speakEnglish(currentTarget.en, 0.65)}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-100 text-emerald-800 font-bold text-xs"
                >
                  <Turtle className="w-3.5 h-3.5" />
                  Wolniej
                </button>
              </div>
            </div>

            {/* Scena lasu ze spadającymi obiektami */}
            <div
              ref={stageRef}
              onPointerDown={(e) => handleStagePointer(e.clientX)}
              onPointerMove={(e) => {
                if (e.buttons > 0 || e.pointerType === 'touch') {
                  handleStagePointer(e.clientX);
                }
              }}
              className="touch-none relative h-[300px] sm:h-[340px] w-full rounded-3xl overflow-hidden border-2 border-emerald-300 shadow-inner select-none cursor-ew-resize"
              style={{
                touchAction: 'none',
                background:
                  'linear-gradient(180deg, #bae6fd 0%, #dcfce7 32%, #86efac 85%, #4ade80 100%)',
              }}
            >
              {/* Korony sosen */}
              <div className="pointer-events-none absolute top-1 inset-x-0 flex justify-around text-3xl opacity-80">
                <span>🌲</span>
                <span>🌳</span>
                <span>🌲</span>
                <span>🌳</span>
              </div>

              {/* Spadające obrazki i szyszki */}
              {drops.map((d) => (
                <div
                  key={d.id}
                  ref={(el) => {
                    dropElsRef.current[d.id] = el;
                  }}
                  style={{ left: `${d.xPct}%`, top: `${d.yPct}%` }}
                  className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-2xl flex items-center justify-center shadow-md border-2 ${
                    d.isPinecone
                      ? 'bg-amber-100 border-amber-500'
                      : 'bg-white/95 border-emerald-300'
                  }`}
                >
                  <span className="text-3xl leading-none">{d.emoji}</span>
                </div>
              ))}

              {/* Koszyk gracza */}
              <div
                ref={basketElRef}
                style={{ left: `${basketXRef.current}%`, bottom: '10px' }}
                className="pointer-events-none absolute -translate-x-1/2 w-24 h-14 rounded-2xl bg-amber-100 border-3 border-amber-600 shadow-lg flex items-center justify-center gap-1"
              >
                <span className="text-3xl leading-none">🧺</span>
              </div>
            </div>

            {/* Przyciski sterowania koszykiem na telefon */}
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onPointerDown={() => {
                  keysHeldRef.current.left = true;
                  moveBasketToPct(basketXRef.current - 9);
                }}
                onPointerUp={() => {
                  keysHeldRef.current.left = false;
                }}
                onPointerLeave={() => {
                  keysHeldRef.current.left = false;
                }}
                onPointerCancel={() => {
                  keysHeldRef.current.left = false;
                }}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-6 py-3 rounded-2xl bg-emerald-100 hover:bg-emerald-200 active:scale-95 text-emerald-900 font-black text-sm border border-emerald-300"
              >
                <ChevronLeft className="w-5 h-5" />
                W lewo
              </button>
              <button
                type="button"
                onPointerDown={() => {
                  keysHeldRef.current.right = true;
                  moveBasketToPct(basketXRef.current + 9);
                }}
                onPointerUp={() => {
                  keysHeldRef.current.right = false;
                }}
                onPointerLeave={() => {
                  keysHeldRef.current.right = false;
                }}
                onPointerCancel={() => {
                  keysHeldRef.current.right = false;
                }}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-6 py-3 rounded-2xl bg-emerald-100 hover:bg-emerald-200 active:scale-95 text-emerald-900 font-black text-sm border border-emerald-300"
              >
                W prawo
                <ChevronRight className="w-5 h-5" />
              </button>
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
              <div className="text-5xl">🧺</div>
              <div>
                <h3 className="text-2xl font-black text-emerald-700 flex items-center justify-center gap-2">
                  <Sparkles className="w-6 h-6 text-amber-500" />
                  Brawo, {player.name}! Piękne zbiory!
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
