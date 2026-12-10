import { useState } from 'react';
import { AvatarConfig, EnglishLevel, PhysicsLevel, PlayerProfile } from './types/game';
import { createProfile, deleteProfile, loadProfiles, updateProfile } from './utils/storage';
import { getMuted, setMuted } from './utils/audio';
import { ProfileSelectScreen } from './components/ProfileSelectScreen';
import { Mission1Flow } from './components/Mission1Flow';

export function App() {
  const [profiles, setProfiles] = useState<PlayerProfile[]>(() => loadProfiles());
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const initial = loadProfiles();
    return initial.length > 0 ? [initial[0].id] : [];
  });
  const [physicsLevel, setPhysicsLevel] = useState<PhysicsLevel>(1);
  const [muted, setMutedState] = useState<boolean>(() => getMuted());
  const [screen, setScreen] = useState<'profiles' | 'mission1'>('profiles');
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
      onStartAdventure={() => {
        setMissionStartStage('stage1');
        setScreen('mission1');
      }}
      onQuickTestWeb={() => {
        setMissionStartStage('stage2');
        setScreen('mission1');
      }}
    />
  );
}

export default App;
