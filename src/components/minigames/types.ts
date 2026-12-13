import { BoardNodeDef, PhysicsLevel, PlayerProfile } from '../../types/game';
import { AvatarItemDef } from '../../data/avatarItems';

export interface MiniGameResult {
  starsEarned: number;
  masteryStars: 1 | 2 | 3;
  unlockedItem?: AvatarItemDef;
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
