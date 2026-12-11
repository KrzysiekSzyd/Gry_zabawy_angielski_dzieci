import {
  AvatarConfig,
  BoardSessionState,
  EnglishLevel,
  PlayerProfile,
  WordMasteryStat,
} from '../types/game';
import { STARTER_ITEMS } from '../data/avatarItems';

const STORAGE_KEY = 'druzyna_slow_profiles_v1';
const SEEDED_LAURA_KEY = 'druzyna_slow_seeded_laura_v1';
const BOARD_STORAGE_KEY = 'druzyna_slow_board_v1';

export const DEFAULT_AVATAR: AvatarConfig = {
  characterPreset: 'custom',
  skinColor: '#fde68a',
  hairStyle: 'short',
  hairColor: '#78350f',
  outfit: 'outfit_green',
  hat: 'hat_none',
  accessory: 'acc_none',
  pet: 'pet_none',
};

export const LILI_DEFAULT_AVATAR: AvatarConfig = {
  characterPreset: 'lili',
  skinColor: '#fed7aa',
  hairStyle: 'long',
  hairColor: '#2c1e18',
  outfit: 'outfit_lili',
  hat: 'hat_none',
  accessory: 'acc_none',
  pet: 'pet_none',
};

export const LAURA_DEFAULT_AVATAR: AvatarConfig = {
  characterPreset: 'laura',
  skinColor: '#fed7aa',
  hairStyle: 'long',
  hairColor: '#2c1e18',
  outfit: 'outfit_laura',
  hat: 'hat_none',
  accessory: 'acc_none',
  pet: 'pet_none',
};

function createStarterLaura(): PlayerProfile {
  return {
    id: 'starter_laura',
    name: 'Laura',
    englishLevel: 2,
    avatar: { ...LAURA_DEFAULT_AVATAR },
    unlockedItems: [...STARTER_ITEMS],
    stars: 0,
    reviewWords: [],
    wordStats: {},
    missionsCompleted: 0,
  };
}

function normalizeWordStats(
  rawStats: unknown,
  reviewWords: string[]
): Record<string, WordMasteryStat> {
  const stats: Record<string, WordMasteryStat> = {};
  if (rawStats && typeof rawStats === 'object' && !Array.isArray(rawStats)) {
    for (const [key, val] of Object.entries(rawStats as Record<string, Partial<WordMasteryStat>>)) {
      if (!val || typeof val !== 'object') continue;
      stats[key] = {
        wordId: typeof val.wordId === 'string' ? val.wordId : key,
        seen: typeof val.seen === 'number' ? val.seen : 0,
        correct: typeof val.correct === 'number' ? val.correct : 0,
        mistakes: typeof val.mistakes === 'number' ? val.mistakes : 0,
        spellingMistakes: typeof val.spellingMistakes === 'number' ? val.spellingMistakes : 0,
        streak: typeof val.streak === 'number' ? val.streak : 0,
        mastery: typeof val.mastery === 'number' ? val.mastery : 0,
        lastSeenAt: typeof val.lastSeenAt === 'number' ? val.lastSeenAt : 0,
      };
    }
  }

  const now = Date.now();
  for (const id of reviewWords) {
    if (!stats[id]) {
      stats[id] = {
        wordId: id,
        seen: 1,
        correct: 0,
        mistakes: 1,
        spellingMistakes: 0,
        streak: 0,
        mastery: 30,
        lastSeenAt: now,
      };
    }
  }
  return stats;
}

export function loadProfiles(): PlayerProfile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const starterLili: PlayerProfile = {
        id: 'starter_lili',
        name: 'Lili',
        englishLevel: 2,
        avatar: { ...LILI_DEFAULT_AVATAR },
        unlockedItems: [...STARTER_ITEMS],
        stars: 0,
        reviewWords: [],
        wordStats: {},
        missionsCompleted: 0,
      };
      const starterLaura = createStarterLaura();
      saveProfiles([starterLili, starterLaura]);
      try {
        window.localStorage.setItem(SEEDED_LAURA_KEY, '1');
      } catch {
        // Ignoruj błędy zapisu flagi migracji
      }
      return [starterLili, starterLaura];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const normalized: PlayerProfile[] = parsed.map((p) => {
      const reviewWords = Array.isArray(p.reviewWords) ? p.reviewWords : [];
      return {
        ...p,
        reviewWords,
        wordStats: normalizeWordStats(p.wordStats, reviewWords),
        avatar: { characterPreset: 'custom', ...p.avatar },
        unlockedItems: Array.from(
          new Set([...STARTER_ITEMS, ...(Array.isArray(p.unlockedItems) ? p.unlockedItems : [])])
        ),
      };
    });

    let seededLaura = false;
    try {
      seededLaura = window.localStorage.getItem(SEEDED_LAURA_KEY) === '1';
    } catch {
      seededLaura = true;
    }

    if (!seededLaura) {
      const hasLaura = normalized.some(
        (p) => p.id === 'starter_laura' || p.avatar.characterPreset === 'laura'
      );
      if (!hasLaura) {
        normalized.push(createStarterLaura());
        saveProfiles(normalized);
      }
      try {
        window.localStorage.setItem(SEEDED_LAURA_KEY, '1');
      } catch {
        // Ignoruj błędy zapisu flagi migracji
      }
    }

    return normalized;
  } catch {
    return [];
  }
}

export function saveProfiles(profiles: PlayerProfile[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Ignoruj błędy zapisu (np. tryb prywatny z pełnym storage)
  }
}

export function createProfile(
  name: string,
  englishLevel: EnglishLevel = 1,
  avatar: AvatarConfig = DEFAULT_AVATAR
): PlayerProfile {
  const profile: PlayerProfile = {
    id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim() || 'Bohater',
    englishLevel,
    avatar: { ...avatar },
    unlockedItems: [...STARTER_ITEMS],
    stars: 0,
    reviewWords: [],
    wordStats: {},
    missionsCompleted: 0,
  };
  const all = loadProfiles();
  saveProfiles([...all, profile]);
  return profile;
}

export function updateProfile(updated: PlayerProfile): PlayerProfile[] {
  const all = loadProfiles();
  const next = all.map((p) => (p.id === updated.id ? updated : p));
  saveProfiles(next);
  return next;
}

export function deleteProfile(id: string): PlayerProfile[] {
  const all = loadProfiles().filter((p) => p.id !== id);
  saveProfiles(all);
  return all;
}

export function loadBoardSession(): BoardSessionState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(BOARD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.teamIds)) return null;
    return parsed as BoardSessionState;
  } catch {
    return null;
  }
}

export function saveBoardSession(session: BoardSessionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignoruj błędy zapisu
  }
}

export function clearBoardSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(BOARD_STORAGE_KEY);
  } catch {
    // Ignoruj błędy zapisu
  }
}
