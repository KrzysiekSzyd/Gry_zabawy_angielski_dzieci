export type EnglishLevel = 1 | 2 | 3;
export type PhysicsLevel = 1 | 2 | 3;

export interface AvatarConfig {
  characterPreset?: 'custom' | 'lili' | 'laura' | 'koniczynka' | 'kotek';
  skinColor: string;
  hairStyle: 'short' | 'long' | 'spiky' | 'pigtails';
  hairColor: string;
  outfit: string;
  hat: string;
  accessory: string;
  pet: string;
}

export interface WordMasteryStat {
  wordId: string;
  seen: number;
  correct: number;
  firstTryCorrect?: number;
  mistakes: number;
  spellingMistakes: number;
  streak: number;
  mastery: number; // 0..100
  lastSeenAt: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  englishLevel: EnglishLevel;
  avatar: AvatarConfig;
  unlockedItems: string[];
  stars: number;
  reviewWords: string[]; // IDs słówek do powtórki
  wordStats: Record<string, WordMasteryStat>;
  missionsCompleted: number;
}

export type WordCategory =
  | 'car_parts'
  | 'colors'
  | 'numbers'
  | 'animals'
  | 'clothes'
  | 'house'
  | 'food'
  | 'nature'
  | 'actions'
  | 'school'
  | 'body'
  | 'toys'
  | 'weather'
  | 'prepositions';

export interface WordItem {
  id: string;
  en: string;
  pl: string;
  emoji: string;
  category: WordCategory;
  level: EnglishLevel;
  descriptionPl?: string;
  showPolishInSpelling?: boolean;
}

export interface QuizQuestion {
  id: string;
  wordId: string;
  promptPl: string;
  promptEn: string;
  audioText: string;
  hideText?: boolean; // tryb ze słuchu na poziomie 2+
  options: {
    label: string;
    emoji: string;
  }[];
  correctIndex: number;
  hintPl: string;
}

export interface CarOption {
  id: string;
  namePl: string;
  nameEn: string;
  colorHex: string;
  accentHex: string;
  emoji: string;
  taglinePl: string;
  maxSpeed: number; // maks. prędkość kątowa kół (rad/klatkę), np. 0.42–0.50
  jumpPower: number; // siła skoku (ujemne vy), np. 10.2–11.8
  suspensionStiffness: number; // np. 0.26–0.34
}

export type WebQuestionType = 'choice' | 'sentence' | 'spelling';

export interface SpiderWebQuestion {
  id: string;
  wordId: string;
  type: WebQuestionType;
  promptPl: string;
  promptEn?: string;
  emoji: string;
  audioText: string;
  hideText?: boolean;
  sentenceBefore?: string;
  sentenceAfter?: string;
  options?: {
    label: string;
    emoji?: string;
  }[];
  correctIndex?: number;
  expectedAnswer?: string;
  letterBank?: string[];
  meaningPl?: string;
  showPolishInSpelling?: boolean;
  hintPl: string;
}

export type BoardNodeKind =
  | 'camp'
  | 'car_rally'
  | 'airport'
  | 'bridge'
  | 'snowballs'
  | 'meadow'
  | 'owl_crossroad'
  | 'castle';

export interface BoardNodeDef {
  id: string;
  namePl: string;
  shortLabel: string;
  subtitlePl: string;
  emoji: string;
  kind: BoardNodeKind;
  x: number;
  y: number;
  givesKey?: boolean;
  themeColor: string;
  comingSoonNote?: string;
}

export interface MushroomMessage {
  id: string;
  nodeId: string;
  authorId: string;
  authorName: string;
  authorAvatar: AvatarConfig;
  emoji: string;
  textEn?: string;
  textPl: string;
  createdAt: number;
}

export interface NodeProgress {
  stars: number;
  visits: number;
  keyCollected: boolean;
}

export interface BoardSessionState {
  teamIds: string[];
  activeTurnIndex: number;
  energyLeft: number;
  maxEnergy: number;
  turnNumber: number;
  plantedMushroomThisTurn: boolean;
  playerPositions: Record<string, string>;
  nodeProgress: Record<string, NodeProgress>;
  mushrooms: MushroomMessage[];
}
