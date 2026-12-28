import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Volume2 } from 'lucide-react';
import { WordItem } from '../../types/game';
import { selectMiniGameWords, VOCABULARY_POOL } from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { shuffleArray } from '../../utils/shuffle';
import { useSafeTimeouts } from '../../utils/useSafeTimeouts';
import { AvatarView } from '../AvatarView';
import { MiniGameRewardScreen } from './shared/MiniGameRewardScreen';
import { useMiniGameProfile } from './shared/useMiniGameProfile';
import { MiniGameResult, StopoverMiniGameProps } from './types';

export const MeadowButterfliesGame: React.FC<StopoverMiniGameProps> = ({
  node,
  player,
  physicsLevel,
  previousVisits,
  onUpdateProfile,
  onComplete,
  onCancel,
}) => {
  // 6 par (2x3) na L1-L2, 8 par (2x4) na L3 — zawsze z unikalnymi emoji
  const targetPairCount = physicsLevel === 3 ? 8 : 6;
  const [pairs] = useState<WordItem[]>(() => {
    const picked = selectMiniGameWords(player.englishLevel, player.wordStats, targetPairCount + 4, [
      'nature',
      'colors',
      'animals',
      'food',
      'clothes',
    ]);
    const unique: WordItem[] = [];
    const seenEmoji = new Set<string>();
    const seenIds = new Set<string>();
    for (const w of picked) {
      if (!seenEmoji.has(w.emoji) && !seenIds.has(w.id)) {
        seenEmoji.add(w.emoji);
        seenIds.add(w.id);
        unique.push(w);
        if (unique.length >= targetPairCount) break;
      }
    }
    if (unique.length < targetPairCount) {
      const fallback = shuffleArray(
        VOCABULARY_POOL.filter((w) => w.level <= player.englishLevel)
      );
      for (const w of fallback) {
        if (!seenEmoji.has(w.emoji) && !seenIds.has(w.id)) {
          seenEmoji.add(w.emoji);
          seenIds.add(w.id);
          unique.push(w);
          if (unique.length >= targetPairCount) break;
        }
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

  const leftCards = useMemo(() => shuffleArray(currentWave), [currentWave]);
  const rightCards = useMemo(() => shuffleArray(currentWave), [currentWave]);

  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [mistakenWordIds, setMistakenWordIds] = useState<string[]>([]);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bonusStars, setBonusStars] = useState(0);
  const [transitionLock, setTransitionLock] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);
  const [finished, setFinished] = useState<MiniGameResult | null>(null);

  const { scheduleTimeout } = useSafeTimeouts();
  const { recordAttempt, grantCompletionReward } = useMiniGameProfile(
    player,
    onUpdateProfile
  );

  const tryMatchPair = (leftId: string, rightId: string) => {
    const leftWord = currentWave.find((w) => w.id === leftId);
    const rightWord = currentWave.find((w) => w.id === rightId);
    if (!leftWord || !rightWord || transitionLock) return;

    if (leftId === rightId) {
      setTransitionLock(true);
      playSfx('star');

      const nextStreak = streak + 1;
      const earnedComboStar = nextStreak % 3 === 0 && bonusStars < 2;
      const nextBonusStars = earnedComboStar ? bonusStars + 1 : bonusStars;
      setStreak(nextStreak);
      setBonusStars(nextBonusStars);

      recordAttempt(leftWord.id, {
        outcome: mistakenWordIds.includes(leftWord.id)
          ? 'correct_after_mistake'
          : 'correct_first_try',
      });

      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      setSelectedRightId(null);
      setFeedback({
        type: 'ok',
        text: earnedComboStar
          ? `🔥 Seria ×${nextStreak}! „${leftWord.en}” = ${leftWord.emoji} (+1 ⭐ bonus)!`
          : `🦋 Para złapana! „${leftWord.en}” = ${leftWord.emoji} (${leftWord.pl})!`,
      });

      scheduleTimeout(() => {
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
            const starsEarned = 4 + (masteryStars === 3 ? 2 : 0) + nextBonusStars;

            const result = grantCompletionReward({
              starsEarned,
              masteryStars,
              grantChestItem: false,
            });
            setFinished(result);
          }
        }
      }, 520);
    } else {
      setTransitionLock(true);
      playSfx('wrong');
      setStreak(0);
      setTotalMistakes((prev) => prev + 1);
      setMistakenWordIds((prev) =>
        Array.from(new Set([...prev, leftWord.id, rightWord.id]))
      );

      recordAttempt(rightWord.id, { outcome: 'mistake' });
      recordAttempt(leftWord.id, { outcome: 'mistake' });

      setFeedback({
        type: 'hint',
        text: `Nie tym razem! „${rightWord.en}” to „${rightWord.pl}” (${rightWord.emoji}), a ${leftWord.emoji} to „${leftWord.en}” (${leftWord.pl}).`,
      });

      scheduleTimeout(() => {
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
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex flex-wrap items-center justify-center gap-2 text-center">
              <p className="text-xs sm:text-sm font-bold text-amber-900">
                🦋 Kliknij motylka z obrazkiem i dopasuj go do kwiatka z angielską nazwą!
              </p>
              {streak >= 2 && (
                <span className="px-2.5 py-0.5 rounded-full bg-orange-100 border border-orange-300 text-orange-800 text-[11px] font-black">
                  🔥 Seria ×{streak}
                </span>
              )}
              {bonusStars > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-yellow-100 border border-yellow-400 text-amber-900 text-[11px] font-black">
                  +{bonusStars} ⭐ bonus
                </span>
              )}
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
                {leftCards.map((word, idx) => {
                  const isMatched = matchedIds.includes(word.id);
                  const isSelected = selectedLeftId === word.id;
                  const driftClass =
                    isMatched || isSelected
                      ? ''
                      : physicsLevel === 2
                        ? 'butterfly-drift-gentle'
                        : physicsLevel === 3
                          ? 'butterfly-drift-fast'
                          : '';
                  return (
                    <button
                      key={`left_${word.id}`}
                      type="button"
                      disabled={isMatched || transitionLock}
                      onClick={() => handleSelectLeft(word)}
                      style={
                        driftClass
                          ? { animationDelay: `${(idx * 0.35).toFixed(2)}s` }
                          : undefined
                      }
                      className={`w-full py-3.5 px-3 rounded-2xl border-3 flex items-center justify-center gap-2 shadow-sm transition ${driftClass} ${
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
                {rightCards.map((word, idx) => {
                  const isMatched = matchedIds.includes(word.id);
                  const isSelected = selectedRightId === word.id;
                  const driftClass =
                    isMatched || isSelected
                      ? ''
                      : physicsLevel === 2
                        ? 'butterfly-drift-gentle'
                        : physicsLevel === 3
                          ? 'butterfly-drift-fast'
                          : '';
                  return (
                    <button
                      key={`right_${word.id}`}
                      type="button"
                      disabled={isMatched || transitionLock}
                      onClick={() => handleSelectRight(word)}
                      style={
                        driftClass
                          ? { animationDelay: `${(idx * 0.4 + 0.2).toFixed(2)}s` }
                          : undefined
                      }
                      className={`w-full py-3.5 px-3 rounded-2xl border-3 flex items-center justify-between gap-2 shadow-sm transition ${driftClass} ${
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
            <MiniGameRewardScreen
              icon="🦋"
              title={`Słoneczna Łąka rozkwitła, ${player.name}!`}
              result={finished}
              onContinue={() => onComplete(finished)}
            />
          )
        )}
      </div>
    </div>
  );
};
