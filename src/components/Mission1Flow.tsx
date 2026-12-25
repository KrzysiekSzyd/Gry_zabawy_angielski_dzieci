import React, { Suspense, lazy, useState } from 'react';
import { Gift, Sparkles } from 'lucide-react';
import { PhysicsLevel, PlayerProfile } from '../types/game';
import { AvatarItemDef, getRewardableItems } from '../data/avatarItems';
import { AvatarView } from './AvatarView';
import { Mission1Stage2Web } from './Mission1Stage2Web';
import { playSfx } from '../utils/audio';

const Mission1Stage1 = lazy(() =>
  import('./Mission1Stage1').then((m) => ({
    default: m.Mission1Stage1,
  }))
);

interface Mission1FlowProps {
  team: PlayerProfile[];
  physicsLevel: PhysicsLevel;
  initialStage: 'stage1' | 'stage2';
  isTraining?: boolean;
  onUpdateProfile: (updated: PlayerProfile) => void;
  onExitToMenu: () => void;
}

interface MissionRewardSummary {
  playerId: string;
  playerName: string;
  avatar: PlayerProfile['avatar'];
  stage1Stars: number;
  stage2Stars: number;
  totalStars: number;
  unlockedItem?: AvatarItemDef;
}

export const Mission1Flow: React.FC<Mission1FlowProps> = ({
  team,
  physicsLevel,
  initialStage,
  isTraining = false,
  onUpdateProfile,
  onExitToMenu,
}) => {
  const [flowPhase, setFlowPhase] = useState<'stage1' | 'stage2' | 'chest_reward'>(initialStage);
  const [stage1Stars, setStage1Stars] = useState<Record<string, number>>({});
  const [finalRewards, setFinalRewards] = useState<MissionRewardSummary[]>([]);

  const handleStage1Complete = (starsByPlayer: Record<string, number>) => {
    setStage1Stars(starsByPlayer);
    setFlowPhase('stage2');
  };

  const handleStage2Complete = (stage2Stars: Record<string, number>) => {
    const summaries: MissionRewardSummary[] = team.map((player) => {
      const s1 = stage1Stars[player.id] ?? 0;
      const s2 = stage2Stars[player.id] ?? 0;
      const total = isTraining ? Math.min(3, Math.max(2, s2)) : s1 + s2;

      let unlockedItem: AvatarItemDef | undefined;
      if (!isTraining) {
        const rewardable = getRewardableItems(player.unlockedItems);
        unlockedItem =
          rewardable.length > 0
            ? rewardable[Math.floor(Math.random() * rewardable.length)]
            : undefined;
      }

      const updatedProfile: PlayerProfile = {
        ...player,
        stars: player.stars + total,
        missionsCompleted: isTraining
          ? player.missionsCompleted
          : player.missionsCompleted + 1,
        unlockedItems: unlockedItem
          ? [...player.unlockedItems, unlockedItem.id]
          : player.unlockedItems,
      };
      onUpdateProfile(updatedProfile);

      return {
        playerId: player.id,
        playerName: player.name,
        avatar: updatedProfile.avatar,
        stage1Stars: s1,
        stage2Stars: s2,
        totalStars: total,
        unlockedItem,
      };
    });

    setFinalRewards(summaries);
    setFlowPhase('chest_reward');
  };

  if (flowPhase === 'stage1') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-sky-50 to-emerald-50">
            <div className="bg-white rounded-3xl px-8 py-6 shadow-xl border-2 border-sky-200 text-center space-y-2">
              <p className="text-4xl animate-bounce">🚗</p>
              <p className="font-black text-slate-800">
                ⏳ Ładowanie etapu Leśnego Rajdu...
              </p>
            </div>
          </div>
        }
      >
        <Mission1Stage1
          team={team}
          physicsLevel={physicsLevel}
          onUpdateProfile={onUpdateProfile}
          onStageComplete={handleStage1Complete}
          onExitToMenu={onExitToMenu}
        />
      </Suspense>
    );
  }

  if (flowPhase === 'stage2') {
    return (
      <Mission1Stage2Web
        team={team}
        onUpdateProfile={onUpdateProfile}
        onComplete={handleStage2Complete}
        onExitToMenu={onExitToMenu}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-emerald-50 to-amber-50 p-4 sm:p-6 flex items-center justify-center">
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border-2 border-amber-300 max-w-2xl w-full text-center space-y-6">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-amber-100 text-5xl shadow-inner">
          {isTraining ? '🕸️' : '🎁'}
        </div>
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-amber-700 flex items-center justify-center gap-2">
            <Sparkles className="w-7 h-7 text-amber-500" />
            {isTraining ? 'Trening Pajęczyny ukończony!' : 'Skrzynia Skarbów Otwarta!'}
          </h2>
          <p className="text-slate-600 font-medium mt-1">
            {isTraining
              ? 'Świetny trening ratunkowy! Zdobyte słówka zapisały się w Słowniczku.'
              : initialStage === 'stage1'
                ? 'Misja 1 ukończona — przejechaliście Kuchenny Rajd i pokonaliście Angielską Pajęczynę!'
                : 'Świetny ratunek w Angielskiej Pajęczynie! Oto Wasze nagrody (zapisane na stałe):'}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-left">
          {finalRewards.map((r) => (
            <div
              key={r.playerId}
              className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2"
            >
              <div className="flex items-center gap-3">
                <AvatarView avatar={r.avatar} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-slate-800 text-lg truncate">
                      {r.playerName}
                    </span>
                    <span className="font-black text-amber-600 shrink-0">⭐ +{r.totalStars}</span>
                  </div>
                  {initialStage === 'stage1' && !isTraining && (
                    <p className="text-[11px] font-bold text-slate-500">
                      Rajd: +{r.stage1Stars} ⭐ • Pajęczyna: +{r.stage2Stars} ⭐
                    </p>
                  )}
                </div>
              </div>
              {isTraining ? (
                <p className="text-xs font-bold text-slate-600">
                  ⚙️ Tryb treningowy — unikalne stroje ze skrzyń zdobywasz na Planszy Przygody!
                </p>
              ) : r.unlockedItem ? (
                <p className="text-sm font-bold text-emerald-700 flex items-center gap-1.5">
                  <Gift className="w-4 h-4 shrink-0" />
                  Nowy strój/dodatek: {r.unlockedItem.emoji} {r.unlockedItem.labelPl}!
                </p>
              ) : (
                <p className="text-xs font-bold text-slate-500">
                  Masz już wszystkie przedmioty z tej skrzyni!
                </p>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            playSfx('click');
            onExitToMenu();
          }}
          className="px-8 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-lg shadow-lg"
        >
          {isTraining ? 'Wróć do Menu Drużyny' : 'Wróć do Drużyny i Przymierz Nagrody!'}
        </button>
      </div>
    </div>
  );
};
