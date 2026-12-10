export type EnglishLevel = 1 | 2 | 3;
export type PhysicsLevel = 1 | 2 | 3;

export interface AvatarConfig {
  characterPreset?: 'custom' | 'lili' | 'laura';
  skinColor: string;
  hairStyle: 'short' | 'long' | 'spiky' | 'pigtails';
  hairColor: string;
  outfit: string;
  hat: string;
  accessory: string;
  pet: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  englishLevel: EnglishLevel;
  avatar: AvatarConfig;
  unlockedItems: string[];
  stars: number;
  reviewWords: string[]; // IDs słówek do powtórki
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
  | 'actions';

export interface WordItem {
  id: string;
  en: string;
  pl: string;
  emoji: string;
  category: WordCategory;
  level: EnglishLevel;
  descriptionPl?: string;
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
