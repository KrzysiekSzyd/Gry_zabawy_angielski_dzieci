import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  Turtle,
  Sparkles,
  HelpCircle,
  Check,
  Delete,
  ArrowLeft,
  Eye,
} from 'lucide-react';
import { EnglishLevel, PlayerProfile, SpiderWebQuestion } from '../types/game';
import { generateSpiderWebQuestions } from '../data/vocabulary';
import { AvatarView } from './AvatarView';
import { playSfx, speakEnglish } from '../utils/audio';
import { useVoiceAvailability } from '../utils/useVoiceAvailability';
import { useSafeTimeouts } from '../utils/useSafeTimeouts';
import { recordWordAttempt } from '../utils/wordMastery';

interface QuestionSolverProps {
  question: SpiderWebQuestion;
  englishLevel: EnglishLevel;
  eliminatedIndices: number[];
  forceShowBank: boolean;
  revealedPrefixCount: number;
  disabled?: boolean;
  onCorrect: () => void;
  onWrong: () => void;
}

function computeUsedBankIndices(cleanTyped: string, letterBank?: string[]): number[] {
  if (!letterBank || letterBank.length === 0 || !cleanTyped) return [];
  const used: number[] = [];
  for (const ch of cleanTyped.toLowerCase()) {
    const foundIdx = letterBank.findIndex((b, idx) => b === ch && !used.includes(idx));
    if (foundIdx >= 0) {
      used.push(foundIdx);
    }
  }
  return used;
}

export const QuestionSolver: React.FC<QuestionSolverProps> = ({
  question,
  englishLevel,
  eliminatedIndices,
  forceShowBank,
  revealedPrefixCount,
  disabled = false,
  onCorrect,
  onWrong,
}) => {
  const [typedAnswer, setTypedAnswer] = useState('');
  const [usedBankIndices, setUsedBankIndices] = useState<number[]>([]);
  const [revealedListeningText, setRevealedListeningText] = useState(false);
  const [shakeSpelling, setShakeSpelling] = useState(false);
  const [wrongAttempt, setWrongAttempt] = useState<{ qId: string; count: number }>({
    qId: question.id,
    count: 0,
  });
  const shakeTimerRef = useRef<number | null>(null);

  const { muted, voiceUnavailable } = useVoiceAvailability();

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setTypedAnswer('');
    setUsedBankIndices([]);
    setRevealedListeningText(false);
    setShakeSpelling(false);
    setWrongAttempt({ qId: question.id, count: 0 });
  }, [question.id]);

  const expectedClean = (question.expectedAnswer || '').toLowerCase().replace(/[^a-z]/g, '');
  const showBank = englishLevel <= 2 || forceShowBank;

  useEffect(() => {
    if (question.type !== 'spelling') return;
    const hasWrongAttemptOnThis = wrongAttempt.qId === question.id && wrongAttempt.count > 0;
    if (revealedPrefixCount <= 0 && !hasWrongAttemptOnThis) return;

    const prefillLen =
      expectedClean.length <= 1 ? 0 : Math.min(revealedPrefixCount, expectedClean.length - 1);
    const nextTyped = expectedClean.slice(0, prefillLen);
    setTypedAnswer(nextTyped);
    setUsedBankIndices(computeUsedBankIndices(nextTyped, question.letterBank));
  }, [
    question.id,
    question.type,
    question.letterBank,
    revealedPrefixCount,
    wrongAttempt,
    expectedClean,
  ]);

  const handleSpellingSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (disabled) return;
    const actualClean = typedAnswer.toLowerCase().replace(/[^a-z]/g, '');
    if (!actualClean) return;
    if (actualClean === expectedClean) {
      onCorrect();
    } else {
      setShakeSpelling(true);
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
      shakeTimerRef.current = window.setTimeout(() => {
        shakeTimerRef.current = null;
        setShakeSpelling(false);
      }, 400);
      setWrongAttempt((prev) => ({
        qId: question.id,
        count: (prev.qId === question.id ? prev.count : 0) + 1,
      }));
      onWrong();
    }
  };

  const handlePickBankLetter = (letter: string, bankIdx: number) => {
    if (disabled || usedBankIndices.includes(bankIdx)) return;
    playSfx('click');
    setTypedAnswer((prev) => prev + letter);
    setUsedBankIndices((prev) => [...prev, bankIdx]);
  };

  const handleBackspace = () => {
    if (disabled || typedAnswer.length === 0) return;
    playSfx('click');
    const next = typedAnswer.slice(0, -1);
    setTypedAnswer(next);
    setUsedBankIndices(computeUsedBankIndices(next, question.letterBank));
  };

  const typeBadge =
    question.type === 'choice'
      ? '🎯 Wybierz odpowiedź'
      : question.type === 'sentence'
        ? '📝 Uzupełnij zdanie'
        : '⌨️ Wpisz angielskie słowo';

  const englishWord = question.promptEn || question.audioText;
  const isListeningHidden =
    question.type === 'choice' &&
    Boolean(question.hideText) &&
    !voiceUnavailable &&
    !revealedListeningText;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-extrabold">
          {typeBadge}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => speakEnglish(question.audioText, 0.92)}
            title={muted ? 'Dźwięk jest wyciszony' : 'Odtwórz po angielsku'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs shadow-xs ${
              muted
                ? 'bg-slate-200 text-slate-600'
                : 'bg-sky-500 hover:bg-sky-600 text-white'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            {muted ? 'Posłuchaj (🔇)' : 'Posłuchaj'}
          </button>
          <button
            type="button"
            onClick={() => speakEnglish(question.audioText, 0.65)}
            title={muted ? 'Dźwięk jest wyciszony' : 'Odtwórz wolniej'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-sky-200 hover:bg-sky-50 text-sky-800 font-bold text-xs"
          >
            <Turtle className="w-3.5 h-3.5" />
            Wolniej
          </button>
        </div>
      </div>

      {/* Treść zadania */}
      <div className="bg-sky-50/90 rounded-2xl p-4 border border-sky-100 text-center space-y-2.5">
        <p className="text-slate-700 font-bold text-sm sm:text-base">{question.promptPl}</p>

        {question.type === 'choice' && (
          <div className="py-1 space-y-2">
            {isListeningHidden ? (
              <div className="flex flex-col items-center gap-2">
                <div className="text-4xl">🎧</div>
                <p className="text-sm font-black text-sky-800">Posłuchaj uważnie!</p>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setRevealedListeningText(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-sky-800 font-bold text-xs shadow-2xs"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Pokaż napis
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-2xl sm:text-3xl font-black text-sky-800 tracking-wide">
                  „{englishWord}”
                </p>
                {question.hideText && voiceUnavailable && (
                  <p className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                    {muted
                      ? '🔇 Dźwięk wyciszony — pokazano napis'
                      : '🔇 Brak lektora — pokazano napis'}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {question.type === 'sentence' && (
          <div className="space-y-2">
            <div className="text-4xl">{question.emoji}</div>
            <p className="text-lg sm:text-xl font-black text-slate-800 leading-relaxed">
              {question.sentenceBefore}{' '}
              <span className="inline-block min-w-[78px] px-3 py-0.5 mx-1 rounded-xl border-2 border-dashed border-indigo-400 bg-white text-indigo-600">
                _____
              </span>
              {question.sentenceAfter}
            </p>
          </div>
        )}

        {question.type === 'spelling' && (
          <div className="space-y-2">
            <div className="text-5xl">{question.emoji}</div>
            {question.meaningPl && (englishLevel <= 2 || question.showPolishInSpelling) && (
              <p className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Po polsku: {question.meaningPl}
              </p>
            )}
            {/* Okienka na kolejne litery słowa */}
            <div
              className={`flex flex-wrap items-center justify-center gap-1.5 pt-1 ${
                shakeSpelling ? 'animate-spelling-shake' : ''
              }`}
            >
              {expectedClean.split('').map((ch, i) => {
                const typedChar = typedAnswer.replace(/[^a-zA-Z]/g, '')[i];
                const isHintedPrefill =
                  i < revealedPrefixCount && typedChar?.toLowerCase() === ch;
                const hinted = !typedChar && i < revealedPrefixCount;
                return (
                  <span
                    key={i}
                    className={`w-8 h-9 rounded-xl border-2 flex items-center justify-center font-black text-base uppercase transition ${
                      isHintedPrefill
                        ? 'border-amber-400 bg-amber-50 text-amber-800 shadow-xs'
                        : typedChar
                          ? 'border-indigo-500 bg-white text-indigo-700 shadow-xs'
                          : hinted
                            ? 'border-amber-300 bg-amber-50 text-amber-600'
                            : 'border-slate-300 bg-white/70 text-slate-300'
                    }`}
                  >
                    {typedChar || (hinted ? ch : '')}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Sekcja odpowiedzi dla choice i sentence */}
      {(question.type === 'choice' || question.type === 'sentence') && question.options && (
        <div className="grid grid-cols-2 gap-2.5">
          {question.options.map((opt, idx) => {
            const eliminated = eliminatedIndices.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                disabled={disabled || eliminated}
                onClick={() => {
                  if (idx === question.correctIndex) {
                    onCorrect();
                  } else {
                    onWrong();
                  }
                }}
                className={`flex flex-col items-center justify-center gap-1.5 p-3.5 sm:p-4 rounded-2xl border-2 transition ${
                  eliminated
                    ? 'border-slate-100 bg-slate-50 text-slate-300 opacity-45 cursor-not-allowed'
                    : 'border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/60 active:scale-95 shadow-xs'
                }`}
              >
                {opt.emoji && <span className="text-3xl sm:text-4xl">{opt.emoji}</span>}
                <span className="font-extrabold text-slate-800 text-sm sm:text-base">
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Sekcja odpowiedzi dla spelling */}
      {question.type === 'spelling' && (
        <form onSubmit={handleSpellingSubmit} className="space-y-3">
          <div className="flex items-center gap-2 min-w-0">
            <input
              type="text"
              value={typedAnswer}
              onChange={(e) => {
                const nextVal = e.target.value;
                setTypedAnswer(nextVal);
                const cleanVal = nextVal.toLowerCase().replace(/[^a-z]/g, '');
                setUsedBankIndices(computeUsedBankIndices(cleanVal, question.letterBank));
              }}
              placeholder="Wpisz po angielsku..."
              enterKeyHint="done"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={disabled}
              className="min-w-0 flex-1 w-full px-3.5 py-3 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none font-extrabold text-base text-slate-800 tracking-wide"
            />
            <button
              type="button"
              onClick={handleBackspace}
              disabled={disabled || typedAnswer.length === 0}
              className="shrink-0 px-3.5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40"
              title="Cofnij literę"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          <button
            type="submit"
            disabled={disabled || typedAnswer.trim().length === 0}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:scale-[0.99] text-white font-black text-base shadow-md transition disabled:opacity-45"
          >
            <Check className="w-5 h-5" />
            Sprawdź odpowiedź
          </button>

          {showBank && question.letterBank && (
            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
              <p className="text-xs font-bold text-slate-500 mb-2 text-center">
                Klikaj litery, żeby ułożyć słowo:
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {question.letterBank.map((ch, idx) => {
                  const used = usedBankIndices.includes(idx);
                  return (
                    <button
                      key={`${ch}_${idx}`}
                      type="button"
                      disabled={disabled || used}
                      onClick={() => handlePickBankLetter(ch, idx)}
                      className={`w-10 h-10 rounded-xl font-black text-base uppercase border-2 transition ${
                        used
                          ? 'bg-slate-100 border-slate-200 text-slate-300'
                          : 'bg-white border-indigo-200 text-indigo-700 hover:border-indigo-500 hover:bg-indigo-50 active:scale-95 shadow-xs'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
};

const THREAD_ANCHORS = [
  { x1: 112, y1: 382, x2: 262, y2: 568, labelX: 180, labelY: 468 },
  { x1: 620, y1: 635, x2: 405, y2: 638, labelX: 515, labelY: 636 },
  { x1: 48, y1: 638, x2: 222, y2: 638, labelX: 132, labelY: 638 },
  { x1: 538, y1: 862, x2: 376, y2: 710, labelX: 458, labelY: 788 },
  { x1: 432, y1: 492, x2: 356, y2: 576, labelX: 398, labelY: 530 },
];

interface SpiderWebModalProps {
  player: PlayerProfile;
  teammates: PlayerProfile[];
  destinationName: string;
  onUpdateProfile: (updated: PlayerProfile) => void;
  onEscaped: (starsEarned: number) => void;
  onRetreat: () => void;
}

export const SpiderWebModal: React.FC<SpiderWebModalProps> = ({
  player,
  teammates,
  destinationName,
  onUpdateProfile,
  onEscaped,
  onRetreat,
}) => {
  const [questions] = useState<SpiderWebQuestion[]>(() =>
    generateSpiderWebQuestions(player.englishLevel, player.reviewWords, 5, player.wordStats)
  );
  const [qIndex, setQIndex] = useState(0);
  const [cutCount, setCutCount] = useState(0);
  const [justCutIndex, setJustCutIndex] = useState<number | null>(null);
  const [hadMistake, setHadMistake] = useState(false);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [forceShowBank, setForceShowBank] = useState(false);
  const [revealedPrefixCount, setRevealedPrefixCount] = useState(0);
  const [helperUsedOnCurrent, setHelperUsedOnCurrent] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);
  const [isEscaped, setIsEscaped] = useState(false);
  const [transitionLock, setTransitionLock] = useState(false);

  const { scheduleTimeout } = useSafeTimeouts();
  const rewardGrantedRef = useRef(false);
  const latestProfileRef = useRef(player);
  useEffect(() => {
    latestProfileRef.current = player;
  }, [player]);

  const currentQ = questions[qIndex];

  useEffect(() => {
    if (!isEscaped && currentQ) {
      const t = window.setTimeout(() => speakEnglish(currentQ.audioText, 0.92), 260);
      return () => window.clearTimeout(t);
    }
  }, [qIndex, isEscaped, currentQ]);

  const applyProfilePatch = (patch: Partial<PlayerProfile>) => {
    const next = { ...latestProfileRef.current, ...patch };
    latestProfileRef.current = next;
    onUpdateProfile(next);
  };

  const handleCorrect = () => {
    if (!currentQ || transitionLock) return;
    setTransitionLock(true);
    playSfx('snap');

    const updated = recordWordAttempt(latestProfileRef.current, currentQ.wordId, {
      outcome: hadMistake ? 'correct_after_mistake' : 'correct_first_try',
      isSpelling: currentQ.type === 'spelling',
    });
    latestProfileRef.current = updated;
    onUpdateProfile(updated);

    const activeCut = cutCount;
    const nextCuts = cutCount + 1;
    setCutCount(nextCuts);
    setJustCutIndex(activeCut);
    setFeedback({
      type: 'ok',
      text: `✂️ Nitka ${nextCuts}/5 przecięta! Świetna robota!`,
    });

    scheduleTimeout(() => {
      setFeedback(null);
      setJustCutIndex(null);
      setHadMistake(false);
      setEliminatedIndices([]);
      setForceShowBank(false);
      setRevealedPrefixCount(0);
      setHelperUsedOnCurrent(false);
      setTransitionLock(false);

      if (qIndex + 1 < questions.length) {
        setQIndex((prev) => prev + 1);
      } else {
        playSfx('rescue');
        setIsEscaped(true);
      }
    }, 650);
  };

  const handleWrong = () => {
    if (!currentQ || transitionLock) return;
    playSfx('wrong');
    setHadMistake(true);

    const updated = recordWordAttempt(latestProfileRef.current, currentQ.wordId, {
      outcome: 'mistake',
      isSpelling: currentQ.type === 'spelling',
    });
    latestProfileRef.current = updated;
    onUpdateProfile(updated);

    if (currentQ.type === 'spelling') {
      setForceShowBank(true);
      setRevealedPrefixCount((prev) => prev + 1);
    }

    setFeedback({
      type: 'hint',
      text: `Podpowiedź: ${currentQ.hintPl} Spróbuj jeszcze raz!`,
    });
    speakEnglish(currentQ.audioText, 0.72);
  };

  const handleFriendHelp = () => {
    if (!currentQ || helperUsedOnCurrent || teammates.length === 0 || transitionLock) return;
    playSfx('fuel');
    const helper = teammates[Math.floor(Math.random() * teammates.length)];
    setHelperUsedOnCurrent(true);

    if (currentQ.type === 'spelling') {
      setForceShowBank(true);
      setRevealedPrefixCount((prev) => Math.max(prev, 1));
      setFeedback({
        type: 'ok',
        text: `🤝 ${helper.name} podpowiada pierwszą literę i rozkłada kafelki!`,
      });
    } else if (currentQ.options) {
      const wrongIndices = currentQ.options
        .map((_, idx) => idx)
        .filter((idx) => idx !== currentQ.correctIndex);
      setEliminatedIndices(wrongIndices.slice(0, 2));
      setFeedback({
        type: 'ok',
        text: `🤝 ${helper.name} odrzucił dwie błędne odpowiedzi!`,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-4xl p-4 sm:p-6 shadow-2xl border-2 border-emerald-200 space-y-4 my-auto overflow-x-hidden">
        {/* Nagłówek pajęczyny */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <AvatarView avatar={player.avatar} size="sm" />
            <div>
              <p className="text-xs font-extrabold uppercase text-emerald-700">
                🕸️ Pajęczyna pająka Gitgita w drodze do: {destinationName}
              </p>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">
                Uwolnij {player.name}! (Nitka {Math.min(cutCount + 1, 5)}/5)
              </h2>
            </div>
          </div>

          {!isEscaped && (
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                onRetreat();
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs shrink-0"
              title="Wróć na poprzednie pole bez utraty energii"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Wycofaj się
            </button>
          )}
        </div>

        {/* Główny układ: lewa kolumna ilustracja pajęczyny pająka Gitgita, prawa kolumna zadanie */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          {/* Ilustrowana scena pająka Gitgita */}
          <div className="md:col-span-5 rounded-2xl bg-gradient-to-b from-emerald-900 via-emerald-950 to-teal-950 p-3 border border-emerald-500/40 shadow-md space-y-2.5">
            <div className="relative w-full max-w-[180px] sm:max-w-[240px] md:max-w-none mx-auto aspect-[3/4] rounded-2xl overflow-hidden border-2 border-emerald-400/35 shadow-lg bg-emerald-950">
              <img
                src={`${import.meta.env.BASE_URL}images/gitgit_web_scene.jpg`}
                alt="Pajęczyna pająka Gitgita"
                className="w-full h-full object-cover select-none pointer-events-none"
              />

              <div className="absolute top-2 right-2 bg-slate-950/75 backdrop-blur-xs text-amber-200 text-[11px] font-extrabold px-2.5 py-1 rounded-full border border-amber-300/35 shadow">
                🕷️ Pająk Gitgit
              </div>

              <svg
                viewBox="0 0 768 1024"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <defs>
                  <filter id="modalThreadGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {THREAD_ANCHORS.map((t, idx) => {
                  const isCut = idx < cutCount;
                  const isActive = idx === qIndex && !isEscaped;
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
                            filter={isActive ? 'url(#modalThreadGlow)' : undefined}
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

              {/* Uwięziony bohater na środku sieci (po przecięciu 5 nici schodzi na mech, zostawiając pustą sieć) */}
              <div
                className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-out flex flex-col items-center ${
                  isEscaped
                    ? 'left-[44%] top-[85%] w-[30%] scale-105'
                    : 'left-[40.9%] top-[62.3%] w-[28%]'
                }`}
              >
                <div className="relative w-full aspect-square">
                  <AvatarView avatar={player.avatar} size="responsive" />
                </div>
                <span
                  className={`mt-1 text-[10px] sm:text-xs font-extrabold px-2.5 py-0.5 rounded-full whitespace-nowrap shadow ${
                    isEscaped
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-900/85 text-white border border-white/25'
                  }`}
                >
                  {isEscaped ? '✨ Wolność!' : 'W sieci!'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-bold text-emerald-100 px-1">
              <span className="whitespace-nowrap">Przecięte nitki: {cutCount} / 5</span>
              <span className="text-amber-300 whitespace-nowrap">Nagroda za przejście: +5 ⭐</span>
            </div>
          </div>

          {/* Prawa kolumna: zadanie lub podsumowanie */}
          <div className="md:col-span-7 space-y-4">
            {!isEscaped && currentQ ? (
              <>
                <QuestionSolver
                  question={currentQ}
                  englishLevel={player.englishLevel}
                  eliminatedIndices={eliminatedIndices}
                  forceShowBank={forceShowBank}
                  revealedPrefixCount={revealedPrefixCount}
                  disabled={transitionLock}
                  onCorrect={handleCorrect}
                  onWrong={handleWrong}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {teammates.length > 0 ? (
                    <button
                      type="button"
                      disabled={helperUsedOnCurrent || transitionLock}
                      onClick={handleFriendHelp}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs disabled:opacity-45"
                    >
                      <HelpCircle className="w-4 h-4" />
                      Poproś kolegę o pomoc
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-slate-400">
                      Rozwiąż zadanie, aby przeciąć nitkę
                    </span>
                  )}

                  <div className="flex gap-1">
                    {questions.map((_, i) => (
                      <span
                        key={i}
                        className={`w-6 h-2 rounded-full ${
                          i < cutCount
                            ? 'bg-emerald-500'
                            : i === qIndex
                              ? 'bg-emerald-700'
                              : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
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
              <div className="text-center py-6 space-y-4 bg-emerald-50/60 rounded-2xl border border-emerald-200 p-5">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-4xl">
                  ✂️
                </div>
                <div>
                  <h3 className="text-2xl font-black text-emerald-700 flex items-center justify-center gap-2">
                    <Sparkles className="w-6 h-6 text-amber-500" />
                    Pajęczyna pająka Gitgita przecięta!
                  </h3>
                  <p className="text-slate-600 font-medium mt-1">
                    Droga do <strong>{destinationName}</strong> jest otwarta! Zdobywasz{' '}
                    <strong className="text-amber-600">+5 ⭐</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (rewardGrantedRef.current) return;
                    rewardGrantedRef.current = true;
                    applyProfilePatch({
                      stars: latestProfileRef.current.stars + 5,
                    });
                    playSfx('click');
                    onEscaped(5);
                  }}
                  className="px-8 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-lg shadow-lg"
                >
                  Idziemy dalej!
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
