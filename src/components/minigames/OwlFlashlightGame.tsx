import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Eye, Flashlight } from 'lucide-react';
import { WordItem } from '../../types/game';
import { getMiniGameDistractors, selectMiniGameWords } from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { shuffleArray } from '../../utils/shuffle';
import { useVoiceAvailability } from '../../utils/useVoiceAvailability';
import { useSafeTimeouts } from '../../utils/useSafeTimeouts';
import { AvatarView } from '../AvatarView';
import { AudioPromptBar } from './shared/AudioPromptBar';
import { MiniGameRewardScreen } from './shared/MiniGameRewardScreen';
import { useMiniGameProfile } from './shared/useMiniGameProfile';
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
  const [bonusFireflyCaught, setBonusFireflyCaught] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);
  const [finished, setFinished] = useState<MiniGameResult | null>(null);

  const { scheduleTimeout } = useSafeTimeouts();
  const bonusStarsRef = useRef(0);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const beamOverlayRef = useRef<HTMLDivElement | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const draggedTooFarRef = useRef(false);
  const spotLitSinceRef = useRef<{ id: string | null; at: number }>({ id: null, at: 0 });
  const spotLitBeforeDownRef = useRef<{ id: string | null; at: number }>({ id: null, at: 0 });

  const { recordAttempt, grantCompletionReward } = useMiniGameProfile(
    player,
    onUpdateProfile
  );

  const currentTarget = targets[roundIdx];
  const beamRadiusPx = physicsLevel === 1 ? 112 : physicsLevel === 2 ? 96 : 82;

  const spots = useMemo<HiddenSpot[]>(() => {
    if (!currentTarget) return [];
    const distractors = getMiniGameDistractors(currentTarget, player.englishLevel, 5);
    const allWords = [currentTarget, ...distractors];

    // Przetasuj sloty pozycji na każdą rundę (Fisher-Yates)
    const shuffledSlots = shuffleArray(SPOT_SLOTS);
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
    spotLitSinceRef.current = { id: null, at: 0 };
    spotLitBeforeDownRef.current = { id: null, at: 0 };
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

    if (closestId !== spotLitSinceRef.current.id) {
      spotLitSinceRef.current = { id: closestId, at: performance.now() };
    }
    setFocusedSpotId((prev) => (prev === closestId ? prev : closestId));
  };

  const handlePickSpot = (spot: HiddenSpot) => {
    if (!currentTarget || transitionLock || finished) return;

    if (spot.isTarget) {
      setTransitionLock(true);
      playSfx('correct');

      recordAttempt(currentTarget.id, {
        outcome: hadMistake ? 'correct_after_mistake' : 'correct_first_try',
      });

      setFeedback({
        type: 'ok',
        text: `🦉 Huhu! Świetnie! Znalazłeś „${currentTarget.en}” (${currentTarget.pl})!`,
      });

      scheduleTimeout(() => {
        setFeedback(null);
        setHadMistake(false);
        setShowWordText(false);
        setRevealedWrongIds([]);
        setFocusedSpotId(null);
        spotLitSinceRef.current = { id: null, at: 0 };
        setTransitionLock(false);

        if (roundIdx + 1 < targets.length) {
          setRoundIdx((prev) => prev + 1);
        } else {
          playSfx('win');
          const masteryStars: 1 | 2 | 3 =
            totalMistakes === 0 ? 3 : totalMistakes <= 2 ? 2 : 1;
          const starsEarned = 4 + (masteryStars === 3 ? 2 : 0) + bonusStarsRef.current;

          const result = grantCompletionReward({
            starsEarned,
            masteryStars,
            grantChestItem: false,
          });
          setFinished(result);
        }
      }, 720);
    } else {
      playSfx('wrong');
      setHadMistake(true);
      setTotalMistakes((prev) => prev + 1);
      setRevealedWrongIds((prev) => (prev.includes(spot.id) ? prev : [...prev, spot.id]));

      recordAttempt(currentTarget.id, { outcome: 'mistake' });

      setFeedback({
        type: 'hint',
        text: `Pod latarką jest „${spot.word.en}” (${spot.word.pl}). Szukaj „${currentTarget.en}” (${currentTarget.pl})!`,
      });
      speakEnglish(currentTarget.en, 0.72);
    }
  };

  const { muted, voiceUnavailable } = useVoiceAvailability();
  const focusedSpot = spots.find((s) => s.id === focusedSpotId) || null;
  const shouldDisplayWord =
    player.englishLevel === 1 || hadMistake || showWordText || voiceUnavailable;
  const revealedByVoiceFallback =
    player.englishLevel > 1 && !hadMistake && !showWordText && voiceUnavailable;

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
            <AudioPromptBar
              audioText={currentTarget.en}
              muted={muted}
              normalRate={0.9}
              theme="violet"
              listenLabel="Posłuchaj"
              mutedLabel="Posłuchaj (🔇)"
              listenTitle={muted ? 'Dźwięk jest wyciszony' : 'Odtwórz po angielsku'}
              extraButtons={
                !shouldDisplayWord ? (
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
                ) : undefined
              }
            >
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
                    {revealedByVoiceFallback && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                        {muted ? '🔇 Dźwięk wyciszony' : '🔇 Brak lektora'}
                      </span>
                    )}
                  </>
                ) : (
                  <span>🔊 Posłuchaj Sowy i poświeć latarką!</span>
                )}
              </p>
            </AudioPromptBar>

            {/* Ciemna leśna polana z latarką */}
            <div
              ref={stageRef}
              onPointerDown={(e) => {
                spotLitBeforeDownRef.current = { ...spotLitSinceRef.current };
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
              {/* Nocne tło: księżyc, drzewa i świetliki */}
              <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-amber-100/20 blur-md" />
              <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 text-2xl opacity-75">🌙</div>
              <div className="pointer-events-none absolute top-3 left-4 text-2xl opacity-75">🌲</div>
              <div className="pointer-events-none absolute top-3 right-4 text-2xl opacity-80">🦉</div>
              <div className="pointer-events-none absolute bottom-3 left-6 text-2xl opacity-70">🌿</div>
              <div className="pointer-events-none absolute bottom-3 right-6 text-2xl opacity-70">🌲</div>

              {/* Migoczące leśne świetliki (klimat) */}
              {[
                { left: '14%', top: '48%', delay: '0s' },
                { left: '34%', top: '16%', delay: '0.6s' },
                { left: '66%', top: '19%', delay: '1.1s' },
                { left: '88%', top: '52%', delay: '0.3s' },
                { left: '38%', top: '86%', delay: '0.9s' },
                { left: '64%', top: '84%', delay: '1.4s' },
              ].map((f, idx) => (
                <span
                  key={idx}
                  style={{ left: f.left, top: f.top, animationDelay: f.delay }}
                  className="pointer-events-none absolute w-2 h-2 rounded-full bg-amber-200/80 shadow-[0_0_10px_3px_rgba(253,224,71,0.75)] animate-pulse"
                />
              ))}

              {/* Złoty świetlik bonusowy do złapania (+1 ⭐, raz na grę) */}
              {!bonusFireflyCaught && roundIdx >= 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playSfx('star');
                    bonusStarsRef.current = 1;
                    setBonusFireflyCaught(true);
                    setFeedback({
                      type: 'ok',
                      text: '✨ Złapałeś magicznego świetlika (+1 ⭐)!',
                    });
                  }}
                  style={{ left: '50%', top: '48%' }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-amber-300/35 border border-yellow-200/80 shadow-[0_0_16px_5px_rgba(253,224,71,0.65)] flex items-center justify-center animate-bounce cursor-pointer"
                  aria-label="Złap magicznego świetlika bonusowego"
                >
                  <span className="text-lg leading-none">✨</span>
                </button>
              )}

              {/* 6 ukrytych obiektów */}
              {spots.map((spot) => {
                const isLit = spot.id === focusedSpotId;
                const alreadyWrong = revealedWrongIds.includes(spot.id);

                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={(e) => {
                      if (draggedTooFarRef.current) {
                        draggedTooFarRef.current = false;
                        return;
                      }
                      const pointerAlreadyLitLongEnough =
                        e.detail === 0
                          ? isLit
                          : isLit &&
                            spotLitBeforeDownRef.current.id === spot.id &&
                            performance.now() - spotLitBeforeDownRef.current.at >= 180;
                      if (!pointerAlreadyLitLongEnough) {
                        spotLitSinceRef.current = { id: spot.id, at: performance.now() };
                        setFocusedSpotId(spot.id);
                        playSfx('click');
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
                    aria-label={isLit || alreadyWrong ? spot.word.pl : 'Ukryty obiekt w ciemności'}
                  >
                    <span
                      className={`text-4xl leading-none transition ${
                        isLit ? 'opacity-100' : alreadyWrong ? 'opacity-55' : 'opacity-0'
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
                    : 'bg-slate-100 text-slate-600 cursor-not-allowed border border-slate-300'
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
            <MiniGameRewardScreen
              icon="🦉"
              title={`Mądra Sowa jest pod wrażeniem, ${player.name}!`}
              result={finished}
              onContinue={() => onComplete(finished)}
            />
          )
        )}
      </div>
    </div>
  );
};
