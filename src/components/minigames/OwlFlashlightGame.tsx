import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Eye, Flashlight, Sparkles, Turtle, Volume2 } from 'lucide-react';
import { WordItem } from '../../types/game';
import { getMiniGameDistractors, selectMiniGameWords } from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { recordWordAttempt } from '../../utils/wordMastery';
import { AvatarView } from '../AvatarView';
import { MiniGameResult, StopoverMiniGameProps } from './types';

interface HiddenSpot {
  id: string;
  word: WordItem;
  isTarget: boolean;
  xPct: number;
  yPct: number;
}

const SPOT_SLOTS = [
  { xPct: 20, yPct: 28 },
  { xPct: 50, yPct: 23 },
  { xPct: 80, yPct: 28 },
  { xPct: 20, yPct: 71 },
  { xPct: 50, yPct: 76 },
  { xPct: 80, yPct: 71 },
];

export const OwlFlashlightGame: React.FC<StopoverMiniGameProps> = ({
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
      'nature',
      'toys',
      'clothes',
    ])
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [hadMistake, setHadMistake] = useState(false);
  const [showWordText, setShowWordText] = useState(false);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [transitionLock, setTransitionLock] = useState(false);
  const [focusedSpotId, setFocusedSpotId] = useState<string | null>(null);
  const [revealedWrongIds, setRevealedWrongIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);
  const [finished, setFinished] = useState<MiniGameResult | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const beamOverlayRef = useRef<HTMLDivElement | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const draggedTooFarRef = useRef(false);

  const latestProfileRef = useRef(player);
  useEffect(() => {
    latestProfileRef.current = player;
  }, [player]);

  const currentTarget = targets[roundIdx];
  const beamRadiusPx = physicsLevel === 1 ? 112 : physicsLevel === 2 ? 96 : 82;

  const spots = useMemo<HiddenSpot[]>(() => {
    if (!currentTarget) return [];
    const distractors = getMiniGameDistractors(currentTarget, player.englishLevel, 5);
    const allWords = [currentTarget, ...distractors];

    // Przetasuj sloty pozycji na każdą rundę
    const shuffledSlots = [...SPOT_SLOTS].sort(() => Math.random() - 0.5);
    return allWords.map((w, idx) => {
      const slot = shuffledSlots[idx % shuffledSlots.length];
      return {
        id: `${roundIdx}_${w.id}_${idx}`,
        word: w,
        isTarget: w.id === currentTarget.id,
        xPct: slot.xPct + (Math.random() * 6 - 3),
        yPct: slot.yPct + (Math.random() * 6 - 3),
      };
    });
  }, [currentTarget, player.englishLevel, roundIdx]);

  useEffect(() => {
    if (!finished && currentTarget) {
      const t = window.setTimeout(() => speakEnglish(currentTarget.en, 0.9), 260);
      return () => window.clearTimeout(t);
    }
  }, [roundIdx, finished, currentTarget]);

  const updateBeamAtClientPos = (clientX: number, clientY: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const lx = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const ly = Math.max(0, Math.min(rect.height, clientY - rect.top));

    if (beamOverlayRef.current) {
      beamOverlayRef.current.style.setProperty('--lx', `${lx}px`);
      beamOverlayRef.current.style.setProperty('--ly', `${ly}px`);
    }

    let closestId: string | null = null;
    let bestDist = beamRadiusPx;
    for (const s of spots) {
      const sx = (s.xPct / 100) * rect.width;
      const sy = (s.yPct / 100) * rect.height;
      const d = Math.hypot(sx - lx, sy - ly);
      if (d < bestDist) {
        bestDist = d;
        closestId = s.id;
      }
    }

    setFocusedSpotId((prev) => (prev === closestId ? prev : closestId));
  };

  const handlePickSpot = (spot: HiddenSpot) => {
    if (!currentTarget || transitionLock || finished) return;

    if (spot.isTarget) {
      setTransitionLock(true);
      playSfx('correct');

      const updated = recordWordAttempt(latestProfileRef.current, currentTarget.id, {
        outcome: hadMistake ? 'correct_after_mistake' : 'correct_first_try',
      });
      latestProfileRef.current = updated;
      onUpdateProfile(updated);

      setFeedback({
        type: 'ok',
        text: `🦉 Huhu! Świetnie! Znalazłeś „${currentTarget.en}” (${currentTarget.pl})!`,
      });

      window.setTimeout(() => {
        setFeedback(null);
        setHadMistake(false);
        setShowWordText(false);
        setRevealedWrongIds([]);
        setFocusedSpotId(null);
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
      }, 720);
    } else {
      playSfx('wrong');
      setHadMistake(true);
      setTotalMistakes((prev) => prev + 1);
      setRevealedWrongIds((prev) => (prev.includes(spot.id) ? prev : [...prev, spot.id]));

      const updated = recordWordAttempt(latestProfileRef.current, currentTarget.id, {
        outcome: 'mistake',
      });
      latestProfileRef.current = updated;
      onUpdateProfile(updated);

      setFeedback({
        type: 'hint',
        text: `Pod latarką jest „${spot.word.en}” (${spot.word.pl}). Szukaj „${currentTarget.en}” (${currentTarget.pl})!`,
      });
      speakEnglish(currentTarget.en, 0.72);
    }
  };

  const focusedSpot = spots.find((s) => s.id === focusedSpotId) || null;
  const shouldDisplayWord = player.englishLevel === 1 || hadMistake || showWordText;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl p-4 sm:p-6 shadow-2xl border-2 border-violet-200 space-y-3.5 my-auto overflow-x-hidden">
        {/* Nagłówek */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <AvatarView avatar={player.avatar} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase text-violet-700 truncate">
                {node.emoji} {node.namePl} • Nocna Latarka • Wizyta #{previousVisits + 1}
              </p>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">
                {finished
                  ? 'Zagadki Sowy ukończone!'
                  : `Znajdź w ciemności ${roundIdx + 1} z ${targets.length}`}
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
            <div className="flex flex-wrap items-center justify-between gap-2 bg-violet-50 border border-violet-200 rounded-2xl p-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-bold text-violet-700">
                  🦉 Przesuwaj palcem po lesie i wskaż, o czym mówi Mądra Sowa!
                </p>
                <p className="text-base sm:text-lg font-black text-slate-900">
                  {shouldDisplayWord ? (
                    <>
                      Sowa woła: <span className="text-violet-700">„{currentTarget.en}”</span>
                      {hadMistake && (
                        <span className="ml-1.5 text-sm font-bold text-slate-500">
                          ({currentTarget.pl})
                        </span>
                      )}
                    </>
                  ) : (
                    <span>🔊 Posłuchaj Sowy i poświeć latarką!</span>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakEnglish(currentTarget.en, 0.9)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs shadow-xs"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Posłuchaj
                </button>
                <button
                  type="button"
                  onClick={() => speakEnglish(currentTarget.en, 0.65)}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-violet-200 hover:bg-violet-100 text-violet-800 font-bold text-xs"
                >
                  <Turtle className="w-3.5 h-3.5" />
                  Wolniej
                </button>
                {!shouldDisplayWord && (
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setShowWordText(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Napis
                  </button>
                )}
              </div>
            </div>

            {/* Ciemna leśna polana z latarką */}
            <div
              ref={stageRef}
              onPointerDown={(e) => {
                pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
                draggedTooFarRef.current = false;
                updateBeamAtClientPos(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (pointerDownPosRef.current) {
                  const dist = Math.hypot(
                    e.clientX - pointerDownPosRef.current.x,
                    e.clientY - pointerDownPosRef.current.y
                  );
                  if (dist > 14) draggedTooFarRef.current = true;
                }
                updateBeamAtClientPos(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                pointerDownPosRef.current = null;
              }}
              className="touch-none relative h-[300px] sm:h-[340px] w-full rounded-3xl overflow-hidden border-2 border-indigo-900 bg-gradient-to-b from-slate-900 via-emerald-950 to-slate-950 select-none cursor-crosshair"
              style={{ touchAction: 'none' }}
            >
              {/* Nocne tło: krzaki i świetliki */}
              <div className="pointer-events-none absolute top-3 left-4 text-2xl opacity-75">🌲</div>
              <div className="pointer-events-none absolute top-3 right-4 text-2xl opacity-75">🦉</div>
              <div className="pointer-events-none absolute bottom-3 left-6 text-2xl opacity-70">🌿</div>
              <div className="pointer-events-none absolute bottom-3 right-6 text-2xl opacity-70">🌲</div>

              {/* 6 ukrytych obiektów */}
              {spots.map((spot) => {
                const isLit = spot.id === focusedSpotId;
                const alreadyWrong = revealedWrongIds.includes(spot.id);

                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => {
                      if (draggedTooFarRef.current) {
                        draggedTooFarRef.current = false;
                        return;
                      }
                      handlePickSpot(spot);
                    }}
                    style={{
                      left: `${spot.xPct}%`,
                      top: `${spot.yPct}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-18 h-18 rounded-2xl flex flex-col items-center justify-center transition-all duration-150 ${
                      isLit
                        ? 'z-30 scale-115 bg-amber-100/95 border-3 border-amber-400 shadow-xl'
                        : alreadyWrong
                          ? 'z-10 scale-95 bg-rose-950/60 border border-rose-400/50 opacity-60'
                          : 'z-10 bg-slate-800/40 border border-emerald-500/20'
                    }`}
                    aria-label={spot.word.pl}
                  >
                    <span
                      className={`text-4xl leading-none transition ${
                        isLit ? 'opacity-100' : 'opacity-25'
                      }`}
                    >
                      {spot.word.emoji}
                    </span>
                    {!isLit && (
                      <span className="text-[10px] text-amber-200/75 font-bold mt-0.5">✨</span>
                    )}
                  </button>
                );
              })}

              {/* Warstwa ciemności i stożek latarki */}
              <div
                ref={beamOverlayRef}
                className="pointer-events-none absolute inset-0 z-20 transition-opacity"
                style={{
                  background: `radial-gradient(circle ${beamRadiusPx}px at var(--lx, 50%) var(--ly, 50%), rgba(254, 249, 195, 0.22) 0%, rgba(15, 23, 42, 0.35) 55%, rgba(2, 6, 23, 0.93) 100%)`,
                }}
              />
            </div>

            {/* Wygodny duży przycisk złapania podświetlonego obiektu na telefon */}
            <div className="flex justify-center">
              <button
                type="button"
                disabled={!focusedSpot || transitionLock}
                onClick={() => focusedSpot && handlePickSpot(focusedSpot)}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-black text-base shadow transition ${
                  focusedSpot
                    ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 active:scale-95'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Flashlight className="w-5 h-5" />
                {focusedSpot
                  ? `Złap w świetle latarki: ${focusedSpot.word.emoji}`
                  : 'Poświeć latarką na ukryte obrazki powyżej...'}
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
              <div className="text-5xl">🦉</div>
              <div>
                <h3 className="text-2xl font-black text-emerald-700 flex items-center justify-center gap-2">
                  <Sparkles className="w-6 h-6 text-amber-500" />
                  Mądra Sowa jest pod wrażeniem, {player.name}!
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
