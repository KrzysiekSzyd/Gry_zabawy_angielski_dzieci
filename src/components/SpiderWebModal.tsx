import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Turtle, Sparkles, HelpCircle, Check, Delete, ArrowLeft } from 'lucide-react';
import { EnglishLevel, PlayerProfile, SpiderWebQuestion } from '../types/game';
import { generateSpiderWebQuestions } from '../data/vocabulary';
import { AvatarView } from './AvatarView';
import { playSfx, speakEnglish } from '../utils/audio';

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

  useEffect(() => {
    setTypedAnswer('');
    setUsedBankIndices([]);
  }, [question.id]);

  const expectedClean = (question.expectedAnswer || '').toLowerCase().replace(/[^a-z]/g, '');
  const showBank = englishLevel <= 2 || forceShowBank;

  const handleSpellingSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (disabled) return;
    const actualClean = typedAnswer.toLowerCase().replace(/[^a-z]/g, '');
    if (!actualClean) return;
    if (actualClean === expectedClean) {
      onCorrect();
    } else {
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
    setTypedAnswer((prev) => prev.slice(0, -1));
    setUsedBankIndices((prev) => prev.slice(0, -1));
  };

  const typeBadge =
    question.type === 'choice'
      ? '🎯 Wybierz odpowiedź'
      : question.type === 'sentence'
        ? '📝 Uzupełnij zdanie'
        : '⌨️ Wpisz angielskie słowo';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-extrabold">
          {typeBadge}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => speakEnglish(question.audioText, 0.92)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs shadow-xs"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Posłuchaj
          </button>
          <button
            type="button"
            onClick={() => speakEnglish(question.audioText, 0.65)}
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
          <div className="text-5xl py-1">{question.emoji}</div>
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
            {question.meaningPl && englishLevel <= 2 && (
              <p className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Po polsku: {question.meaningPl}
              </p>
            )}
            {/* Okienka na kolejne litery słowa */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              {expectedClean.split('').map((ch, i) => {
                const typedChar = typedAnswer.replace(/[^a-zA-Z]/g, '')[i];
                const hinted = !typedChar && i < revealedPrefixCount;
                return (
                  <span
                    key={i}
                    className={`w-8 h-9 rounded-xl border-2 flex items-center justify-center font-black text-base uppercase ${
                      typedChar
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
          <div className="flex gap-2">
            <input
              type="text"
              value={typedAnswer}
              onChange={(e) => {
                setTypedAnswer(e.target.value);
                setUsedBankIndices([]);
              }}
              placeholder="Wpisz po angielsku..."
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={disabled}
              className="flex-1 px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none font-extrabold text-base text-slate-800 tracking-wide"
            />
            <button
              type="button"
              onClick={handleBackspace}
              disabled={disabled || typedAnswer.length === 0}
              className="px-3.5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40"
              title="Cofnij literę"
            >
              <Delete className="w-5 h-5" />
            </button>
            <button
              type="submit"
              disabled={disabled || typedAnswer.trim().length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm shadow disabled:opacity-45"
            >
              <Check className="w-4 h-4" />
              Sprawdź
            </button>
          </div>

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
    generateSpiderWebQuestions(player.englishLevel, player.reviewWords, 5)
  );
  const [qIndex, setQIndex] = useState(0);
  const [cutCount, setCutCount] = useState(0);
  const [hadMistake, setHadMistake] = useState(false);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [forceShowBank, setForceShowBank] = useState(false);
  const [revealedPrefixCount, setRevealedPrefixCount] = useState(0);
  const [helperUsedOnCurrent, setHelperUsedOnCurrent] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);
  const [isEscaped, setIsEscaped] = useState(false);
  const [transitionLock, setTransitionLock] = useState(false);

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

    // Usuń słówko z powtórek, jeśli rozwiązane bez błędu
    if (!hadMistake && latestProfileRef.current.reviewWords.includes(currentQ.wordId)) {
      applyProfilePatch({
        reviewWords: latestProfileRef.current.reviewWords.filter((id) => id !== currentQ.wordId),
      });
    }

    const nextCuts = cutCount + 1;
    setCutCount(nextCuts);
    setFeedback({
      type: 'ok',
      text: `✂️ Nitka ${nextCuts}/5 przecięta! Świetna robota!`,
    });

    window.setTimeout(() => {
      setFeedback(null);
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
        applyProfilePatch({
          stars: latestProfileRef.current.stars + 5,
        });
        setIsEscaped(true);
      }
    }, 650);
  };

  const handleWrong = () => {
    if (!currentQ || transitionLock) return;
    playSfx('wrong');
    setHadMistake(true);

    if (!latestProfileRef.current.reviewWords.includes(currentQ.wordId)) {
      applyProfilePatch({
        reviewWords: [...latestProfileRef.current.reviewWords, currentQ.wordId],
      });
    }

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
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl p-4 sm:p-6 shadow-2xl border-2 border-indigo-200 space-y-4 my-auto">
        {/* Nagłówek pajęczyny */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <AvatarView avatar={player.avatar} size="sm" />
            <div>
              <p className="text-xs font-extrabold uppercase text-indigo-600">
                🕸️ Angielska Pajęczyna w drodze do: {destinationName}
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

        {/* Ilustracja SVG pajęczyny z 5 nitkami */}
        <div className="relative rounded-2xl bg-gradient-to-r from-slate-800 via-indigo-950 to-slate-800 p-3 overflow-hidden border border-indigo-400/40">
          <svg viewBox="0 0 400 92" className="w-full h-20">
            {/* 5 nitek do przecięcia */}
            {[0, 1, 2, 3, 4].map((idx) => {
              const y = 14 + idx * 16;
              const isCut = idx < cutCount;
              return (
                <g key={idx}>
                  <path
                    d={
                      isCut
                        ? `M 20 ${y} Q 110 ${y + 10} 165 ${y + 4} M 235 ${y + 4} Q 290 ${y + 10} 380 ${y}`
                        : `M 20 ${y} Q 200 ${y - 8} 380 ${y}`
                    }
                    fill="none"
                    stroke={isCut ? '#475569' : '#e0e7ff'}
                    strokeWidth={isCut ? '2' : '3'}
                    strokeDasharray={isCut ? '4 6' : undefined}
                    opacity={isCut ? 0.45 : 0.95}
                  />
                  {!isCut && (
                    <circle
                      cx={110 + idx * 45}
                      cy={y - 3}
                      r="4"
                      fill="#fde047"
                    />
                  )}
                </g>
              );
            })}
            {/* Pajączek po prawej */}
            <text x="355" y="34" fontSize="24">
              🕷️
            </text>
          </svg>
          <div className="flex items-center justify-between text-xs font-bold text-indigo-100 px-1">
            <span>Przecięte nitki: {cutCount} / 5</span>
            <span className="text-amber-300">Nagroda za przejście: +5 ⭐</span>
          </div>
        </div>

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
                          ? 'bg-indigo-500'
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
          <div className="text-center py-4 space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-4xl">
              ✂️
            </div>
            <div>
              <h3 className="text-2xl font-black text-emerald-700 flex items-center justify-center gap-2">
                <Sparkles className="w-6 h-6 text-amber-500" />
                Pajęczyna przecięta!
              </h3>
              <p className="text-slate-600 font-medium mt-1">
                Droga do <strong>{destinationName}</strong> jest otwarta! Zdobywasz{' '}
                <strong className="text-amber-600">+5 ⭐</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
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
  );
};
