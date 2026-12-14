import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Gift, Sparkles, Info } from 'lucide-react';
import { BoardNodeDef, PlayerProfile, SpiderWebQuestion } from '../types/game';
import { AvatarItemDef, getRewardableItems } from '../data/avatarItems';
import { generateLocationChallengeQuestions } from '../data/vocabulary';
import { AvatarView } from './AvatarView';
import { QuestionSolver } from './SpiderWebModal';
import { playSfx, speakEnglish } from '../utils/audio';
import { useSafeTimeouts } from '../utils/useSafeTimeouts';
import { recordWordAttempt } from '../utils/wordMastery';

interface LocationChallengeModalProps {
  node: BoardNodeDef;
  player: PlayerProfile;
  previousVisits: number;
  onUpdateProfile: (updated: PlayerProfile) => void;
  onComplete: (result: {
    starsEarned: number;
    masteryStars: 1 | 2 | 3;
    unlockedItem?: AvatarItemDef;
  }) => void;
  onCancel: () => void;
}

export const LocationChallengeModal: React.FC<LocationChallengeModalProps> = ({
  node,
  player,
  previousVisits,
  onUpdateProfile,
  onComplete,
  onCancel,
}) => {
  const [questions] = useState<SpiderWebQuestion[]>(() =>
    generateLocationChallengeQuestions(
      node.kind,
      player.englishLevel,
      player.reviewWords,
      player.wordStats
    )
  );
  const [qIndex, setQIndex] = useState(0);
  const [hadMistakeOnCurrent, setHadMistakeOnCurrent] = useState(false);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [forceShowBank, setForceShowBank] = useState(false);
  const [revealedPrefixCount, setRevealedPrefixCount] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'hint'; text: string } | null>(null);
  const [transitionLock, setTransitionLock] = useState(false);
  const [finished, setFinished] = useState<{
    starsEarned: number;
    masteryStars: 1 | 2 | 3;
    unlockedItem?: AvatarItemDef;
  } | null>(null);

  const { scheduleTimeout } = useSafeTimeouts();
  const latestProfileRef = useRef(player);
  useEffect(() => {
    latestProfileRef.current = player;
  }, [player]);

  const currentQ = questions[qIndex];

  useEffect(() => {
    if (!finished && currentQ) {
      const t = window.setTimeout(() => speakEnglish(currentQ.audioText, 0.92), 250);
      return () => window.clearTimeout(t);
    }
  }, [qIndex, finished, currentQ]);

  const applyProfilePatch = (patch: Partial<PlayerProfile>) => {
    const next = { ...latestProfileRef.current, ...patch };
    latestProfileRef.current = next;
    onUpdateProfile(next);
  };

  const handleCorrect = () => {
    if (!currentQ || transitionLock) return;
    setTransitionLock(true);
    playSfx('correct');

    const updated = recordWordAttempt(latestProfileRef.current, currentQ.wordId, {
      outcome: hadMistakeOnCurrent ? 'correct_after_mistake' : 'correct_first_try',
      isSpelling: currentQ.type === 'spelling',
    });
    latestProfileRef.current = updated;
    onUpdateProfile(updated);

    setFeedback({ type: 'ok', text: 'Brawo! Świetna odpowiedź!' });

    scheduleTimeout(() => {
      setFeedback(null);
      setHadMistakeOnCurrent(false);
      setForceShowBank(false);
      setRevealedPrefixCount(0);
      setTransitionLock(false);

      if (qIndex + 1 < questions.length) {
        setQIndex((prev) => prev + 1);
      } else {
        playSfx('win');
        const isCastle = node.kind === 'castle';
        const baseStars = isCastle ? 10 : node.givesKey ? 6 : 4;
        const masteryStars: 1 | 2 | 3 =
          totalMistakes === 0 ? 3 : totalMistakes <= 2 ? 2 : 1;
        const starsEarned = baseStars + (masteryStars === 3 ? 2 : 0);

        // Odblokuj przedmiot awatara w Zamku lub przy pierwszym zdobyciu lokacji kluczowej
        let unlockedItem: AvatarItemDef | undefined;
        if (isCastle || (node.givesKey && previousVisits === 0)) {
          const rewardable = getRewardableItems(latestProfileRef.current.unlockedItems);
          if (rewardable.length > 0) {
            unlockedItem = rewardable[Math.floor(Math.random() * rewardable.length)];
          }
        }

        applyProfilePatch({
          stars: latestProfileRef.current.stars + starsEarned,
          missionsCompleted: latestProfileRef.current.missionsCompleted + 1,
          unlockedItems: unlockedItem
            ? [...latestProfileRef.current.unlockedItems, unlockedItem.id]
            : latestProfileRef.current.unlockedItems,
        });

        setFinished({ starsEarned, masteryStars, unlockedItem });
      }
    }, 620);
  };

  const handleWrong = () => {
    if (!currentQ || transitionLock) return;
    playSfx('wrong');
    setHadMistakeOnCurrent(true);
    setTotalMistakes((prev) => prev + 1);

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

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl p-4 sm:p-6 shadow-2xl border-2 border-emerald-200 space-y-4 my-auto overflow-x-hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <AvatarView avatar={player.avatar} size="sm" />
            <div>
              <p className="text-xs font-extrabold uppercase text-emerald-600">
                {node.emoji} {node.namePl} • Wizyta #{previousVisits + 1}
              </p>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">
                {finished
                  ? 'Wyzwanie ukończone!'
                  : `Zadanie ${qIndex + 1} z ${questions.length}`}
              </h2>
            </div>
          </div>

          {!finished && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Plansza
            </button>
          )}
        </div>

        {node.comingSoonNote && !finished && (
          <div className="flex items-start gap-2 rounded-2xl bg-sky-50 border border-sky-200 px-3.5 py-2.5 text-xs font-semibold text-sky-900">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-600" />
            <span>{node.comingSoonNote}</span>
          </div>
        )}

        {!finished && currentQ ? (
          <>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${((qIndex + 1) / questions.length) * 100}%` }}
              />
            </div>

            <QuestionSolver
              question={currentQ}
              englishLevel={player.englishLevel}
              eliminatedIndices={[]}
              forceShowBank={forceShowBank}
              revealedPrefixCount={revealedPrefixCount}
              disabled={transitionLock}
              onCorrect={handleCorrect}
              onWrong={handleWrong}
            />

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
              {node.kind === 'castle' && (
                <div className="rounded-2xl bg-gradient-to-r from-amber-100 via-yellow-100 to-amber-100 border-2 border-amber-400 p-3 shadow-sm">
                  <p className="text-sm sm:text-base font-black text-amber-900 tracking-wide">
                    👑 WIELKA SKRZYNIA ZAMKU SKARBÓW OTWARTA!
                  </p>
                  <p className="text-xs font-bold text-amber-800 mt-0.5">
                    Gratulacje! 3 Klucze otworzyły zamek — cała wyprawa zakończona pełnym sukcesem!
                  </p>
                </div>
              )}
              <div className="text-5xl">
                {node.kind === 'castle' ? '🏆👑' : node.emoji}
              </div>
              <div>
                <h3 className="text-2xl font-black text-emerald-700 flex items-center justify-center gap-2">
                  <Sparkles className="w-6 h-6 text-amber-500" />
                  {node.kind === 'castle'
                    ? `Mistrzowie Wyprawy — brawo, ${player.name}!`
                    : `Brawo, ${player.name}!`}
                </h3>
                <p className="text-slate-700 font-bold mt-1">
                  Ocena miejsca: {'⭐'.repeat(finished.masteryStars)}
                  {'☆'.repeat(3 - finished.masteryStars)} • Zdobyte gwiazdki:{' '}
                  <span className="text-amber-600">+{finished.starsEarned} ⭐</span>
                </p>
                {node.givesKey && previousVisits === 0 && (
                  <p className="text-sm font-black text-amber-700 mt-1">
                    🔑 Zdobywasz Klucz do Zamku Skarbów!
                  </p>
                )}
              </div>

              {finished.unlockedItem && (
                <div className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 font-bold text-emerald-800 text-sm">
                  <Gift className="w-5 h-5 text-amber-600" />
                  Nowy przedmiot dla awatara: {finished.unlockedItem.emoji}{' '}
                  {finished.unlockedItem.labelPl}!
                </div>
              )}

              <div>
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
            </div>
          )
        )}
      </div>
    </div>
  );
};
