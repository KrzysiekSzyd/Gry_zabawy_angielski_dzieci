import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Eye, Scissors, Sparkles, Turtle, Volume2, Gift } from 'lucide-react';
import { PlayerProfile, QuizQuestion } from '../types/game';
import { AVATAR_ITEMS } from '../data/avatarItems';
import { generateWebRescueQuestion } from '../data/vocabulary';
import { AvatarView } from './AvatarView';
import { playSfx, speakEnglish } from '../utils/audio';
import { useVoiceAvailability } from '../utils/useVoiceAvailability';
import { useSafeTimeouts } from '../utils/useSafeTimeouts';
import { recordWordAttempt } from '../utils/wordMastery';

interface Mission1Stage2WebProps {
  team: PlayerProfile[];
  onUpdateProfile: (updated: PlayerProfile) => void;
  onComplete: (starsByPlayer: Record<string, number>) => void;
  onExitToMenu: () => void;
}

const TOTAL_THREADS = 5;

const THREAD_ANCHORS = [
  { x1: 112, y1: 382, x2: 262, y2: 568, labelX: 180, labelY: 468 },
  { x1: 620, y1: 635, x2: 405, y2: 638, labelX: 515, labelY: 636 },
  { x1: 48, y1: 638, x2: 222, y2: 638, labelX: 132, labelY: 638 },
  { x1: 538, y1: 862, x2: 376, y2: 710, labelX: 458, labelY: 788 },
  { x1: 432, y1: 492, x2: 356, y2: 576, labelX: 398, labelY: 530 },
];

export const Mission1Stage2Web: React.FC<Mission1Stage2WebProps> = ({
  team,
  onUpdateProfile,
  onComplete,
  onExitToMenu,
}) => {
  // Jeśli gra 2+ graczy — wybieramy losowo przyjaciela w sieci; przy 1 graczu ratujemy zwierzaka / Tygryska
  const [trappedIndex] = useState<number>(() =>
    team.length >= 2 ? Math.floor(Math.random() * team.length) : -1
  );

  const trappedPlayer = trappedIndex >= 0 ? team[trappedIndex] : null;
  const rescuers = useMemo(
    () => (trappedIndex >= 0 ? team.filter((_, idx) => idx !== trappedIndex) : team),
    [team, trappedIndex]
  );

  const soloPet = useMemo(() => {
    if (trappedPlayer) return null;
    const playerPetId = team[0]?.avatar.pet;
    const found = AVATAR_ITEMS.find((i) => i.id === playerPetId && i.id !== 'pet_none');
    return found
      ? { name: found.labelPl, emoji: found.emoji }
      : { name: 'Leśny Tygrysek', emoji: '🐯' };
  }, [team, trappedPlayer]);

  const [threadIndex, setThreadIndex] = useState(0);
  const [cutCount, setCutCount] = useState(0);
  const [justCutIndex, setJustCutIndex] = useState<number | null>(null);
  const [phase, setPhase] = useState<'rescue' | 'rescued'>('rescue');

  const currentRescuer = rescuers[threadIndex % rescuers.length];

  const [usedWordIds, setUsedWordIds] = useState<string[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion>(() =>
    generateWebRescueQuestion(
      rescuers[0].englishLevel,
      rescuers[0].reviewWords,
      [],
      0,
      rescuers[0].wordStats
    )
  );
  const [hadMistake, setHadMistake] = useState(false);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [revealedListeningText, setRevealedListeningText] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);

  const { muted, voiceUnavailable } = useVoiceAvailability();
  const { scheduleTimeout } = useSafeTimeouts();

  const [starsByPlayer, setStarsByPlayer] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const p of team) {
      initial[p.id] = 0;
    }
    return initial;
  });

  // Lektor czyta pytanie po angielsku przy pojawieniu się nowej nici
  useEffect(() => {
    if (phase === 'rescue' && currentQuestion) {
      const timer = window.setTimeout(() => {
        speakEnglish(currentQuestion.audioText, 0.92);
      }, 240);
      return () => window.clearTimeout(timer);
    }
  }, [phase, currentQuestion]);

  const handleAnswer = (optionIdx: number) => {
    if (phase !== 'rescue' || isAdvancing || eliminatedIndices.includes(optionIdx)) return;

    if (optionIdx === currentQuestion.correctIndex) {
      setIsAdvancing(true);
      playSfx('snap');

      const nextCut = threadIndex + 1;
      setCutCount(nextCut);
      setJustCutIndex(threadIndex);

      const earnedNow = hadMistake ? 1 : 2;
      const updatedStars: Record<string, number> = {
        ...starsByPlayer,
        [currentRescuer.id]: (starsByPlayer[currentRescuer.id] ?? 0) + earnedNow,
      };
      if (nextCut >= TOTAL_THREADS && trappedPlayer) {
        updatedStars[trappedPlayer.id] = (updatedStars[trappedPlayer.id] ?? 0) + 2;
      }
      setStarsByPlayer(updatedStars);

      onUpdateProfile(
        recordWordAttempt(currentRescuer, currentQuestion.wordId, {
          outcome: hadMistake ? 'correct_after_mistake' : 'correct_first_try',
        })
      );

      setFeedback({
        type: 'ok',
        text: `✂️ Ciach! „${currentQuestion.promptEn}” przecina nić nr ${nextCut}! (+${earnedNow} ⭐)`,
      });

      const nextUsed = [...usedWordIds, currentQuestion.wordId];
      setUsedWordIds(nextUsed);

      scheduleTimeout(() => {
        setFeedback(null);
        setJustCutIndex(null);
        setHadMistake(false);
        setEliminatedIndices([]);
        setIsAdvancing(false);
        setRevealedListeningText(false);

        if (nextCut < TOTAL_THREADS) {
          const nextIdx = nextCut;
          const nextRescuer = rescuers[nextIdx % rescuers.length];
          setThreadIndex(nextIdx);
          setCurrentQuestion(
            generateWebRescueQuestion(
              nextRescuer.englishLevel,
              nextRescuer.reviewWords,
              nextUsed,
              nextIdx,
              nextRescuer.wordStats
            )
          );
        } else {
          playSfx('rescue');
          setPhase('rescued');
        }
      }, 780);
    } else {
      playSfx('wrong');
      setHadMistake(true);
      setEliminatedIndices((prev) => (prev.includes(optionIdx) ? prev : [...prev, optionIdx]));
      onUpdateProfile(
        recordWordAttempt(currentRescuer, currentQuestion.wordId, {
          outcome: 'mistake',
        })
      );
      setFeedback({
        type: 'hint',
        text: `Podpowiedź: ${currentQuestion.hintPl} Spróbuj jeszcze raz!`,
      });
      speakEnglish(currentQuestion.audioText, 0.72);
    }
  };

  const remaining = TOTAL_THREADS - cutCount;
  const trappedDisplayName = trappedPlayer ? trappedPlayer.name : soloPet?.name ?? 'Leśny Tygrysek';
  const bubbleText =
    phase === 'rescued'
      ? `Hurra! Już na wolności! Dziękuję Wam! 🎉`
      : cutCount === 0
      ? `Ratunku! Pająk Gitgit złapał mnie w swoją pajęczynę! Przetnijcie ${TOTAL_THREADS} nici!`
      : `Super! ${remaining === 1 ? 'Została jeszcze tylko 1 nić!' : `Zostały jeszcze tylko ${remaining} nici!`}`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-950 via-teal-900 to-emerald-900 p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Nagłówek etapu */}
        <header className="flex items-center justify-between bg-white/95 rounded-3xl p-3.5 sm:p-4 shadow-md border border-emerald-200">
          <button
            type="button"
            onClick={onExitToMenu}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Wyjdź
          </button>

          {phase === 'rescue' ? (
            <div className="flex items-center gap-3">
              <AvatarView avatar={currentRescuer.avatar} size="sm" />
              <div>
                <p className="text-[11px] font-bold uppercase text-emerald-600">
                  Ratuje teraz ({cutCount + 1}/{TOTAL_THREADS})
                </p>
                <p className="font-black text-slate-800 text-base sm:text-lg leading-tight">
                  {currentRescuer.name}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <p className="text-xs font-bold uppercase text-emerald-600">Misja Uratowana!</p>
              <p className="font-black text-slate-800 text-base sm:text-lg">
                {trappedDisplayName} już na wolności!
              </p>
            </div>
          )}

          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-slate-400 uppercase">Misja 1 • Etap 2</p>
            <p className="text-sm font-extrabold text-emerald-700">🕸️ Pajęczyna pająka Gitgita</p>
          </div>
        </header>

        {/* Główny układ: lewa kolumna scena pajęczyny Gitgita, prawa kolumna pytanie / nagroda */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Scena ilustrowanej leśnej pajęczyny pająka Gitgita */}
          <div className="lg:col-span-5 relative bg-gradient-to-b from-emerald-900 via-emerald-950 to-teal-950 rounded-3xl p-4 border-2 border-emerald-500/40 shadow-xl flex flex-col items-center gap-3">
            {/* Dymek uwięzionego */}
            <div className="bg-white text-slate-800 px-4 py-2.5 rounded-2xl shadow-md text-xs sm:text-sm font-extrabold text-center w-full border-2 border-emerald-200">
              💬 <span className="text-emerald-700">{trappedDisplayName}:</span> „{bubbleText}”
            </div>

            {/* Ilustracja pajęczyny + interaktywna nakładka nici + uwięziony bohater */}
            <div className="relative w-full max-w-[360px] lg:max-w-none mx-auto aspect-[3/4] rounded-2xl overflow-hidden border-2 border-emerald-400/35 shadow-xl bg-emerald-950">
              <img
                src={`${import.meta.env.BASE_URL}images/gitgit_web_scene.jpg`}
                alt="Pajęczyna pająka Gitgita"
                className="w-full h-full object-cover select-none pointer-events-none"
              />

              {/* Subtelny podpis pająka Gitgita */}
              <div className="absolute top-2.5 right-2.5 bg-slate-950/75 backdrop-blur-xs text-amber-200 text-[11px] font-extrabold px-2.5 py-1 rounded-full border border-amber-300/35 shadow">
                🕷️ Pająk Gitgit
              </div>

              {/* 5 interaktywnych nici dopasowanych do promieni pajęczyny */}
              <svg
                viewBox="0 0 768 1024"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <defs>
                  <filter id="threadGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {THREAD_ANCHORS.map((t, idx) => {
                  const isCut = idx < cutCount;
                  const isActive = idx === threadIndex && phase === 'rescue';
                  const isSnapping = justCutIndex === idx;
                  const stubX = t.x1 + (t.x2 - t.x1) * 0.24;
                  const stubY = t.y1 + (t.y2 - t.y1) * 0.24;

                  return (
                    <g key={idx}>
                      {!isCut ? (
                        <>
                          <line
                            x1={t.x1}
                            y1={t.y1}
                            x2={t.x2}
                            y2={t.y2}
                            stroke={isActive ? '#fde047' : '#f1f5f9'}
                            strokeWidth={isActive ? 11 : 7}
                            strokeLinecap="round"
                            opacity={isActive ? 0.96 : 0.72}
                            filter={isActive ? 'url(#threadGlow)' : undefined}
                          />
                          {isActive && (
                            <circle
                              cx={t.labelX}
                              cy={t.labelY}
                              r="33"
                              fill="#fde047"
                              opacity="0.35"
                              className="animate-ping"
                            />
                          )}
                          <circle
                            cx={t.labelX}
                            cy={t.labelY}
                            r="24"
                            fill={isActive ? '#facc15' : '#1e293b'}
                            fillOpacity={isActive ? 1 : 0.88}
                            stroke="#ffffff"
                            strokeWidth="4.5"
                          />
                          <text
                            x={t.labelX}
                            y={t.labelY + 9}
                            textAnchor="middle"
                            fontSize="26"
                            fontWeight="900"
                            fill={isActive ? '#451a03' : '#ffffff'}
                          >
                            {idx + 1}
                          </text>
                        </>
                      ) : (
                        <>
                          {/* Zerwana końcówka nici przy brzegu sieci */}
                          <line
                            x1={t.x1}
                            y1={t.y1}
                            x2={stubX}
                            y2={stubY + 26}
                            stroke="#cbd5e1"
                            strokeWidth="5"
                            strokeDasharray="10 10"
                            opacity={0.55}
                          />
                          {isSnapping && (
                            <text x={t.labelX} y={t.labelY + 16} textAnchor="middle" fontSize="54">
                              ✂️
                            </text>
                          )}
                        </>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Uwięziony bohater lub zwierzak na środku pajęczyny (po ratunku spada na mech, zostawiając pustą sieć) */}
              <div
                className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-out flex flex-col items-center ${
                  phase === 'rescued'
                    ? 'left-[44%] top-[85%] w-[30%] scale-105'
                    : 'left-[40.9%] top-[62.3%] w-[28%]'
                }`}
              >
                <div className="relative w-full aspect-square">
                  {trappedPlayer ? (
                    <AvatarView avatar={trappedPlayer.avatar} size="responsive" />
                  ) : (
                    <div className="w-full h-full rounded-full bg-amber-100 border-4 border-white shadow-xl flex items-center justify-center">
                      <span className="text-4xl sm:text-5xl">{soloPet?.emoji ?? '🐯'}</span>
                    </div>
                  )}
                </div>
                <span
                  className={`mt-1 text-[10px] sm:text-xs font-extrabold px-2.5 py-0.5 rounded-full whitespace-nowrap shadow ${
                    phase === 'rescued'
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-900/85 text-white border border-white/25'
                  }`}
                >
                  {phase === 'rescued' ? '✨ Wolność!' : 'W sieci!'}
                </span>
              </div>
            </div>

            {/* Pasek przeciętych nici */}
            <div className="flex flex-wrap justify-center items-center gap-2 pt-0.5">
              {Array.from({ length: TOTAL_THREADS }).map((_, idx) => (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black transition ${
                    idx < cutCount
                      ? 'bg-emerald-400 text-emerald-950'
                      : idx === threadIndex && phase === 'rescue'
                      ? 'bg-amber-300 text-amber-950 ring-2 ring-white'
                      : 'bg-emerald-950/60 text-emerald-200 border border-emerald-500/40'
                  }`}
                >
                  <Scissors className="w-3 h-3" />
                  {idx + 1}
                </span>
              ))}
            </div>
          </div>

          {/* Karta pytania lub podsumowanie ratunku */}
          <div className="lg:col-span-7">
            {phase === 'rescue' ? (
              (() => {
                const shouldHideListeningWord =
                  Boolean(currentQuestion.hideText) &&
                  !voiceUnavailable &&
                  !revealedListeningText;
                return (
                  <div className="bg-white rounded-3xl p-5 sm:p-7 shadow-md border border-emerald-100 space-y-5">
                    <div className="bg-sky-50 rounded-2xl p-4 sm:p-5 border border-sky-100 space-y-3 text-center">
                      <p className="text-slate-700 font-bold text-base sm:text-lg">
                        {currentQuestion.promptPl}
                      </p>

                      {shouldHideListeningWord ? (
                        <p className="text-xl sm:text-2xl font-black text-sky-800">
                          🎧 Posłuchaj lektora!
                        </p>
                      ) : (
                        <div className="space-y-1">
                          <p className="text-2xl sm:text-3xl font-black text-sky-800 tracking-wide">
                            „{currentQuestion.promptEn}”
                          </p>
                          {currentQuestion.hideText && voiceUnavailable && (
                            <p className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                              {muted
                                ? '🔇 Dźwięk wyciszony — pokazano napis'
                                : '🔇 Brak lektora — pokazano napis'}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => speakEnglish(currentQuestion.audioText, 0.92)}
                          title={muted ? 'Dźwięk jest wyciszony' : 'Odtwórz po angielsku'}
                          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm shadow ${
                            muted
                              ? 'bg-slate-200 text-slate-600'
                              : 'bg-sky-500 hover:bg-sky-600 text-white'
                          }`}
                        >
                          <Volume2 className="w-4 h-4" />
                          {muted ? 'Posłuchaj (🔇)' : 'Posłuchaj'}
                        </button>
                        <button
                          type="button"
                          onClick={() => speakEnglish(currentQuestion.audioText, 0.65)}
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
                    </div>

                <div className="grid grid-cols-2 gap-3">
                  {currentQuestion.options.map((opt, idx) => {
                    const isEliminated = eliminatedIndices.includes(idx);
                    const isCorrectAndDone = isAdvancing && idx === currentQuestion.correctIndex;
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
              })()
            ) : (
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border-2 border-emerald-300 text-center space-y-5">
                <h2 className="text-2xl sm:text-3xl font-black text-emerald-700 flex items-center justify-center gap-2">
                  <Sparkles className="w-7 h-7 text-amber-500" />
                  Udało się! {trappedDisplayName} już na wolności!
                </h2>
                <p className="text-slate-600 font-medium">
                  Świetna współpraca! Wszystkie 5 nici pajęczyny pająka Gitgita przecięte. Oto zdobyte gwiazdki z etapu:
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5 text-left">
                  {team.map((player) => (
                    <div
                      key={player.id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50 border border-emerald-200"
                    >
                      <span className="font-extrabold text-slate-800">{player.name}</span>
                      <span className="font-black text-amber-600">
                        ⭐ +{starsByPlayer[player.id] ?? 0}
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('win');
                    onComplete(starsByPlayer);
                  }}
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-amber-400 hover:bg-amber-500 text-amber-950 font-black text-lg shadow-lg"
                >
                  <Gift className="w-6 h-6" />
                  Otwórz Skrzynię Skarbów! 🎁
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
