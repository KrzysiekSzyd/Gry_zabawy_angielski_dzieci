import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Crown,
  DoorOpen,
  Gift,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import { PlayerProfile, SpiderWebQuestion } from '../../types/game';
import { AvatarItemDef, getRewardableItems } from '../../data/avatarItems';
import { generateLocationChallengeQuestions } from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { recordWordAttempt } from '../../utils/wordMastery';
import { AvatarView } from '../AvatarView';
import { QuestionSolver } from '../SpiderWebModal';
import { CastleMazeCanvas } from './CastleMazeCanvas';
import { CastleMazeLayout, generateCastleMaze } from './castleMazeGenerator';
import { MiniGameResult, StopoverMiniGameProps } from './types';

interface CastleMazeGameProps extends StopoverMiniGameProps {
  isQuickTest?: boolean;
}

export const CastleMazeGame: React.FC<CastleMazeGameProps> = ({
  player,
  physicsLevel,
  previousVisits,
  isQuickTest = false,
  onUpdateProfile,
  onComplete,
  onCancel,
}) => {
  const [layout, setLayout] = useState<CastleMazeLayout>(() =>
    generateCastleMaze(physicsLevel)
  );
  const [questions, setQuestions] = useState<SpiderWebQuestion[]>(() =>
    generateLocationChallengeQuestions(
      'castle',
      player.englishLevel,
      player.reviewWords,
      player.wordStats
    ).slice(0, 3)
  );

  const [unlockedGateIds, setUnlockedGateIds] = useState<number[]>([]);
  const [collectedStarIds, setCollectedStarIds] = useState<string[]>([]);
  const [activeGateId, setActiveGateId] = useState<number | null>(null);
  const [hadMistakeOnGate, setHadMistakeOnGate] = useState(false);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [forceShowBank, setForceShowBank] = useState(false);
  const [revealedPrefixCount, setRevealedPrefixCount] = useState(0);
  const [gateFeedback, setGateFeedback] = useState<{
    type: 'ok' | 'hint';
    text: string;
  } | null>(null);
  const [gateTransitionLock, setGateTransitionLock] = useState(false);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [compassTrigger, setCompassTrigger] = useState(0);
  const [pushBackTrigger, setPushBackTrigger] = useState(0);
  const [bannerText, setBannerText] = useState<string>(
    'Przejdź korytarze zamku, otwórz 3 Magiczne Bramy i dotrzyj do Sali Tronowej 👑!'
  );
  const [finished, setFinished] = useState<{
    result: MiniGameResult;
    bonusStarsForAllItems: number;
    mazeStarsCount: number;
  } | null>(null);

  const latestProfileRef = useRef<PlayerProfile>(player);
  useEffect(() => {
    latestProfileRef.current = player;
  }, [player]);

  const completedRef = useRef(false);
  const gateTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (gateTimerRef.current !== null) window.clearTimeout(gateTimerRef.current);
      if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const showBanner = (text: string) => {
    setBannerText(text);
    if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerText((prev) =>
        prev === text
          ? 'Prowadź bohatera korytarzem do kolejnej bramy albo do Wielkiej Skrzyni!'
          : prev
      );
    }, 3400);
  };

  const currentGateQuestion: SpiderWebQuestion | undefined =
    activeGateId !== null
      ? questions[activeGateId] || questions[activeGateId % Math.max(1, questions.length)]
      : undefined;

  // Lektor automatycznie czyta zadanie po podejściu do Magicznej Bramy
  useEffect(() => {
    if (activeGateId !== null && currentGateQuestion && !finished) {
      const t = window.setTimeout(
        () => speakEnglish(currentGateQuestion.audioText, 0.92),
        220
      );
      return () => window.clearTimeout(t);
    }
  }, [activeGateId, currentGateQuestion, finished]);

  const applyProfilePatch = (patch: Partial<PlayerProfile>) => {
    const next = { ...latestProfileRef.current, ...patch };
    latestProfileRef.current = next;
    onUpdateProfile(next);
  };

  const handleReachGate = (gateId: number) => {
    if (finished || activeGateId !== null || unlockedGateIds.includes(gateId)) return;
    playSfx('click');
    setHadMistakeOnGate(false);
    setEliminatedIndices([]);
    setForceShowBank(false);
    setRevealedPrefixCount(0);
    setGateFeedback(null);
    setGateTransitionLock(false);
    setActiveGateId(gateId);
  };

  const handleRetreatFromGate = () => {
    if (gateTransitionLock) return;
    playSfx('click');
    setActiveGateId(null);
    setGateFeedback(null);
    setPushBackTrigger((n) => n + 1);
    showBanner('Cofnięto do korytarza — możesz poszukać ukrytych gwiazdek ⭐!');
  };

  const handleGateCorrect = () => {
    if (activeGateId === null || !currentGateQuestion || gateTransitionLock) return;
    setGateTransitionLock(true);
    playSfx('gate');

    const updated = recordWordAttempt(
      latestProfileRef.current,
      currentGateQuestion.wordId,
      {
        outcome: hadMistakeOnGate ? 'correct_after_mistake' : 'correct_first_try',
        isSpelling: currentGateQuestion.type === 'spelling',
      }
    );
    latestProfileRef.current = updated;
    onUpdateProfile(updated);

    const gateIdToUnlock = activeGateId;
    setGateFeedback({
      type: 'ok',
      text: `✨ Magiczna Brama #${gateIdToUnlock + 1} otwarta!`,
    });

    if (gateTimerRef.current !== null) window.clearTimeout(gateTimerRef.current);
    gateTimerRef.current = window.setTimeout(() => {
      gateTimerRef.current = null;
      setUnlockedGateIds((prev) =>
        prev.includes(gateIdToUnlock) ? prev : [...prev, gateIdToUnlock]
      );
      setActiveGateId(null);
      setGateFeedback(null);
      setGateTransitionLock(false);
      const openedNow = unlockedGateIds.includes(gateIdToUnlock)
        ? unlockedGateIds.length
        : unlockedGateIds.length + 1;
      if (openedNow >= layout.gates.length) {
        showBanner('Wszystkie 3 Magiczne Bramy otwarte! Idź do Wielkiej Skrzyni 👑!');
      } else {
        showBanner(`Otwarto Bramę #${gateIdToUnlock + 1}! Szukaj kolejnej kraty.`);
      }
    }, 550);
  };

  const handleGateWrong = () => {
    if (activeGateId === null || !currentGateQuestion || gateTransitionLock) return;
    playSfx('wrong');
    setHadMistakeOnGate(true);
    setTotalMistakes((m) => m + 1);

    const updated = recordWordAttempt(
      latestProfileRef.current,
      currentGateQuestion.wordId,
      {
        outcome: 'mistake',
        isSpelling: currentGateQuestion.type === 'spelling',
      }
    );
    latestProfileRef.current = updated;
    onUpdateProfile(updated);

    if (
      (currentGateQuestion.type === 'choice' || currentGateQuestion.type === 'sentence') &&
      currentGateQuestion.options
    ) {
      const candidates = currentGateQuestion.options
        .map((_, idx) => idx)
        .filter(
          (idx) =>
            idx !== currentGateQuestion.correctIndex && !eliminatedIndices.includes(idx)
        );
      if (candidates.length > 0 && currentGateQuestion.options.length - eliminatedIndices.length > 2) {
        const drop = candidates[Math.floor(Math.random() * candidates.length)];
        setEliminatedIndices((prev) => [...prev, drop]);
      }
    } else if (currentGateQuestion.type === 'spelling') {
      setForceShowBank(true);
      setRevealedPrefixCount((prev) => prev + 1);
    }

    setGateFeedback({
      type: 'hint',
      text: `Podpowiedź: ${currentGateQuestion.hintPl} Spróbuj jeszcze raz!`,
    });
    speakEnglish(currentGateQuestion.audioText, 0.7);
  };

  const handleCollectStar = (starId: string) => {
    playSfx('star');
    setCollectedStarIds((prev) => (prev.includes(starId) ? prev : [...prev, starId]));
    showBanner('⭐ Zebrano ukrytą gwiazdkę ze skarbca (+1 ⭐ na koniec)!');
  };

  const handleGhostBump = () => {
    playSfx('whoosh');
    showBanner('👻 Figlarny duszek zamkowy cofnął Cię o 2 kroki — idź dalej!');
  };

  const handleReachGoal = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    playSfx('rescue');

    const masteryStars: 1 | 2 | 3 =
      totalMistakes <= 1 ? 3 : totalMistakes <= 3 ? 2 : 1;

    const rewardable = getRewardableItems(latestProfileRef.current.unlockedItems);
    let unlockedItem: AvatarItemDef | undefined;
    let bonusStarsForAllItems = 0;

    if (rewardable.length > 0) {
      unlockedItem = rewardable[Math.floor(Math.random() * rewardable.length)];
    } else {
      bonusStarsForAllItems = 4;
    }

    const starsEarned =
      10 +
      collectedStarIds.length +
      (masteryStars === 3 ? 2 : 0) +
      bonusStarsForAllItems;

    applyProfilePatch({
      stars: latestProfileRef.current.stars + starsEarned,
      missionsCompleted: latestProfileRef.current.missionsCompleted + 1,
      unlockedItems: unlockedItem
        ? [...latestProfileRef.current.unlockedItems, unlockedItem.id]
        : latestProfileRef.current.unlockedItems,
    });

    setFinished({
      result: {
        starsEarned,
        masteryStars,
        unlockedItem,
      },
      bonusStarsForAllItems,
      mazeStarsCount: collectedStarIds.length,
    });
  };

  const handleRestartNewMaze = () => {
    playSfx('click');
    if (gateTimerRef.current !== null) window.clearTimeout(gateTimerRef.current);
    completedRef.current = false;
    setLayout(generateCastleMaze(physicsLevel));
    setQuestions(
      generateLocationChallengeQuestions(
        'castle',
        latestProfileRef.current.englishLevel,
        latestProfileRef.current.reviewWords,
        latestProfileRef.current.wordStats
      ).slice(0, 3)
    );
    setUnlockedGateIds([]);
    setCollectedStarIds([]);
    setActiveGateId(null);
    setHadMistakeOnGate(false);
    setEliminatedIndices([]);
    setForceShowBank(false);
    setRevealedPrefixCount(0);
    setGateFeedback(null);
    setGateTransitionLock(false);
    setTotalMistakes(0);
    setCompassTrigger(0);
    setPushBackTrigger(0);
    setFinished(null);
    setBannerText('Nowy labirynt wylosowany! Otwórz 3 Bramy i zdobądź Skrzynię 👑!');
  };

  const gateDisplayOrder =
    activeGateId !== null
      ? layout.gates.findIndex((g) => g.id === activeGateId) + 1
      : 1;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-start sm:items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-3xl p-3.5 sm:p-5 shadow-2xl border-2 border-amber-300 space-y-3 my-auto">
        {/* Górny pasek */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <AvatarView avatar={player.avatar} size="sm" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-amber-700">
                  🏰 Labirynt Zamku Skarbów
                </p>
                {isQuickTest ? (
                  <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-black">
                    Szybki test
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                    Wizyta #{previousVisits + 1}
                  </span>
                )}
              </div>
              <h2 className="text-base sm:text-xl font-black text-slate-800 truncate">
                {finished
                  ? 'Wielka Skrzynia Otwarta!'
                  : `Sala Tronowa czeka, ${player.name}!`}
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
              {isQuickTest ? 'Menu' : 'Plansza'}
            </button>
          )}
        </div>

        {!finished ? (
          <>
            {/* Pasek statusu bram, gwiazdek i kompasu */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/90 border border-amber-200 rounded-2xl px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-purple-200 text-xs font-black text-purple-800">
                  <DoorOpen className="w-3.5 h-3.5 text-purple-600" />
                  Bramy: {unlockedGateIds.length}/{layout.gates.length}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-amber-200 text-xs font-black text-amber-800">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  Gwiazdki: {collectedStarIds.length}/{layout.stars.length}
                </span>
                <span className="hidden sm:inline-flex px-2 py-1 rounded-xl bg-white/80 border border-slate-200 text-[11px] font-bold text-slate-600">
                  {physicsLevel === 1
                    ? 'Widok otwarty'
                    : physicsLevel === 2
                      ? '🔥 Światło pochodni'
                      : '🔥 Pochodnia + 👻 Patrole'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSfx('star');
                  setCompassTrigger((n) => n + 1);
                  showBanner('✨ Złota iskierka wskazuje drogę przez komnaty!');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 active:scale-95 text-amber-950 font-black text-xs shadow-xs"
              >
                <Compass className="w-3.5 h-3.5" />
                Podpowiedź drogi
              </button>
            </div>

            {/* Banner informacji */}
            <div className="px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs font-bold text-center">
              {bannerText}
            </div>

            {/* Scena 2D labiryntu */}
            <CastleMazeCanvas
              layout={layout}
              playerAvatar={player.avatar}
              physicsLevel={physicsLevel}
              unlockedGateIds={unlockedGateIds}
              collectedStarIds={collectedStarIds}
              paused={activeGateId !== null || Boolean(finished)}
              compassTrigger={compassTrigger}
              pushBackTrigger={pushBackTrigger}
              onReachGate={handleReachGate}
              onCollectStar={handleCollectStar}
              onReachGoal={handleReachGoal}
              onGhostBump={handleGhostBump}
            />
          </>
        ) : (
          /* Ekran finału Zamku Skarbów */
          <div className="text-center py-4 space-y-4">
            <div className="rounded-2xl bg-gradient-to-r from-amber-100 via-yellow-100 to-amber-100 border-2 border-amber-400 p-3.5 shadow-sm">
              <p className="text-sm sm:text-base font-black text-amber-900 tracking-wide flex items-center justify-center gap-1.5">
                <Crown className="w-5 h-5 text-amber-600" />
                WIELKA SKRZYNIA ZAMKU SKARBÓW OTWARTA!
              </p>
              <p className="text-xs font-bold text-amber-800 mt-1">
                Przeszedłeś labirynt zamkowych komnat i otworzyłeś wszystkie 3 Magiczne Bramy!
              </p>
            </div>

            <div className="text-5xl">🏆👑</div>

            <div>
              <h3 className="text-2xl font-black text-emerald-700 flex items-center justify-center gap-2">
                <Sparkles className="w-6 h-6 text-amber-500" />
                Mistrzowie Wyprawy — brawo, {player.name}!
              </h3>
              <p className="text-slate-700 font-bold mt-1">
                Ocena labiryntu: {'⭐'.repeat(finished.result.masteryStars)}
                {'☆'.repeat(3 - finished.result.masteryStars)} • Zdobyte gwiazdki:{' '}
                <span className="text-amber-600">+{finished.result.starsEarned} ⭐</span>
              </p>
              <p className="text-xs font-bold text-slate-500 mt-1">
                Gwiazdki w korytarzach: {finished.mazeStarsCount}/{layout.stars.length}
                {finished.bonusStarsForAllItems > 0
                  ? ` • Bonus mistrza (pełna garderoba): +${finished.bonusStarsForAllItems} ⭐`
                  : ''}
              </p>
            </div>

            {finished.result.unlockedItem && (
              <div className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 font-bold text-emerald-800 text-sm">
                <Gift className="w-5 h-5 text-amber-600" />
                Nowy przedmiot dla awatara: {finished.result.unlockedItem.emoji}{' '}
                {finished.result.unlockedItem.labelPl}!
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {isQuickTest && (
                <button
                  type="button"
                  onClick={handleRestartNewMaze}
                  className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-2xl bg-amber-100 hover:bg-amber-200 border-2 border-amber-300 text-amber-900 font-black text-sm sm:text-base"
                >
                  <RotateCcw className="w-4 h-4" />
                  Nowy labirynt
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  onComplete(finished.result);
                }}
                className="px-7 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-base sm:text-lg shadow-lg"
              >
                {isQuickTest ? 'Wróć do Menu Drużyny!' : 'Wróć na Planszę Przygody!'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal zaklęcia Magicznej Bramy */}
      {activeGateId !== null && currentGateQuestion && !finished && (
        <div className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-xl p-4 sm:p-6 shadow-2xl border-3 border-purple-400 space-y-4 my-auto">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase text-purple-600">
                  🔒 Magiczna Brama #{gateDisplayOrder} z {layout.gates.length}
                </p>
                <h3 className="text-lg sm:text-xl font-black text-slate-800">
                  Wypowiedz zaklęcie po angielsku!
                </h3>
              </div>

              <button
                type="button"
                onClick={handleRetreatFromGate}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Cofnij się do korytarza
              </button>
            </div>

            <QuestionSolver
              question={currentGateQuestion}
              englishLevel={player.englishLevel}
              eliminatedIndices={eliminatedIndices}
              forceShowBank={forceShowBank}
              revealedPrefixCount={revealedPrefixCount}
              disabled={gateTransitionLock}
              onCorrect={handleGateCorrect}
              onWrong={handleGateWrong}
            />

            {gateFeedback && (
              <div
                className={`p-3 rounded-2xl text-center font-bold text-sm ${
                  gateFeedback.type === 'ok'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {gateFeedback.text}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CastleMazeGame;
