import { AvatarConfig, EnglishLevel, PlayerProfile } from '../types/game';
import { STARTER_ITEMS } from '../data/avatarItems';

const STORAGE_KEY = 'druzyna_slow_profiles_v1';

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
        missionsCompleted: 0,
      };
      saveProfiles([starterLili]);
      return [starterLili];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p) => ({
      ...p,
      avatar: { characterPreset: 'custom', ...p.avatar },
      unlockedItems: Array.from(
        new Set([...STARTER_ITEMS, ...(Array.isArray(p.unlockedItems) ? p.unlockedItems : [])])
      ),
    }));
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
