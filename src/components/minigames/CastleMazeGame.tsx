import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Crown,
  DoorOpen,
  RotateCcw,
  Star,
} from 'lucide-react';
import { SpiderWebQuestion } from '../../types/game';
import { AvatarItemDef, getRewardableItems } from '../../data/avatarItems';
import { generateLocationChallengeQuestions } from '../../data/vocabulary';
import { playSfx, speakEnglish } from '../../utils/audio';
import { AvatarView } from '../AvatarView';
import { QuestionSolver } from '../SpiderWebModal';
import { CastleMazeCanvas } from './CastleMazeCanvas';
import {
  CastleMazeLayout,
  MAZE_ZONE_EMOJI,
  MAZE_ZONE_NAMES_PL,
  MazeTrapKind,
  MazeZoneId,
  generateCastleMaze,
} from './castleMazeGenerator';
import { MiniGameRewardScreen } from './shared/MiniGameRewardScreen';
import { useMiniGameProfile } from './shared/useMiniGameProfile';
import { MiniGameResult, StopoverMiniGameProps } from './types';

interface CastleMazeGameProps extends StopoverMiniGameProps {
  isQuickTest?: boolean;
}

const TRAP_META: Record<
  MazeTrapKind,
  {
    emoji: string;
    label: string;
    title: string;
    borderClass: string;
    badgeClass: string;
  }
> = {
  lock: {
    emoji: '🔒',
    label: 'Zamek Słowny',
    title: 'Otwórz magiczną kratę!',
    borderClass: 'border-purple-400',
    badgeClass: 'text-purple-700',
  },
  mirror: {
    emoji: '🪞',
    label: 'Płyta Zaklęć',
    title: 'Uzupełnij tajemnicze zdanie!',
    borderClass: 'border-sky-400',
    badgeClass: 'text-sky-700',
  },
  password: {
    emoji: '🛡️',
    label: 'Tajne Hasło',
    title: 'Złóż hasło do Sali Tronowej!',
    borderClass: 'border-amber-400',
    badgeClass: 'text-amber-700',
  },
};

/**
 * Dopasowuje wylosowane 3 pytania (wybór / zdanie / pisownia)
 * dokładnie do typu 3 zagadek-pułapek (🔒 lock, 🪞 mirror, 🛡️ password).
 */
function alignQuestionsToTrapKinds(
  layout: CastleMazeLayout,
  rawQuestions: SpiderWebQuestion[]
): SpiderWebQuestion[] {
  const byType: Record<'choice' | 'sentence' | 'spelling', SpiderWebQuestion | undefined> = {
    choice: rawQuestions.find((q) => q.type === 'choice'),
    sentence: rawQuestions.find((q) => q.type === 'sentence'),
    spelling: rawQuestions.find((q) => q.type === 'spelling'),
  };

  return layout.gates.map((gate, idx) => {
    const preferred =
      gate.trapKind === 'lock'
        ? byType.choice
        : gate.trapKind === 'mirror'
          ? byType.sentence
          : byType.spelling;
    return preferred || rawQuestions[idx % Math.max(1, rawQuestions.length)];
  });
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
  const [initialData] = useState(() => {
    const l = generateCastleMaze(physicsLevel);
    const raw = generateLocationChallengeQuestions(
      'castle',
      player.englishLevel,
      player.reviewWords,
      player.wordStats,
      3
    );
    return {
      layout: l,
      questions: alignQuestionsToTrapKinds(l, raw),
    };
  });

  const [layout, setLayout] = useState<CastleMazeLayout>(initialData.layout);
  const [questions, setQuestions] = useState<SpiderWebQuestion[]>(initialData.questions);

  const [unlockedGateIds, setUnlockedGateIds] = useState<number[]>([]);
  const [collectedStarIds, setCollectedStarIds] = useState<string[]>([]);
  const [usedRuneIds, setUsedRuneIds] = useState<string[]>([]);
  const [usedLanternIds, setUsedLanternIds] = useState<string[]>([]);
  const [currentZone, setCurrentZone] = useState<MazeZoneId>(0);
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
    'Zwiedzaj komnaty zamku, rozwiąż 3 zagadki-pułapki (🔒 🪞 🛡️) i dotrzyj do Skrzyni 👑!'
  );
  const [finished, setFinished] = useState<{
    result: MiniGameResult;
    bonusStarsForAllItems: number;
    mazeStarsCount: number;
  } | null>(null);

  const {
    latestProfileRef,
    applyProfilePatch,
    recordAttempt,
  } = useMiniGameProfile(player, onUpdateProfile);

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
          ? 'Prowadź bohatera kółkiem sterowania lub dotykaj mapy — minimapa jest w prawym górnym rogu!'
          : prev
      );
    }, 3400);
  };

  const activeGate =
    activeGateId !== null ? layout.gates.find((g) => g.id === activeGateId) : undefined;
  const activeTrapMeta = activeGate ? TRAP_META[activeGate.trapKind] : TRAP_META.lock;

  const currentGateQuestion: SpiderWebQuestion | undefined =
    activeGateId !== null
      ? questions[activeGateId] || questions[activeGateId % Math.max(1, questions.length)]
      : undefined;

  // Lektor automatycznie czyta zadanie po podejściu do zagadki-pułapki
  useEffect(() => {
    if (activeGateId !== null && currentGateQuestion && !finished) {
      const t = window.setTimeout(
        () => speakEnglish(currentGateQuestion.audioText, 0.92),
        220
      );
      return () => window.clearTimeout(t);
    }
  }, [activeGateId, currentGateQuestion, finished]);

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
    showBanner('Cofnięto do korytarza — możesz poszukać gwiazdek ⭐ i run ⚡!');
  };

  const handleGateCorrect = () => {
    if (activeGateId === null || !currentGateQuestion || gateTransitionLock) return;
    setGateTransitionLock(true);
    playSfx('gate');

    recordAttempt(currentGateQuestion.wordId, {
      outcome: hadMistakeOnGate ? 'correct_after_mistake' : 'correct_first_try',
      isSpelling: currentGateQuestion.type === 'spelling',
    });

    const gateIdToUnlock = activeGateId;
    const trapLabel = activeTrapMeta.label;
    setGateFeedback({
      type: 'ok',
      text: `✨ ${trapLabel} pokonany! Droga otwarta!`,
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
        showBanner('Wszystkie 3 zagadki-pułapki rozwiązane! Biegnij do Wielkiej Skrzyni 👑!');
      } else {
        showBanner(`Brawo! ${trapLabel} otwarty (${openedNow}/${layout.gates.length}). Ruszaj do kolejnej strefy!`);
      }
    }, 550);
  };

  const handleGateWrong = () => {
    if (activeGateId === null || !currentGateQuestion || gateTransitionLock) return;
    playSfx('wrong');
    setHadMistakeOnGate(true);
    setTotalMistakes((m) => m + 1);

    recordAttempt(currentGateQuestion.wordId, {
      outcome: 'mistake',
      isSpelling: currentGateQuestion.type === 'spelling',
    });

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

  const handleTriggerRune = (runeId: string) => {
    playSfx('boost');
    setUsedRuneIds((prev) => (prev.includes(runeId) ? prev : [...prev, runeId]));
    showBanner('⚡ Runa przyspieszenia! Biegasz szybciej przez chwilę!');
  };

  const handleTriggerLantern = (lanternId: string) => {
    playSfx('star');
    setUsedLanternIds((prev) => (prev.includes(lanternId) ? prev : [...prev, lanternId]));
    showBanner('🕯️ Magiczna latarnia rozjaśnia korytarze zamku!');
  };

  const handleZoneChange = (zone: MazeZoneId) => {
    setCurrentZone((prev) => {
      if (prev !== zone) {
        showBanner(`${MAZE_ZONE_EMOJI[zone]} Nowa strefa: ${MAZE_ZONE_NAMES_PL[zone]}`);
      }
      return zone;
    });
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

    let unlockedItem: AvatarItemDef | undefined;
    let bonusStarsForAllItems = 0;
    let starsEarned: number;

    if (isQuickTest) {
      starsEarned = masteryStars === 3 ? 3 : 2;
      applyProfilePatch({
        stars: latestProfileRef.current.stars + starsEarned,
      });
    } else {
      const rewardable = getRewardableItems(latestProfileRef.current.unlockedItems);
      if (rewardable.length > 0) {
        unlockedItem = rewardable[Math.floor(Math.random() * rewardable.length)];
      } else {
        bonusStarsForAllItems = 4;
      }

      starsEarned =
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
    }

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
    const nextLayout = generateCastleMaze(physicsLevel);
    const raw = generateLocationChallengeQuestions(
      'castle',
      latestProfileRef.current.englishLevel,
      latestProfileRef.current.reviewWords,
      latestProfileRef.current.wordStats,
      3
    );
    setLayout(nextLayout);
    setQuestions(alignQuestionsToTrapKinds(nextLayout, raw));
    setUnlockedGateIds([]);
    setCollectedStarIds([]);
    setUsedRuneIds([]);
    setUsedLanternIds([]);
    setCurrentZone(0);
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
    setBannerText('Nowy duży zamek wylosowany! Rozwiąż 3 zagadki-pułapki i zdobądź Skrzynię 👑!');
  };

  const gateDisplayOrder =
    activeGateId !== null
      ? layout.gates.findIndex((g) => g.id === activeGateId) + 1
      : 1;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-start sm:items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-3xl p-3 sm:p-4 shadow-2xl border-2 border-amber-300 space-y-2.5 my-auto">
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
              <h2 className="text-base sm:text-lg font-black text-slate-800 truncate">
                {finished
                  ? 'Wielka Skrzynia Otwarta!'
                  : `${MAZE_ZONE_EMOJI[currentZone]} ${MAZE_ZONE_NAMES_PL[currentZone]}`}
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
            {/* Pasek statusu zagadek, gwiazdek i kompasu */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/90 border border-amber-200 rounded-2xl px-3 py-1.5">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-purple-200 text-xs font-black text-purple-800">
                  <DoorOpen className="w-3.5 h-3.5 text-purple-600" />
                  Zagadki: {unlockedGateIds.length}/{layout.gates.length}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-amber-200 text-xs font-black text-amber-800">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  {collectedStarIds.length}/{layout.stars.length}
                </span>
                <span className="hidden sm:inline-flex px-2 py-1 rounded-xl bg-white/80 border border-slate-200 text-[11px] font-bold text-slate-600">
                  {layout.cols}×{layout.rows} •{' '}
                  {physicsLevel === 1
                    ? 'Widok otwarty'
                    : physicsLevel === 2
                      ? '🔥 Pochodnia'
                      : '🔥 Pochodnia + 👻 2 duszki'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSfx('star');
                  setCompassTrigger((n) => n + 1);
                  showBanner('✨ Złota iskierka pokazuje drogę do kolejnej zagadki-pułapki!');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 active:scale-95 text-amber-950 font-black text-xs shadow-xs"
              >
                <Compass className="w-3.5 h-3.5" />
                Podpowiedź drogi
              </button>
            </div>

            {/* Banner informacji */}
            <div className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs font-bold text-center">
              {bannerText}
            </div>

            {/* Scena 2D z kamerą, minimapą i kółkiem sterowania pod planszą */}
            <CastleMazeCanvas
              layout={layout}
              playerAvatar={player.avatar}
              physicsLevel={physicsLevel}
              unlockedGateIds={unlockedGateIds}
              collectedStarIds={collectedStarIds}
              usedRuneIds={usedRuneIds}
              usedLanternIds={usedLanternIds}
              paused={activeGateId !== null || Boolean(finished)}
              compassTrigger={compassTrigger}
              pushBackTrigger={pushBackTrigger}
              onReachGate={handleReachGate}
              onCollectStar={handleCollectStar}
              onTriggerRune={handleTriggerRune}
              onTriggerLantern={handleTriggerLantern}
              onZoneChange={handleZoneChange}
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
                {isQuickTest
                  ? '⚙️ TRENING LABIRYNTU UKOŃCZONY!'
                  : 'WIELKA SKRZYNIA ZAMKU SKARBÓW OTWARTA!'}
              </p>
              <p className="text-xs font-bold text-amber-800 mt-1">
                Przeszedłeś wszystkie 4 strefy zamku i pokonałeś 3 zagadki-pułapki!
              </p>
            </div>

            <MiniGameRewardScreen
              icon={isQuickTest ? '🏰⚙️' : '🏆👑'}
              title={
                isQuickTest
                  ? `Trening Labiryntu ukończony — brawo, ${player.name}!`
                  : `Mistrzowie Wyprawy — brawo, ${player.name}!`
              }
              result={finished.result}
              ratingLabel="Ocena labiryntu"
              extraContent={
                <>
                  <p className="text-xs font-bold text-slate-500 mt-1">
                    Gwiazdki w komnatach: {finished.mazeStarsCount}/{layout.stars.length}
                    {finished.bonusStarsForAllItems > 0
                      ? ` • Bonus mistrza (pełna garderoba): +${finished.bonusStarsForAllItems} ⭐`
                      : ''}
                  </p>
                  {isQuickTest && (
                    <p className="text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2 inline-block mt-3">
                      ⚙️ Tryb treningowy — słówka zapisały się w Słowniczku! Unikalne stroje awatara
                      zdobywasz w skrzyni na Planszy Przygody.
                    </p>
                  )}
                </>
              }
              secondaryAction={
                isQuickTest
                  ? {
                      label: 'Nowy labirynt',
                      icon: <RotateCcw className="w-4 h-4" />,
                      onClick: handleRestartNewMaze,
                    }
                  : undefined
              }
              continueLabel={
                isQuickTest ? 'Wróć do Menu Drużyny!' : 'Wróć na Planszę Przygody!'
              }
              onContinue={() => onComplete(finished.result)}
            />
          </div>
        )}
      </div>

      {/* Modal zagadki-pułapki */}
      {activeGateId !== null && currentGateQuestion && !finished && (
        <div className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-xs flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div
            className={`bg-white rounded-3xl w-full max-w-xl p-4 sm:p-6 shadow-2xl border-3 ${activeTrapMeta.borderClass} space-y-4 my-auto`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className={`text-xs font-extrabold uppercase ${activeTrapMeta.badgeClass}`}>
                  {activeTrapMeta.emoji} Zagadka-pułapka #{gateDisplayOrder}/{layout.gates.length}:{' '}
                  {activeTrapMeta.label}
                </p>
                <h3 className="text-lg sm:text-xl font-black text-slate-800">
                  {activeTrapMeta.title}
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
