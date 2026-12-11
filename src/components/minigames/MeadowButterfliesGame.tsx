import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Sparkles, Volume2 } from 'lucide-react';
import { WordItem } from '../../types/game';
import { selectMiniGameWords } from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { recordWordAttempt } from '../../utils/wordMastery';
import { AvatarView } from '../AvatarView';
import { MiniGameResult, StopoverMiniGameProps } from './types';

function shuffleLocal<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const MeadowButterfliesGame: React.FC<StopoverMiniGameProps> = ({
  node,
  player,
  physicsLevel,
  previousVisits,
  onUpdateProfile,
  onComplete,
  onCancel,
}) => {
  // 6 słówek z unikalnymi emoji (2 słoneczne rundy po 3 pary)
  const [pairs] = useState<WordItem[]>(() => {
    const picked = selectMiniGameWords(player.englishLevel, player.wordStats, 6, [
      'nature',
      'colors',
      'animals',
      'food',
      'clothes',
    ]);
    const unique: WordItem[] = [];
    const seenEmoji = new Set<string>();
    for (const w of picked) {
      if (!seenEmoji.has(w.emoji)) {
        seenEmoji.add(w.emoji);
        unique.push(w);
      }
    }
    return unique;
  });

  const waves = useMemo(() => {
    const half = Math.ceil(pairs.length / 2);
    return [pairs.slice(0, half), pairs.slice(half)].filter((g) => g.length > 0);
  }, [pairs]);

  const [waveIdx, setWaveIdx] = useState(0);
  const currentWave = waves[waveIdx] || [];

  const leftCards = useMemo(() => shuffleLocal(currentWave), [currentWave]);
  const rightCards = useMemo(() => shuffleLocal(currentWave), [currentWave]);

  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [mistakenWordIds, setMistakenWordIds] = useState<string[]>([]);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [transitionLock, setTransitionLock] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);
  const [finished, setFinished] = useState<MiniGameResult | null>(null);

  const latestProfileRef = useRef(player);
  useEffect(() => {
    latestProfileRef.current = player;
  }, [player]);

  const tryMatchPair = (leftId: string, rightId: string) => {
    const leftWord = currentWave.find((w) => w.id === leftId);
    const rightWord = currentWave.find((w) => w.id === rightId);
    if (!leftWord || !rightWord || transitionLock) return;

    if (leftId === rightId) {
      setTransitionLock(true);
      playSfx('star');

      const updated = recordWordAttempt(latestProfileRef.current, leftWord.id, {
        outcome: mistakenWordIds.includes(leftWord.id)
          ? 'correct_after_mistake'
          : 'correct_first_try',
      });
      latestProfileRef.current = updated;
      onUpdateProfile(updated);

      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      setSelectedRightId(null);
      setFeedback({
        type: 'ok',
        text: `🦋 Para złapana! „${leftWord.en}” = ${leftWord.emoji} (${leftWord.pl})!`,
      });

      window.setTimeout(() => {
        setTransitionLock(false);

        if (nextMatched.length >= currentWave.length) {
          if (waveIdx + 1 < waves.length) {
            setWaveIdx((prev) => prev + 1);
            setMatchedIds([]);
            setSelectedLeftId(null);
            setSelectedRightId(null);
            setFeedback({
              type: 'ok',
              text: '🌻 Świetnie! Nadlatują kolejne motylki!',
            });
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
        }
      }, 520);
    } else {
      setTransitionLock(true);
      playSfx('wrong');
      setTotalMistakes((prev) => prev + 1);
      setMistakenWordIds((prev) => (prev.includes(rightWord.id) ? prev : [...prev, rightWord.id]));

      const updated = recordWordAttempt(latestProfileRef.current, rightWord.id, {
        outcome: 'mistake',
      });
      latestProfileRef.current = updated;
      onUpdateProfile(updated);

      setFeedback({
        type: 'hint',
        text: `Nie tym razem! „${rightWord.en}” oznacza po polsku „${rightWord.pl}”.`,
      });

      window.setTimeout(() => {
        setSelectedLeftId(null);
        setSelectedRightId(null);
        setTransitionLock(false);
      }, 420);
    }
  };

  const handleSelectLeft = (word: WordItem) => {
    if (transitionLock || matchedIds.includes(word.id)) return;
    playSfx('click');
    if (selectedRightId) {
      tryMatchPair(word.id, selectedRightId);
    } else {
      setSelectedLeftId((prev) => (prev === word.id ? null : word.id));
    }
  };

  const handleSelectRight = (word: WordItem) => {
    if (transitionLock || matchedIds.includes(word.id)) return;
    speakEnglish(word.en, 0.92);
    if (selectedLeftId) {
      tryMatchPair(selectedLeftId, word.id);
    } else {
      setSelectedRightId((prev) => (prev === word.id ? null : word.id));
    }
  };

  const wingHint =
    physicsLevel === 1 ? 'Spokojne łąki' : physicsLevel === 2 ? 'Letni wietrzyk' : 'Szybkie motyle';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl p-4 sm:p-6 shadow-2xl border-2 border-amber-200 space-y-4 my-auto overflow-x-hidden">
        {/* Nagłówek */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <AvatarView avatar={player.avatar} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase text-amber-700 truncate">
                {node.emoji} {node.namePl} • Motylkowe Pary ({wingHint}) • Wizyta #{previousVisits + 1}
              </p>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">
                {finished
                  ? 'Wszystkie motylki połączone!'
                  : `Połącz obrazki ze słówkami (Fala ${waveIdx + 1}/${waves.length})`}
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

        {!finished ? (
          <>
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-center">
              <p className="text-xs sm:text-sm font-bold text-amber-900">
                🦋 Kliknij motylka z obrazkiem i dopasuj go do kwiatka z angielską nazwą!
              </p>
            </div>

            <div
              className="rounded-3xl p-3 sm:p-4 border-2 border-amber-200 grid grid-cols-2 gap-3 sm:gap-4"
              style={{
                background:
                  'linear-gradient(180deg, #fef9c3 0%, #ecfccb 55%, #bbf7d0 100%)',
              }}
            >
              {/* Lewa kolumna: Motylki (obrazki) */}
              <div className="space-y-2.5">
                <p className="text-xs font-black uppercase text-center text-emerald-800">
                  🦋 Obrazki
                </p>
                {leftCards.map((word) => {
                  const isMatched = matchedIds.includes(word.id);
                  const isSelected = selectedLeftId === word.id;
                  return (
                    <button
                      key={`left_${word.id}`}
                      type="button"
                      disabled={isMatched || transitionLock}
                      onClick={() => handleSelectLeft(word)}
                      className={`w-full py-3.5 px-3 rounded-2xl border-3 flex items-center justify-center gap-2 shadow-sm transition ${
                        isMatched
                          ? 'bg-emerald-100/80 border-emerald-400 text-emerald-700 opacity-55'
                          : isSelected
                            ? 'bg-amber-100 border-amber-500 ring-3 ring-amber-300 scale-[1.02]'
                            : 'bg-white border-amber-200 hover:border-amber-400 active:scale-95'
                      }`}
                    >
                      <span className="text-xl">🦋</span>
                      <span className="text-3xl sm:text-4xl leading-none">{word.emoji}</span>
                      {isMatched && <Check className="w-5 h-5 text-emerald-600" />}
                    </button>
                  );
                })}
              </div>

              {/* Prawa kolumna: Kwiatki (słowa angielskie) */}
              <div className="space-y-2.5">
                <p className="text-xs font-black uppercase text-center text-amber-800">
                  🌼 Angielskie słowa
                </p>
                {rightCards.map((word) => {
                  const isMatched = matchedIds.includes(word.id);
                  const isSelected = selectedRightId === word.id;
                  return (
                    <button
                      key={`right_${word.id}`}
                      type="button"
                      disabled={isMatched || transitionLock}
                      onClick={() => handleSelectRight(word)}
                      className={`w-full py-3.5 px-3 rounded-2xl border-3 flex items-center justify-between gap-2 shadow-sm transition ${
                        isMatched
                          ? 'bg-emerald-100/80 border-emerald-400 text-emerald-700 opacity-55'
                          : isSelected
                            ? 'bg-sky-100 border-sky-500 ring-3 ring-sky-300 scale-[1.02]'
                            : 'bg-white border-emerald-200 hover:border-sky-400 active:scale-95'
                      }`}
                    >
                      <span className="text-lg shrink-0">🌼</span>
                      <span className="font-black text-base sm:text-lg text-slate-800 truncate">
                        {word.en}
                      </span>
                      <Volume2 className="w-4 h-4 text-sky-600 shrink-0" />
                    </button>
                  );
                })}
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
          finished && (
            <div className="text-center py-4 space-y-4">
              <div className="text-5xl">🦋</div>
              <div>
                <h3 className="text-2xl font-black text-emerald-700 flex items-center justify-center gap-2">
                  <Sparkles className="w-6 h-6 text-amber-500" />
                  Słoneczna Łąka rozkwitła, {player.name}!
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
