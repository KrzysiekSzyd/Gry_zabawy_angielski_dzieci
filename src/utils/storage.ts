import {
  AvatarConfig,
  BoardSessionState,
  EnglishLevel,
  PhysicsLevel,
  PlayerProfile,
  WordMasteryStat,
} from '../types/game';
import { AVATAR_ITEMS, STARTER_ITEMS } from '../data/avatarItems';

const STORAGE_KEY = 'druzyna_slow_profiles_v1';
const SEEDED_LAURA_KEY = 'druzyna_slow_seeded_laura_v1';
const SEEDED_KONICZYNKA_KEY = 'druzyna_slow_seeded_koniczynka_v1';
const SEEDED_KOTEK_KEY = 'druzyna_slow_seeded_kotek_v1';
const BOARD_STORAGE_KEY = 'druzyna_slow_board_v1';
const SETTINGS_STORAGE_KEY = 'druzyna_slow_settings_v1';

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

export const KONICZYNKA_DEFAULT_AVATAR: AvatarConfig = {
  characterPreset: 'koniczynka',
  skinColor: '#fed7aa',
  hairStyle: 'short',
  hairColor: '#c3c867',
  outfit: 'outfit_koniczynka',
  hat: 'hat_none',
  accessory: 'acc_none',
  pet: 'pet_none',
};

export const KOTEK_DEFAULT_AVATAR: AvatarConfig = {
  characterPreset: 'kotek',
  skinColor: '#fed7aa',
  hairStyle: 'pigtails',
  hairColor: '#784c2c',
  outfit: 'outfit_kotek',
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

function createStarterKoniczynka(): PlayerProfile {
  return {
    id: 'starter_koniczynka',
    name: 'Koniczynka',
    englishLevel: 2,
    avatar: { ...KONICZYNKA_DEFAULT_AVATAR },
    unlockedItems: [...STARTER_ITEMS],
    stars: 0,
    reviewWords: [],
    wordStats: {},
    missionsCompleted: 0,
  };
}

function createStarterKotek(): PlayerProfile {
  return {
    id: 'starter_kotek',
    name: 'Kotek',
    englishLevel: 2,
    avatar: { ...KOTEK_DEFAULT_AVATAR },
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
      const seen = typeof val.seen === 'number' ? Math.max(0, val.seen) : 0;
      const rawCorrect = typeof val.correct === 'number' ? Math.max(0, val.correct) : 0;
      const correct = Math.min(rawCorrect, seen);
      const firstTryCorrect =
        typeof val.firstTryCorrect === 'number'
          ? Math.max(0, Math.min(val.firstTryCorrect, seen))
          : correct;
      stats[key] = {
        wordId: typeof val.wordId === 'string' ? val.wordId : key,
        seen,
        correct,
        firstTryCorrect,
        mistakes: typeof val.mistakes === 'number' ? Math.max(0, val.mistakes) : 0,
        spellingMistakes:
          typeof val.spellingMistakes === 'number' ? Math.max(0, val.spellingMistakes) : 0,
        streak: typeof val.streak === 'number' ? Math.max(0, val.streak) : 0,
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
        firstTryCorrect: 0,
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

const HAIR_STYLE_SET = new Set(['short', 'long', 'spiky', 'pigtails']);
const CHARACTER_PRESET_SET = new Set(['custom', 'lili', 'laura', 'koniczynka', 'kotek']);

function isValidSlotItem(
  slot: 'outfit' | 'hat' | 'accessory' | 'pet',
  value: unknown
): value is string {
  return (
    typeof value === 'string' &&
    AVATAR_ITEMS.some((item) => item.id === value && item.slot === slot)
  );
}

export function normalizeProfile(raw: unknown): PlayerProfile | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;

  if (typeof r.id !== 'string' || !r.id.trim()) return null;
  if (typeof r.name !== 'string' || !r.name.trim()) return null;

  const englishLevel: EnglishLevel =
    r.englishLevel === 1 || r.englishLevel === 2 || r.englishLevel === 3
      ? r.englishLevel
      : 1;

  const stars =
    typeof r.stars === 'number' && Number.isFinite(r.stars)
      ? Math.max(0, Math.floor(r.stars))
      : 0;

  const missionsCompleted =
    typeof r.missionsCompleted === 'number' &&
    Number.isFinite(r.missionsCompleted)
      ? Math.max(0, Math.floor(r.missionsCompleted))
      : 0;

  const reviewWords = Array.isArray(r.reviewWords)
    ? Array.from(
        new Set(
          r.reviewWords.filter(
            (w): w is string => typeof w === 'string' && w.trim().length > 0
          )
        )
      )
    : [];

  const knownIds = new Set(AVATAR_ITEMS.map((item) => item.id));
  const rawUnlocked = Array.isArray(r.unlockedItems)
    ? r.unlockedItems.filter(
        (id): id is string => typeof id === 'string' && knownIds.has(id)
      )
    : [];
  const unlockedItems = Array.from(new Set([...STARTER_ITEMS, ...rawUnlocked]));

  const rawAvatar =
    r.avatar && typeof r.avatar === 'object' && !Array.isArray(r.avatar)
      ? (r.avatar as Record<string, unknown>)
      : {};

  const characterPreset: AvatarConfig['characterPreset'] =
    typeof rawAvatar.characterPreset === 'string' &&
    CHARACTER_PRESET_SET.has(rawAvatar.characterPreset)
      ? (rawAvatar.characterPreset as AvatarConfig['characterPreset'])
      : 'custom';

  const hairStyle: AvatarConfig['hairStyle'] =
    typeof rawAvatar.hairStyle === 'string' &&
    HAIR_STYLE_SET.has(rawAvatar.hairStyle)
      ? (rawAvatar.hairStyle as AvatarConfig['hairStyle'])
      : DEFAULT_AVATAR.hairStyle;

  const avatar: AvatarConfig = {
    characterPreset,
    skinColor:
      typeof rawAvatar.skinColor === 'string' && rawAvatar.skinColor.trim()
        ? rawAvatar.skinColor
        : DEFAULT_AVATAR.skinColor,
    hairStyle,
    hairColor:
      typeof rawAvatar.hairColor === 'string' && rawAvatar.hairColor.trim()
        ? rawAvatar.hairColor
        : DEFAULT_AVATAR.hairColor,
    outfit: isValidSlotItem('outfit', rawAvatar.outfit)
      ? rawAvatar.outfit
      : DEFAULT_AVATAR.outfit,
    hat: isValidSlotItem('hat', rawAvatar.hat)
      ? rawAvatar.hat
      : DEFAULT_AVATAR.hat,
    accessory: isValidSlotItem('accessory', rawAvatar.accessory)
      ? rawAvatar.accessory
      : DEFAULT_AVATAR.accessory,
    pet: isValidSlotItem('pet', rawAvatar.pet)
      ? rawAvatar.pet
      : DEFAULT_AVATAR.pet,
  };

  return {
    id: r.id.trim(),
    name: r.name.trim().slice(0, 24),
    englishLevel,
    avatar,
    unlockedItems,
    stars,
    reviewWords,
    wordStats: normalizeWordStats(r.wordStats, reviewWords),
    missionsCompleted,
  };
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
      const starterKoniczynka = createStarterKoniczynka();
      const starterKotek = createStarterKotek();
      saveProfiles([starterLili, starterLaura, starterKoniczynka, starterKotek]);
      try {
        window.localStorage.setItem(SEEDED_LAURA_KEY, '1');
        window.localStorage.setItem(SEEDED_KONICZYNKA_KEY, '1');
        window.localStorage.setItem(SEEDED_KOTEK_KEY, '1');
      } catch {
        // Ignoruj błędy zapisu flagi migracji
      }
      return [starterLili, starterLaura, starterKoniczynka, starterKotek];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const normalized: PlayerProfile[] = parsed
      .map((p) => normalizeProfile(p))
      .filter((p): p is PlayerProfile => p !== null);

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

    let seededKoniczynka = false;
    try {
      seededKoniczynka = window.localStorage.getItem(SEEDED_KONICZYNKA_KEY) === '1';
    } catch {
      seededKoniczynka = true;
    }

    if (!seededKoniczynka) {
      const hasKoniczynka = normalized.some(
        (p) =>
          p.id === 'starter_koniczynka' ||
          p.avatar.characterPreset === 'koniczynka'
      );
      if (!hasKoniczynka) {
        normalized.push(createStarterKoniczynka());
        saveProfiles(normalized);
      }
      try {
        window.localStorage.setItem(SEEDED_KONICZYNKA_KEY, '1');
      } catch {
        // Ignoruj błędy zapisu flagi migracji
      }
    }

    let seededKotek = false;
    try {
      seededKotek = window.localStorage.getItem(SEEDED_KOTEK_KEY) === '1';
    } catch {
      seededKotek = true;
    }

    if (!seededKotek) {
      const hasKotek = normalized.some(
        (p) =>
          p.id === 'starter_kotek' || p.avatar.characterPreset === 'kotek'
      );
      if (!hasKotek) {
        normalized.push(createStarterKotek());
        saveProfiles(normalized);
      }
      try {
        window.localStorage.setItem(SEEDED_KOTEK_KEY, '1');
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

export interface AppSettings {
  selectedIds: string[];
  physicsLevel: PhysicsLevel;
  muted: boolean;
}

export function isSameTeamSet(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id) => b.includes(id));
}

export function hasActiveBoardProgress(session: BoardSessionState | null): boolean {
  if (!session) return false;
  if (session.turnNumber > 1) return true;
  if (session.mushrooms.length > 0) return true;
  if (Object.values(session.playerPositions).some((pos) => Boolean(pos) && pos !== 'camp')) {
    return true;
  }
  return Object.values(session.nodeProgress).some(
    (prog) => prog.visits > 0 || prog.keyCollected || prog.stars > 0
  );
}

export function loadAppSettings(validProfileIds: string[]): AppSettings {
  const validSet = new Set(validProfileIds);
  let selectedIds: string[] = [];
  let physicsLevel: PhysicsLevel = 1;
  let muted = false;

  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppSettings>;
        if (Array.isArray(parsed.selectedIds)) {
          selectedIds = Array.from(
            new Set(
              parsed.selectedIds.filter(
                (id): id is string => typeof id === 'string' && validSet.has(id)
              )
            )
          ).slice(0, 4);
        }
        if (
          parsed.physicsLevel === 1 ||
          parsed.physicsLevel === 2 ||
          parsed.physicsLevel === 3
        ) {
          physicsLevel = parsed.physicsLevel;
        }
        if (typeof parsed.muted === 'boolean') {
          muted = parsed.muted;
        }
      }
    } catch {
      // Ignoruj błędne ustawienia w localStorage
    }
  }

  if (selectedIds.length === 0) {
    const savedBoard = loadBoardSession();
    if (
      savedBoard &&
      savedBoard.teamIds.length > 0 &&
      savedBoard.teamIds.every((id) => validSet.has(id))
    ) {
      selectedIds = savedBoard.teamIds.slice(0, 4);
    } else if (validProfileIds.length > 0) {
      selectedIds = [validProfileIds[0]];
    }
  }

  return { selectedIds, physicsLevel, muted };
}

export function saveAppSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignoruj błędy zapisu (np. tryb prywatny z pełnym storage)
  }
}

export interface ProfilesBackupPayload {
  app: 'druzyna_slow';
  version: 1;
  exportedAt: string;
  profiles: PlayerProfile[];
}

export function exportProfilesBackup(profiles: PlayerProfile[]): string {
  const payload: ProfilesBackupPayload = {
    app: 'druzyna_slow',
    version: 1,
    exportedAt: new Date().toISOString(),
    profiles,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseProfilesBackup(
  rawJson: string
):
  | { ok: true; profiles: PlayerProfile[]; exportedAt?: string }
  | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'Wybrany plik nie jest poprawnym plikiem JSON.',
    };
  }

  let rawList: unknown;
  let exportedAt: string | undefined;

  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (obj.app !== undefined && obj.app !== 'druzyna_slow') {
      return {
        ok: false,
        error: 'Ten plik nie jest kopią zapasową z gry Drużyna Słów.',
      };
    }
    if (!Array.isArray(obj.profiles)) {
      return {
        ok: false,
        error: 'Plik kopii nie zawiera listy profili bohaterów.',
      };
    }
    rawList = obj.profiles;
    if (typeof obj.exportedAt === 'string') {
      exportedAt = obj.exportedAt;
    }
  } else {
    return {
      ok: false,
      error: 'Nieprawidłowy format pliku kopii zapasowej.',
    };
  }

  const normalizedMap = new Map<string, PlayerProfile>();
  for (const item of rawList as unknown[]) {
    const profile = normalizeProfile(item);
    if (profile) {
      normalizedMap.set(profile.id, profile);
    }
  }

  const profiles = Array.from(normalizedMap.values());
  if (profiles.length === 0) {
    return {
      ok: false,
      error: 'W wybranym pliku nie znaleziono żadnych poprawnych profili bohaterów.',
    };
  }

  return { ok: true, profiles, exportedAt };
}

function mergeWordStats(
  a: Record<string, WordMasteryStat>,
  b: Record<string, WordMasteryStat>
): Record<string, WordMasteryStat> {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const merged: Record<string, WordMasteryStat> = {};

  for (const key of keys) {
    const s1 = a[key];
    const s2 = b[key];
    if (s1 && !s2) {
      merged[key] = { ...s1 };
    } else if (!s1 && s2) {
      merged[key] = { ...s2 };
    } else if (s1 && s2) {
      const seen = Math.max(s1.seen, s2.seen);
      const correct = Math.min(seen, Math.max(s1.correct, s2.correct));
      const firstTryCorrect = Math.min(
        seen,
        Math.max(s1.firstTryCorrect ?? s1.correct, s2.firstTryCorrect ?? s2.correct)
      );
      merged[key] = {
        wordId: s1.wordId || s2.wordId || key,
        seen,
        correct,
        firstTryCorrect,
        mistakes: Math.max(s1.mistakes, s2.mistakes),
        spellingMistakes: Math.max(s1.spellingMistakes, s2.spellingMistakes),
        streak: Math.max(s1.streak, s2.streak),
        mastery: Math.max(s1.mastery, s2.mastery),
        lastSeenAt: Math.max(s1.lastSeenAt, s2.lastSeenAt),
      };
    }
  }

  return merged;
}

function getLatestActivityAt(profile: PlayerProfile): number {
  let maxAt = 0;
  for (const stat of Object.values(profile.wordStats)) {
    if (stat.lastSeenAt > maxAt) maxAt = stat.lastSeenAt;
  }
  return maxAt;
}

export function mergeImportedProfiles(
  existing: PlayerProfile[],
  incoming: PlayerProfile[],
  mode: 'merge' | 'replace'
): PlayerProfile[] {
  if (mode === 'replace') {
    const unique = new Map<string, PlayerProfile>();
    for (const p of incoming) {
      const normalized = normalizeProfile(p);
      if (normalized) {
        unique.set(normalized.id, normalized);
      }
    }
    return Array.from(unique.values());
  }

  const byId = new Map<string, PlayerProfile>();
  const order: string[] = [];

  for (const p of existing) {
    const normalized = normalizeProfile(p) ?? p;
    byId.set(normalized.id, normalized);
    order.push(normalized.id);
  }

  for (const rawInc of incoming) {
    const inc = normalizeProfile(rawInc) ?? rawInc;
    const cur = byId.get(inc.id);
    if (!cur) {
      byId.set(inc.id, inc);
      order.push(inc.id);
    } else {
      const preferIncomingAvatar =
        getLatestActivityAt(inc) > getLatestActivityAt(cur) ||
        inc.stars > cur.stars ||
        inc.missionsCompleted > cur.missionsCompleted;
      const chosenAvatar = preferIncomingAvatar
        ? { ...inc.avatar }
        : { ...cur.avatar };

      byId.set(inc.id, {
        ...cur,
        name: preferIncomingAvatar ? inc.name : cur.name,
        englishLevel: Math.max(cur.englishLevel, inc.englishLevel) as EnglishLevel,
        avatar: chosenAvatar,
        unlockedItems: Array.from(
          new Set([...STARTER_ITEMS, ...cur.unlockedItems, ...inc.unlockedItems])
        ),
        stars: Math.max(cur.stars, inc.stars),
        missionsCompleted: Math.max(cur.missionsCompleted, inc.missionsCompleted),
        reviewWords: Array.from(
          new Set([...cur.reviewWords, ...inc.reviewWords])
        ),
        wordStats: mergeWordStats(cur.wordStats, inc.wordStats),
      });
    }
  }

  return order
    .map((id) => byId.get(id))
    .filter((p): p is PlayerProfile => Boolean(p));
}
