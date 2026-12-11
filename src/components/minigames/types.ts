import { BoardNodeDef, PhysicsLevel, PlayerProfile } from '../../types/game';

export interface MiniGameResult {
  starsEarned: number;
  masteryStars: 1 | 2 | 3;
}

export interface StopoverMiniGameProps {
  node: BoardNodeDef;
  player: PlayerProfile;
  physicsLevel: PhysicsLevel;
  previousVisits: number;
  onUpdateProfile: (updated: PlayerProfile) => void;
  onComplete: (result: MiniGameResult) => void;
  onCancel: () => void;
}
