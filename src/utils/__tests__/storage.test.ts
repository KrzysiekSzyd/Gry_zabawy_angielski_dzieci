import { beforeEach, describe, expect, it } from 'vitest';
import { BoardSessionState, PlayerProfile } from '../../types/game';
import {
  clearBoardSession,
  exportProfilesBackup,
  hasActiveBoardProgress,
  isSameTeamSet,
  loadAppSettings,
  loadBoardSession,
  loadProfiles,
  mergeImportedProfiles,
  parseProfilesBackup,
  saveAppSettings,
  saveBoardSession,
  saveProfiles,
} from '../storage';

function installMemoryWindowStorage(): Map<string, string> {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };

  Object.defineProperty(globalThis, 'window', {
    value: { localStorage: mockLocalStorage },
    configurable: true,
    writable: true,
  });
  return store;
}

describe('storage', () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = installMemoryWindowStorage();
  });

  it('tworzy profile startowe Lili, Laury, Koniczynki i Kotka przy pierwszym uruchomieniu', () => {
    const profiles = loadProfiles();
    expect(profiles).toHaveLength(4);
    expect(profiles.map((p) => p.id)).toEqual([
      'starter_lili',
      'starter_laura',
      'starter_koniczynka',
      'starter_kotek',
    ]);
    expect(store.get('druzyna_slow_seeded_laura_v1')).toBe('1');
    expect(store.get('druzyna_slow_seeded_koniczynka_v1')).toBe('1');
    expect(store.get('druzyna_slow_seeded_kotek_v1')).toBe('1');
  });

  it('migruje stare reviewWords do wordStats oraz przycina legacy correct <= seen', () => {
    const legacyProfiles = [
      {
        id: 'legacy_1',
        name: 'Ala',
        englishLevel: 2,
        avatar: {
          skinColor: '#fde68a',
          hairStyle: 'long',
          hairColor: '#78350f',
          outfit: 'outfit_green',
          hat: 'hat_none',
          accessory: 'acc_none',
          pet: 'pet_none',
        },
        unlockedItems: [],
        stars: 10,
        reviewWords: ['ani_cat'],
        wordStats: {
          ani_dog: {
            wordId: 'ani_dog',
            seen: 2,
            correct: 5,
            mistakes: 1,
            spellingMistakes: 0,
            streak: 1,
            mastery: 65,
            lastSeenAt: 1000,
          },
        },
        missionsCompleted: 1,
      },
    ];
    saveProfiles(legacyProfiles as unknown as PlayerProfile[]);
    store.set('druzyna_slow_seeded_laura_v1', '1');
    store.set('druzyna_slow_seeded_koniczynka_v1', '1');
    store.set('druzyna_slow_seeded_kotek_v1', '1');

    const loaded = loadProfiles();
    expect(loaded[0].wordStats.ani_cat).toMatchObject({
      wordId: 'ani_cat',
      seen: 1,
      correct: 0,
      firstTryCorrect: 0,
      mistakes: 1,
      mastery: 30,
    });
    expect(loaded[0].wordStats.ani_dog.correct).toBe(2);
    expect(loaded[0].wordStats.ani_dog.firstTryCorrect).toBe(2);
  });

  it('zapisuje i odczytuje ustawienia aplikacji z odfiltrowaniem usuniętych profili', () => {
    saveAppSettings({
      selectedIds: ['starter_laura', 'deleted_id', 'starter_lili'],
      physicsLevel: 3,
      muted: true,
    });

    const loaded = loadAppSettings(['starter_lili', 'starter_laura']);
    expect(loaded).toEqual({
      selectedIds: ['starter_laura', 'starter_lili'],
      physicsLevel: 3,
      muted: true,
    });
  });

  it('porównuje skład drużyny niezależnie od kolejności i wykrywa aktywny postęp planszy', () => {
    expect(isSameTeamSet(['lili', 'laura'], ['laura', 'lili'])).toBe(true);
    expect(isSameTeamSet(['lili', 'laura'], ['lili'])).toBe(false);
    expect(isSameTeamSet(['lili', 'laura'], ['lili', 'ala'])).toBe(false);

    const freshBoard: BoardSessionState = {
      teamIds: ['starter_lili', 'starter_laura'],
      activeTurnIndex: 0,
      energyLeft: 3,
      maxEnergy: 3,
      turnNumber: 1,
      plantedMushroomThisTurn: false,
      playerPositions: { starter_lili: 'camp', starter_laura: 'camp' },
      nodeProgress: { camp: { stars: 0, visits: 0, keyCollected: false } },
      mushrooms: [],
    };
    expect(hasActiveBoardProgress(freshBoard)).toBe(false);

    const movedBoard: BoardSessionState = {
      ...freshBoard,
      playerPositions: { starter_lili: 'river_bend', starter_laura: 'camp' },
    };
    expect(hasActiveBoardProgress(movedBoard)).toBe(true);

    saveBoardSession(movedBoard);
    expect(loadBoardSession()?.playerPositions.starter_lili).toBe('river_bend');
    clearBoardSession();
    expect(loadBoardSession()).toBeNull();
  });

  it('eksportuje i parsuje kopię zapasową profili oraz odrzuca błędne pliki', () => {
    const sample = loadProfiles();
    sample[0].stars = 18;
    sample[0].unlockedItems.push('hat_wizard');

    const json = exportProfilesBackup(sample);
    const parsed = parseProfilesBackup(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.profiles).toHaveLength(4);
      expect(parsed.profiles[0].stars).toBe(18);
      expect(parsed.profiles[0].unlockedItems).toContain('hat_wizard');
    }

    // Obsługa surowej tablicy profili bez wrappera
    const rawArrayParsed = parseProfilesBackup(JSON.stringify([sample[0]]));
    expect(rawArrayParsed.ok).toBe(true);

    // Błędy walidacji
    expect(parseProfilesBackup('{zły json')).toMatchObject({ ok: false });
    expect(
      parseProfilesBackup(JSON.stringify({ app: 'inna_gra', profiles: sample }))
    ).toMatchObject({ ok: false });
    expect(
      parseProfilesBackup(JSON.stringify({ app: 'druzyna_slow', profiles: [] }))
    ).toMatchObject({ ok: false });
  });

  it('łączy profile w trybie merge zachowując najwyższe statystyki i unię przedmiotów oraz zastępuje w trybie replace', () => {
    const existing = loadProfiles();
    existing[0] = {
      ...existing[0],
      stars: 12,
      missionsCompleted: 2,
      englishLevel: 2,
      unlockedItems: [...existing[0].unlockedItems, 'hat_crown'],
      reviewWords: ['ani_cat'],
      wordStats: {
        ani_cat: {
          wordId: 'ani_cat',
          seen: 4,
          correct: 3,
          firstTryCorrect: 2,
          mistakes: 1,
          spellingMistakes: 0,
          streak: 2,
          mastery: 75,
          lastSeenAt: 1000,
        },
      },
    };

    const incoming: PlayerProfile[] = [
      {
        ...existing[0],
        stars: 25,
        missionsCompleted: 1,
        englishLevel: 3,
        unlockedItems: ['outfit_rainbow'],
        reviewWords: ['ani_dog'],
        wordStats: {
          ani_cat: {
            wordId: 'ani_cat',
            seen: 5,
            correct: 2,
            firstTryCorrect: 2,
            mistakes: 2,
            spellingMistakes: 1,
            streak: 3,
            mastery: 90,
            lastSeenAt: 2000,
          },
        },
      },
      {
        ...existing[1],
        id: 'imported_kacper',
        name: 'Kacper',
        stars: 7,
      },
    ];

    const merged = mergeImportedProfiles(existing, incoming, 'merge');
    expect(merged.map((p) => p.id)).toEqual([
      'starter_lili',
      'starter_laura',
      'starter_koniczynka',
      'starter_kotek',
      'imported_kacper',
    ]);
    const lili = merged[0];
    expect(lili.stars).toBe(25);
    expect(lili.missionsCompleted).toBe(2);
    expect(lili.englishLevel).toBe(3);
    expect(lili.unlockedItems).toContain('hat_crown');
    expect(lili.unlockedItems).toContain('outfit_rainbow');
    expect(lili.reviewWords).toEqual(expect.arrayContaining(['ani_cat', 'ani_dog']));
    expect(lili.wordStats.ani_cat.seen).toBe(5);
    expect(lili.wordStats.ani_cat.correct).toBe(3);
    expect(lili.wordStats.ani_cat.mastery).toBe(90);

    const replaced = mergeImportedProfiles(existing, incoming, 'replace');
    expect(replaced.map((p) => p.id)).toEqual(['starter_lili', 'imported_kacper']);
  });
});
