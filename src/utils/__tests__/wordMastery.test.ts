import { describe, expect, it } from 'vitest';
import { PlayerProfile, WordItem, WordMasteryStat } from '../../types/game';
import {
  classifyWordBucket,
  getPlayerDictionarySummary,
  recordWordAttempt,
  selectAdaptiveWords,
} from '../wordMastery';

function makeProfile(stats: Record<string, WordMasteryStat> = {}): PlayerProfile {
  return {
    id: 'test_player',
    name: 'Tester',
    englishLevel: 2,
    avatar: {
      skinColor: '#fde68a',
      hairStyle: 'short',
      hairColor: '#78350f',
      outfit: 'outfit_green',
      hat: 'hat_none',
      accessory: 'acc_none',
      pet: 'pet_none',
    },
    unlockedItems: [],
    stars: 0,
    reviewWords: [],
    wordStats: stats,
    missionsCompleted: 0,
  };
}

function makeSeededRng(seed = 123456): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makePool(): WordItem[] {
  const out: WordItem[] = [];
  for (let lvl = 1 as 1 | 2 | 3; lvl <= 3; lvl = (lvl + 1) as 1 | 2 | 3) {
    for (let i = 0; i < 8; i++) {
      out.push({
        id: `w_l${lvl}_${i}`,
        en: `word${lvl}${i}`,
        pl: `slowo${lvl}${i}`,
        emoji: '⭐',
        category: 'animals',
        level: lvl,
      });
    }
  }
  return out;
}

describe('wordMastery', () => {
  it('klasyfikuje słowo po błędzie przed pierwszym ukończeniem jako weak', () => {
    expect(classifyWordBucket(undefined)).toBe('new');
    expect(
      classifyWordBucket({
        wordId: 'x',
        seen: 0,
        correct: 0,
        firstTryCorrect: 0,
        mistakes: 1,
        spellingMistakes: 0,
        streak: 0,
        mastery: 27,
        lastSeenAt: 1,
      })
    ).toBe('weak');
    expect(
      classifyWordBucket({
        wordId: 'y',
        seen: 2,
        correct: 2,
        firstTryCorrect: 2,
        mistakes: 0,
        spellingMistakes: 0,
        streak: 2,
        mastery: 78,
        lastSeenAt: 1,
      })
    ).toBe('mastered');
  });

  it('uczciwie liczy seen, correct i firstTryCorrect przy błędach i poprawce (P2-03)', () => {
    // Nowe słówko: 2 błędy + dokończenie po błędzie => Bez błędu: 0/1, Błędy: 2
    let p = makeProfile();
    p = recordWordAttempt(p, 'ani_cat', { outcome: 'mistake' });
    p = recordWordAttempt(p, 'ani_cat', { outcome: 'mistake' });
    p = recordWordAttempt(p, 'ani_cat', { outcome: 'correct_after_mistake' });

    const catStat = p.wordStats.ani_cat;
    expect(catStat.seen).toBe(1);
    expect(catStat.correct).toBe(0);
    expect(catStat.firstTryCorrect).toBe(0);
    expect(catStat.mistakes).toBe(2);
    expect(classifyWordBucket(catStat)).toBe('weak');

    // Słówko wcześniej widziane 2/2: 3 błędy + dokończenie => Bez błędu: 2/3, Błędy: 3
    p = recordWordAttempt(p, 'ani_dog', { outcome: 'correct_first_try' });
    p = recordWordAttempt(p, 'ani_dog', { outcome: 'correct_first_try' });
    expect(p.wordStats.ani_dog.seen).toBe(2);
    expect(p.wordStats.ani_dog.firstTryCorrect).toBe(2);
    expect(classifyWordBucket(p.wordStats.ani_dog)).toBe('mastered');

    p = recordWordAttempt(p, 'ani_dog', { outcome: 'mistake', isSpelling: true });
    p = recordWordAttempt(p, 'ani_dog', { outcome: 'mistake', isSpelling: true });
    p = recordWordAttempt(p, 'ani_dog', { outcome: 'mistake', isSpelling: true });
    p = recordWordAttempt(p, 'ani_dog', { outcome: 'correct_after_mistake', isSpelling: true });

    const dogStat = p.wordStats.ani_dog;
    expect(dogStat.seen).toBe(3);
    expect(dogStat.correct).toBe(2);
    expect(dogStat.firstTryCorrect).toBe(2);
    expect(dogStat.mistakes).toBe(3);
    expect(dogStat.spellingMistakes).toBe(3);
  });

  it('zwraca dokładnie count unikalnych słów i szanuje excludeIds dla count = 1..6', () => {
    const pool = makePool();
    const exclude = new Set(['w_l1_0', 'w_l3_0']);
    for (let count = 1; count <= 6; count++) {
      const picked = selectAdaptiveWords(pool, {}, count, exclude, {
        preferredLevel: 2,
        rng: makeSeededRng(100 + count),
      });
      expect(picked).toHaveLength(count);
      const ids = picked.map((x) => x.word.id);
      expect(new Set(ids).size).toBe(count);
      for (const id of ids) {
        expect(exclude.has(id)).toBe(false);
      }
    }
  });

  it('odblokowuje nowe słówka także przy count = 3 w proporcji zbliżonej do 60/20/20 (P2-02)', () => {
    const pool = makePool();
    const stats: Record<string, WordMasteryStat> = {};
    // 8 mastered, 8 weak, 8 new
    for (let i = 0; i < 8; i++) {
      stats[`w_l1_${i}`] = {
        wordId: `w_l1_${i}`,
        seen: 3,
        correct: 3,
        firstTryCorrect: 3,
        mistakes: 0,
        spellingMistakes: 0,
        streak: 3,
        mastery: 85,
        lastSeenAt: 1000 + i,
      };
      stats[`w_l2_${i}`] = {
        wordId: `w_l2_${i}`,
        seen: 2,
        correct: 0,
        firstTryCorrect: 0,
        mistakes: 2,
        spellingMistakes: 0,
        streak: 0,
        mastery: 30,
        lastSeenAt: 1000 + i,
      };
    }

    const rng = makeSeededRng(42);
    const counts = { mastered: 0, weak: 0, new: 0 };
    let batchesWithNew = 0;

    for (let run = 0; run < 400; run++) {
      const picked = selectAdaptiveWords(pool, stats, 3, new Set(), {
        preferredLevel: 3,
        rng,
      });
      expect(picked).toHaveLength(3);
      let hasNew = false;
      for (const item of picked) {
        counts[item.bucket]++;
        if (item.bucket === 'new') hasNew = true;
      }
      if (hasNew) batchesWithNew++;
    }

    const total = counts.mastered + counts.weak + counts.new;
    expect(batchesWithNew / 400).toBeGreaterThan(0.5);
    expect(counts.mastered / total).toBeGreaterThan(0.5);
    expect(counts.mastered / total).toBeLessThan(0.7);
    expect(counts.weak / total).toBeGreaterThan(0.14);
    expect(counts.new / total).toBeGreaterThan(0.14);
  });

  it('na wyższym poziomie preferredLevel preferuje nowe słówka z docelowego poziomu', () => {
    const pool = makePool();
    const pickedLv3 = selectAdaptiveWords(pool, {}, 10, new Set(), {
      preferredLevel: 3,
      rng: makeSeededRng(7),
    });
    const lv3Count = pickedLv3.filter((x) => x.word.level === 3).length;
    expect(lv3Count).toBe(7);

    const lv2OnlyPool = pool.filter((w) => w.level <= 2);
    const pickedLv2 = selectAdaptiveWords(lv2OnlyPool, {}, 10, new Set(), {
      preferredLevel: 2,
      rng: makeSeededRng(9),
    });
    const lv2Count = pickedLv2.filter((x) => x.word.level === 2).length;
    expect(lv2Count).toBe(7);
  });

  it('poprawnie podsumowuje słowniczek gracza', () => {
    const pool = makePool().slice(0, 6);
    const stats: Record<string, WordMasteryStat> = {
      [pool[0].id]: {
        wordId: pool[0].id,
        seen: 2,
        correct: 2,
        firstTryCorrect: 2,
        mistakes: 0,
        spellingMistakes: 0,
        streak: 2,
        mastery: 80,
        lastSeenAt: 1,
      },
      [pool[1].id]: {
        wordId: pool[1].id,
        seen: 0,
        correct: 0,
        firstTryCorrect: 0,
        mistakes: 1,
        spellingMistakes: 0,
        streak: 0,
        mastery: 27,
        lastSeenAt: 2,
      },
    };
    expect(getPlayerDictionarySummary(stats, pool)).toEqual({
      masteredCount: 1,
      weakCount: 1,
      newCount: 4,
      usedCount: 2,
      totalCount: 6,
    });
  });
});
