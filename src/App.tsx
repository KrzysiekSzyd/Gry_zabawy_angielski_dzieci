import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { AvatarConfig, EnglishLevel, PhysicsLevel, PlayerProfile } from './types/game';
import {
  clearBoardSession,
  createProfile,
  deleteProfile,
  hasActiveBoardProgress,
  loadAppSettings,
  loadBoardSession,
  loadProfiles,
  mergeImportedProfiles,
  saveAppSettings,
  saveProfiles,
  updateProfile,
} from './utils/storage';
import { setMuted } from './utils/audio';
import { getBoardNode } from './data/boardMap';
import { ProfileSelectScreen } from './components/ProfileSelectScreen';
import { MiniGameErrorBoundary } from './components/MiniGameErrorBoundary';
import { PwaUpdateBanner } from './components/PwaUpdateBanner';

const AdventureBoardScreen = lazy(() =>
  import('./components/AdventureBoardScreen').then((m) => ({
    default: m.AdventureBoardScreen,
  }))
);
const Mission1Flow = lazy(() =>
  import('./components/Mission1Flow').then((m) => ({
    default: m.Mission1Flow,
  }))
);
const CastleMazeGame = lazy(() => import('./components/minigames/CastleMazeGame'));

export function App() {
  const [initialData] = useState(() => {
    const loaded = loadProfiles();
    const settings = loadAppSettings(loaded.map((p) => p.id));
    setMuted(settings.muted);
    return { loaded, settings };
  });

  const [profiles, setProfiles] = useState<PlayerProfile[]>(initialData.loaded);
  const [selectedIds, setSelectedIds] = useState<string[]>(initialData.settings.selectedIds);
  const [physicsLevel, setPhysicsLevel] = useState<PhysicsLevel>(
    initialData.settings.physicsLevel
  );
  const [muted, setMutedState] = useState<boolean>(initialData.settings.muted);
  const [screen, setScreen] = useState<'profiles' | 'board' | 'mission1' | 'quick_castle'>('profiles');
  const [missionStartStage, setMissionStartStage] = useState<'stage1' | 'stage2'>('stage1');

  useEffect(() => {
    saveAppSettings({ selectedIds, physicsLevel, muted });
  }, [selectedIds, physicsLevel, muted]);

  const savedBoardSession = useMemo(() => {
    if (screen !== 'profiles') return null;
    const saved = loadBoardSession();
    if (!saved || !hasActiveBoardProgress(saved)) return null;
    const valid =
      saved.teamIds.length > 0 &&
      saved.teamIds.every((id) => profiles.some((p) => p.id === id));
    return valid ? saved : null;
  }, [screen, profiles]);

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleCreateProfile = (data: {
    name: string;
    englishLevel: EnglishLevel;
    avatar: AvatarConfig;
  }) => {
    const created = createProfile(data.name, data.englishLevel, data.avatar);
    setProfiles((prev) => [...prev, created]);
    setSelectedIds((prev) => (prev.length < 4 ? [...prev, created.id] : prev));
  };

  const handleUpdateProfile = (updated: PlayerProfile) => {
    const next = updateProfile(updated);
    setProfiles(next);
  };

  const handleDeleteProfile = (id: string) => {
    const next = deleteProfile(id);
    setProfiles(next);
    setSelectedIds((prev) => prev.filter((item) => item !== id));
  };

  const handleImportProfiles = (
    incoming: PlayerProfile[],
    mode: 'merge' | 'replace'
  ) => {
    const merged = mergeImportedProfiles(profiles, incoming, mode);
    saveProfiles(merged);
    setProfiles(merged);
    setSelectedIds((prev) => {
      const validPrev = prev.filter((id) => merged.some((p) => p.id === id));
      if (validPrev.length > 0) return validPrev;
      return merged.slice(0, 2).map((p) => p.id);
    });
    if (mode === 'replace') {
      const saved = loadBoardSession();
      if (saved && !saved.teamIds.every((id) => merged.some((p) => p.id === id))) {
        clearBoardSession();
      }
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
  };

  const activeTeam = selectedIds
    .map((id) => profiles.find((p) => p.id === id))
    .filter((p): p is PlayerProfile => Boolean(p));

  const renderScreen = () => {
    if (screen === 'board' && activeTeam.length > 0) {
      return (
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-emerald-50 to-amber-50">
              <div className="bg-white rounded-3xl px-8 py-6 shadow-xl border-2 border-emerald-200 text-center space-y-2">
                <p className="text-4xl animate-bounce">🗺️</p>
                <p className="font-black text-slate-800">
                  ⏳ Ładowanie planszy przygody...
                </p>
              </div>
            </div>
          }
        >
          <AdventureBoardScreen
            team={activeTeam}
            physicsLevel={physicsLevel}
            muted={muted}
            onToggleMute={handleToggleMute}
            onUpdateProfile={handleUpdateProfile}
            onExitToMenu={() => setScreen('profiles')}
          />
        </Suspense>
      );
    }

    if (screen === 'mission1' && activeTeam.length > 0) {
      return (
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-sky-50 to-emerald-50">
              <div className="bg-white rounded-3xl px-8 py-6 shadow-xl border-2 border-sky-200 text-center space-y-2">
                <p className="text-4xl animate-bounce">🚗</p>
                <p className="font-black text-slate-800">
                  ⏳ Ładowanie misji...
                </p>
              </div>
            </div>
          }
        >
          <Mission1Flow
            team={activeTeam}
            physicsLevel={physicsLevel}
            initialStage={missionStartStage}
            isTraining={missionStartStage === 'stage2'}
            onUpdateProfile={handleUpdateProfile}
            onExitToMenu={() => setScreen('profiles')}
          />
        </Suspense>
      );
    }

    if (screen === 'quick_castle' && activeTeam.length > 0) {
      const castleNode = getBoardNode('castle');
      if (castleNode) {
        return (
          <div className="min-h-screen bg-gradient-to-b from-amber-50 via-purple-50 to-slate-100">
            <MiniGameErrorBoundary
              locationName="Labirynt Zamku Skarbów"
              onExit={() => setScreen('profiles')}
            >
              <Suspense
                fallback={
                  <div className="min-h-screen flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl px-8 py-6 shadow-xl border-2 border-amber-200 text-center space-y-2">
                      <p className="text-4xl animate-bounce">🏰</p>
                      <p className="font-black text-slate-800">
                        ⏳ Ładowanie Labiryntu Zamku Skarbów...
                      </p>
                    </div>
                  </div>
                }
              >
                <CastleMazeGame
                  node={castleNode}
                  player={activeTeam[0]}
                  physicsLevel={physicsLevel}
                  previousVisits={0}
                  isQuickTest={true}
                  onUpdateProfile={handleUpdateProfile}
                  onCancel={() => setScreen('profiles')}
                  onComplete={() => setScreen('profiles')}
                />
              </Suspense>
            </MiniGameErrorBoundary>
          </div>
        );
      }
    }

    return (
      <ProfileSelectScreen
        profiles={profiles}
        selectedIds={selectedIds}
        physicsLevel={physicsLevel}
        muted={muted}
        savedBoardSession={savedBoardSession}
        onToggleSelect={handleToggleSelect}
        onCreateProfile={handleCreateProfile}
        onUpdateProfile={handleUpdateProfile}
        onDeleteProfile={handleDeleteProfile}
        onImportProfiles={handleImportProfiles}
        onChangePhysicsLevel={setPhysicsLevel}
        onToggleMute={handleToggleMute}
        onStartAdventure={() => setScreen('board')}
        onResumeSavedExpedition={() => {
          if (savedBoardSession) {
            setSelectedIds(savedBoardSession.teamIds);
            setScreen('board');
          }
        }}
        onStartNewExpedition={() => {
          clearBoardSession();
          setScreen('board');
        }}
        onQuickTestWeb={() => {
          setMissionStartStage('stage2');
          setScreen('mission1');
        }}
        onQuickTestCastle={() => setScreen('quick_castle')}
      />
    );
  };

  return (
    <>
      {renderScreen()}
      <PwaUpdateBanner />
    </>
  );
}

export default App;
