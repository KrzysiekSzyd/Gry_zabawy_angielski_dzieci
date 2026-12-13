import { Suspense, lazy, useState } from 'react';
import { AvatarConfig, EnglishLevel, PhysicsLevel, PlayerProfile } from './types/game';
import { createProfile, deleteProfile, loadProfiles, updateProfile } from './utils/storage';
import { getMuted, setMuted } from './utils/audio';
import { getBoardNode } from './data/boardMap';
import { ProfileSelectScreen } from './components/ProfileSelectScreen';
import { AdventureBoardScreen } from './components/AdventureBoardScreen';
import { Mission1Flow } from './components/Mission1Flow';
import { MiniGameErrorBoundary } from './components/MiniGameErrorBoundary';

const CastleMazeGame = lazy(() => import('./components/minigames/CastleMazeGame'));

export function App() {
  const [profiles, setProfiles] = useState<PlayerProfile[]>(() => loadProfiles());
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const initial = loadProfiles();
    return initial.length > 0 ? [initial[0].id] : [];
  });
  const [physicsLevel, setPhysicsLevel] = useState<PhysicsLevel>(1);
  const [muted, setMutedState] = useState<boolean>(() => getMuted());
  const [screen, setScreen] = useState<'profiles' | 'board' | 'mission1' | 'quick_castle'>('profiles');
  const [missionStartStage, setMissionStartStage] = useState<'stage1' | 'stage2'>('stage1');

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

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
  };

  const activeTeam = selectedIds
    .map((id) => profiles.find((p) => p.id === id))
    .filter((p): p is PlayerProfile => Boolean(p));

  if (screen === 'board' && activeTeam.length > 0) {
    return (
      <AdventureBoardScreen
        team={activeTeam}
        physicsLevel={physicsLevel}
        muted={muted}
        onToggleMute={handleToggleMute}
        onUpdateProfile={handleUpdateProfile}
        onExitToMenu={() => setScreen('profiles')}
      />
    );
  }

  if (screen === 'mission1' && activeTeam.length > 0) {
    return (
      <Mission1Flow
        team={activeTeam}
        physicsLevel={physicsLevel}
        initialStage={missionStartStage}
        onUpdateProfile={handleUpdateProfile}
        onExitToMenu={() => setScreen('profiles')}
      />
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
      onToggleSelect={handleToggleSelect}
      onCreateProfile={handleCreateProfile}
      onUpdateProfile={handleUpdateProfile}
      onDeleteProfile={handleDeleteProfile}
      onChangePhysicsLevel={setPhysicsLevel}
      onToggleMute={handleToggleMute}
      onStartAdventure={() => setScreen('board')}
      onQuickTestWeb={() => {
        setMissionStartStage('stage2');
        setScreen('mission1');
      }}
      onQuickTestCastle={() => setScreen('quick_castle')}
    />
  );
}

export default App;
