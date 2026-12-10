import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Scissors, Sparkles, Turtle, Volume2, Gift } from 'lucide-react';
import { PlayerProfile, QuizQuestion } from '../types/game';
import { AVATAR_ITEMS } from '../data/avatarItems';
import { generateWebRescueQuestion } from '../data/vocabulary';
import { AvatarView } from './AvatarView';
import { playSfx, speakEnglish } from '../utils/audio';

interface Mission1Stage2WebProps {
  team: PlayerProfile[];
  onUpdateProfile: (updated: PlayerProfile) => void;
  onComplete: (starsByPlayer: Record<string, number>) => void;
  onExitToMenu: () => void;
}

const TOTAL_THREADS = 5;

const THREAD_ANCHORS = [
  { x1: 36, y1: 32, x2: 145, y2: 96, labelX: 82, labelY: 56 },
  { x1: 284, y1: 32, x2: 175, y2: 96, labelX: 238, labelY: 56 },
  { x1: 20, y1: 122, x2: 136, y2: 112, labelX: 70, labelY: 116 },
  { x1: 300, y1: 122, x2: 184, y2: 112, labelX: 250, labelY: 116 },
  { x1: 160, y1: 18, x2: 160, y2: 76, labelX: 160, labelY: 42 },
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
    generateWebRescueQuestion(rescuers[0].englishLevel, rescuers[0].reviewWords, [], 0)
  );
  const [hadMistake, setHadMistake] = useState(false);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);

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

      // Aktualizacja powtórek aktualnego ratownika
      let nextReview = [...currentRescuer.reviewWords];
      if (!hadMistake) {
        nextReview = nextReview.filter((id) => id !== currentQuestion.wordId);
      } else if (!nextReview.includes(currentQuestion.wordId)) {
        nextReview.push(currentQuestion.wordId);
      }
      if (nextReview.length !== currentRescuer.reviewWords.length) {
        onUpdateProfile({ ...currentRescuer, reviewWords: nextReview });
      }

      setFeedback({
        type: 'ok',
        text: `✂️ Ciach! „${currentQuestion.promptEn}” przecina nić nr ${nextCut}! (+${earnedNow} ⭐)`,
      });

      const nextUsed = [...usedWordIds, currentQuestion.wordId];
      setUsedWordIds(nextUsed);

      window.setTimeout(() => {
        setFeedback(null);
        setJustCutIndex(null);
        setHadMistake(false);
        setEliminatedIndices([]);
        setIsAdvancing(false);

        if (nextCut < TOTAL_THREADS) {
          const nextIdx = nextCut;
          const nextRescuer = rescuers[nextIdx % rescuers.length];
          setThreadIndex(nextIdx);
          setCurrentQuestion(
            generateWebRescueQuestion(
              nextRescuer.englishLevel,
              nextRescuer.reviewWords,
              nextUsed,
              nextIdx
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
      if (!currentRescuer.reviewWords.includes(currentQuestion.wordId)) {
        onUpdateProfile({
          ...currentRescuer,
          reviewWords: [...currentRescuer.reviewWords, currentQuestion.wordId],
        });
      }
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
      ? `Hurra! Jestem wolny! Dziękuję Wam! 🎉`
      : cutCount === 0
      ? `Ratunku! Wpadłem w Angielską Pajęczynę! Przetnijcie ${TOTAL_THREADS} nici!`
      : `Super! Zostały jeszcze tylko ${remaining} ${remaining === 1 ? 'nić' : remaining <= 4 ? 'nici' : 'nici'}!`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-950 via-teal-900 to-emerald-900 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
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
                {trappedDisplayName} jest bezpieczny!
              </p>
            </div>
          )}

          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-slate-400 uppercase">Misja 1 • Etap 2</p>
            <p className="text-sm font-extrabold text-emerald-700">🕸️ Angielska Pajęczyna</p>
          </div>
        </header>

        {/* Scena animowanej leśnej pajęczyny */}
        <div className="relative bg-gradient-to-b from-emerald-900 via-emerald-800 to-teal-950 rounded-3xl p-4 sm:p-6 border-2 border-emerald-500/40 shadow-xl overflow-hidden">
          {/* Świetliki w tle */}
          <div className="pointer-events-none absolute inset-0 opacity-40">
            <span className="absolute top-6 left-10 w-2 h-2 rounded-full bg-amber-300 animate-ping" />
            <span className="absolute top-14 right-16 w-2 h-2 rounded-full bg-lime-300 animate-pulse" />
            <span className="absolute bottom-8 left-24 w-2 h-2 rounded-full bg-yellow-200 animate-pulse" />
          </div>

          <div className="relative flex flex-col items-center gap-3">
            {/* Dymek uwięzionego */}
            <div className="bg-white text-slate-800 px-4 py-2 rounded-2xl shadow-md text-xs sm:text-sm font-extrabold text-center max-w-md border-2 border-emerald-200">
              💬 <span className="text-emerald-700">{trappedDisplayName}:</span> „{bubbleText}”
            </div>

            {/* Płótno SVG pajęczyny + postać w środku */}
            <div className="relative w-full max-w-md h-52 flex items-center justify-center">
              <svg viewBox="0 0 320 190" className="w-full h-full">
                {/* Dekoracyjne pierścienie pajęczyny (zanikają po uwolnieniu) */}
                {phase === 'rescue' && (
                  <g
                    fill="none"
                    stroke="#e2e8f0"
                    strokeOpacity={0.22 + remaining * 0.08}
                    strokeWidth="1.5"
                    strokeDasharray={remaining <= 2 ? '5 4' : undefined}
                  >
                    <circle cx="160" cy="105" r="36" />
                    <circle cx="160" cy="105" r="64" />
                    <circle cx="160" cy="105" r="92" />
                  </g>
                )}

                {/* 5 głównych nici trzymających uwięzionego */}
                {THREAD_ANCHORS.map((t, idx) => {
                  const isCut = idx < cutCount;
                  const isSnapping = justCutIndex === idx;
                  const stubX = t.x1 + (t.x2 - t.x1) * 0.22;
                  const stubY = t.y1 + (t.y2 - t.y1) * 0.22;

                  return (
                    <g key={idx}>
                      {!isCut ? (
                        <>
                          <line
                            x1={t.x1}
                            y1={t.y1}
                            x2={t.x2}
                            y2={t.y2}
                            stroke={idx === threadIndex ? '#fde047' : '#f8fafc'}
                            strokeWidth={idx === threadIndex ? 4 : 3}
                            strokeLinecap="round"
                            opacity={0.92}
                          />
                          <circle
                            cx={t.labelX}
                            cy={t.labelY}
                            r="11"
                            fill={idx === threadIndex ? '#facc15' : '#334155'}
                            stroke="#ffffff"
                            strokeWidth="2"
                          />
                          <text
                            x={t.labelX}
                            y={t.labelY + 4}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="bold"
                            fill={idx === threadIndex ? '#451a03' : '#ffffff'}
                          >
                            {idx + 1}
                          </text>
                        </>
                      ) : (
                        <>
                          {/* Zerwana końcówka przy drzewie */}
                          <line
                            x1={t.x1}
                            y1={t.y1}
                            x2={stubX}
                            y2={stubY + 10}
                            stroke="#94a3b8"
                            strokeWidth="2"
                            strokeDasharray="3 3"
                            opacity={0.55}
                          />
                          {isSnapping && (
                            <text x={t.labelX} y={t.labelY + 5} textAnchor="middle" fontSize="20">
                              ✂️
                            </text>
                          )}
                        </>
                      )}
                    </g>
                  );
                })}

                {/* Miękki leśny mech na dole */}
                <ellipse cx="160" cy="182" rx="115" ry="12" fill="#16a34a" opacity="0.7" />
              </svg>

              {/* Pająk w rogu */}
              {phase === 'rescue' && (
                <span className="absolute top-2 right-6 text-3xl animate-bounce" title="Leśny pająk">
                  🕷️
                </span>
              )}

              {/* Uwięziony bohater lub zwierzak na środku sieci */}
              <div
                className={`absolute transition-all duration-500 ${
                  phase === 'rescued' ? 'translate-y-7 scale-110' : '-translate-y-1'
                }`}
              >
                {trappedPlayer ? (
                  <div className="relative">
                    <AvatarView avatar={trappedPlayer.avatar} size="lg" />
                    {phase === 'rescue' && (
                      <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-slate-900/80 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap">
                        W sieci!
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="w-24 h-24 rounded-full bg-amber-100 border-4 border-white shadow-xl flex flex-col items-center justify-center">
                    <span className="text-5xl">{soloPet?.emoji ?? '🐯'}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Pasek przeciętych nici */}
            <div className="flex items-center gap-2">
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
        </div>

        {/* Karta pytania lub podsumowanie ratunku */}
        {phase === 'rescue' ? (
          <div className="bg-white rounded-3xl p-5 sm:p-7 shadow-md border border-emerald-100 max-w-2xl mx-auto space-y-5">
            <div className="bg-sky-50 rounded-2xl p-4 sm:p-5 border border-sky-100 space-y-3 text-center">
              <p className="text-slate-700 font-bold text-base sm:text-lg">
                {currentQuestion.promptPl}
              </p>

              {!currentQuestion.hideText && (
                <p className="text-2xl sm:text-3xl font-black text-sky-800 tracking-wide">
                  „{currentQuestion.promptEn}”
                </p>
              )}

              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => speakEnglish(currentQuestion.audioText, 0.92)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm shadow"
                >
                  <Volume2 className="w-4 h-4" />
                  Posłuchaj
                </button>
                <button
                  type="button"
                  onClick={() => speakEnglish(currentQuestion.audioText, 0.65)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-sky-800 font-bold text-sm"
                >
                  <Turtle className="w-4 h-4" />
                  Wolniej
                </button>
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
        ) : (
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border-2 border-emerald-300 max-w-xl mx-auto text-center space-y-5">
            <h2 className="text-2xl sm:text-3xl font-black text-emerald-700 flex items-center justify-center gap-2">
              <Sparkles className="w-7 h-7 text-amber-500" />
              {trappedDisplayName} Uwolniony!
            </h2>
            <p className="text-slate-600 font-medium">
              Świetna współpraca! Wszystkie 5 nici pajęczyny przecięte. Oto zdobyte gwiazdki z etapu:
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
  );
};
