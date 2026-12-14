import { describe, expect, it } from 'vitest';
import { AVATAR_ITEMS } from '../avatarItems';
import {
  ALL_DICTIONARY_WORDS,
  CAR_PARTS_POOL,
  CATEGORY_LABELS_PL,
  SENTENCE_QUESTIONS_POOL,
  VOCABULARY_POOL,
  generateCarPartQuestions,
  generateFuelQuestions,
  generateLocationChallengeQuestions,
  generateSpiderWebQuestions,
  generateWebRescueQuestions,
  getMiniGameDistractors,
  selectMiniGameWords,
} from '../vocabulary';

describe('vocabulary integrity (P1-06, P2-01, P2-02)', () => {
  it('ma unikalne ID i w 100% unikalne emoji w całej bazie ALL_DICTIONARY_WORDS', () => {
    expect(ALL_DICTIONARY_WORDS.length).toBeGreaterThanOrEqual(174);
    const idSet = new Set(ALL_DICTIONARY_WORDS.map((w) => w.id));
    expect(idSet.size).toBe(ALL_DICTIONARY_WORDS.length);

    const seenEmojis = new Map<string, string>();
    const duplicates: string[] = [];
    for (const word of ALL_DICTIONARY_WORDS) {
      if (seenEmojis.has(word.emoji)) {
        duplicates.push(`${word.emoji}: ${seenEmojis.get(word.emoji)} vs ${word.id}`);
      } else {
        seenEmojis.set(word.emoji, word.id);
      }
      expect(CATEGORY_LABELS_PL[word.category]).toBeDefined();
    }
    expect(duplicates).toEqual([]);
  });

  it('naprawia kolizje i spójność ikon ubrań/mebli/przyrody oraz rozbudowuje Poziom 3 i przyimki', () => {
    const byId = new Map(ALL_DICTIONARY_WORDS.map((w) => [w.id, w]));
    const capAvatar = AVATAR_ITEMS.find((i) => i.id === 'hat_cap');
    expect(capAvatar).toBeDefined();
    expect(byId.get('clo_cap')?.emoji).toBe(capAvatar?.emoji);
    expect(byId.get('clo_hat')?.emoji).not.toBe(byId.get('clo_cap')?.emoji);
    expect(byId.get('hou_chair')?.emoji).toBe('🪑');
    expect(byId.get('hou_table')?.emoji).not.toBe('🪑');
    expect(byId.get('nat_river')?.emoji).not.toBe(byId.get('nat_lake')?.emoji);
    expect(byId.get('clo_coat')?.emoji).not.toBe(byId.get('clo_jacket')?.emoji);
    expect(byId.get('wea_sunny')?.emoji).not.toBe(byId.get('nat_sun')?.emoji);
    expect(byId.get('act_draw')?.emoji).not.toBe(byId.get('sch_crayon')?.emoji);

    const level3Words = VOCABULARY_POOL.filter((w) => w.level === 3);
    expect(level3Words.length).toBeGreaterThanOrEqual(40);

    const prepositions = VOCABULARY_POOL.filter((w) => w.category === 'prepositions');
    expect(prepositions).toHaveLength(5);
    expect(prepositions.every((p) => p.showPolishInSpelling === true)).toBe(true);
  });

  it('każde zdanie w SENTENCE_QUESTIONS_POOL ma spójne wordId === answer i 3 unikalne dystraktory', () => {
    expect(SENTENCE_QUESTIONS_POOL.length).toBeGreaterThanOrEqual(36);
    const wordById = new Map(ALL_DICTIONARY_WORDS.map((w) => [w.id, w]));
    const sentenceIds = new Set<string>();

    for (const s of SENTENCE_QUESTIONS_POOL) {
      expect(sentenceIds.has(s.id)).toBe(false);
      sentenceIds.add(s.id);

      const linkedWord = wordById.get(s.wordId);
      expect(linkedWord).toBeDefined();
      expect(linkedWord?.en.toLowerCase()).toBe(s.answer.toLowerCase());

      expect(s.distractors).toHaveLength(3);
      const uniqueDistractors = new Set(s.distractors.map((d) => d.toLowerCase()));
      expect(uniqueDistractors.size).toBe(3);
      expect(uniqueDistractors.has(s.answer.toLowerCase())).toBe(false);
    }
  });

  it('generatory pytań zapewniają unikalne emoji opcji, brak spoilera emoji i poprawną pisownię', () => {
    const byId = new Map(ALL_DICTIONARY_WORDS.map((w) => [w.id, w]));

    for (const level of [1, 2, 3] as const) {
      for (let run = 0; run < 6; run++) {
        const webQuestions = generateSpiderWebQuestions(level, [], 5, {});
        expect(webQuestions).toHaveLength(5);

        for (const q of webQuestions) {
          if (q.type === 'choice') {
            expect(q.emoji).toBe('🔊');
            expect(q.options).toHaveLength(4);
            const emojis = q.options!.map((o) => o.emoji);
            expect(new Set(emojis).size).toBe(emojis.length);
          }
          if (q.type === 'spelling') {
            const srcWord = byId.get(q.wordId);
            expect(srcWord).toBeDefined();
            expect(/[\s-]/.test(srcWord!.en)).toBe(false);
            expect(q.expectedAnswer).toBe(srcWord!.en.toLowerCase().replace(/[^a-z]/g, ''));
            expect(q.showPolishInSpelling).toBe(srcWord!.showPolishInSpelling);
          }
        }

        const castleQuestions = generateLocationChallengeQuestions('castle', level, [], {}, 3);
        expect(castleQuestions).toHaveLength(3);
        expect(new Set(castleQuestions.map((q) => q.type))).toEqual(
          new Set(['choice', 'sentence', 'spelling'])
        );

        const fuelQuestions = generateFuelQuestions(level, [], 4, {});
        expect(fuelQuestions).toHaveLength(4);
        for (const fq of fuelQuestions) {
          const emojis = fq.options.map((o) => o.emoji);
          expect(new Set(emojis).size).toBe(emojis.length);
        }

        const rescueQuestions = generateWebRescueQuestions(level, [], 5, {});
        expect(rescueQuestions).toHaveLength(5);
        for (const rq of rescueQuestions) {
          const emojis = rq.options.map((o) => o.emoji);
          expect(new Set(emojis).size).toBe(emojis.length);
        }
      }

      const carQuestions = generateCarPartQuestions(level, Math.min(5, CAR_PARTS_POOL.length));
      for (const cq of carQuestions) {
        const emojis = cq.options.map((o) => o.emoji);
        expect(new Set(emojis).size).toBe(emojis.length);
      }
    }
  });

  it('wyklucza clo_boots z mini-gry Łowienie Rybek i deduplikuje emoji dystraktorów', () => {
    const bootsWord = VOCABULARY_POOL.find((w) => w.id === 'clo_boots')!;
    const targetWord = VOCABULARY_POOL.find((w) => w.id === 'ani_cat')!;
    const exclude = new Set(['clo_boots']);

    for (let i = 0; i < 15; i++) {
      const picked = selectMiniGameWords(2, {}, 5, ['clothes', 'animals'], exclude);
      expect(picked.some((w) => w.id === 'clo_boots')).toBe(false);

      const distractors = getMiniGameDistractors(targetWord, 2, 3, exclude);
      expect(distractors).toHaveLength(3);
      expect(distractors.some((w) => w.id === 'clo_boots')).toBe(false);
      expect(distractors.some((w) => w.emoji === bootsWord.emoji)).toBe(false);
      const allEmojis = [targetWord.emoji, ...distractors.map((d) => d.emoji)];
      expect(new Set(allEmojis).size).toBe(4);
    }
  });

  it('generateFuelQuestions preferuje wskazane kategorie tematyczne Mostu i zachowuje unikalne emoji', () => {
    const preferred = ['numbers', 'house', 'car_parts', 'school', 'nature'] as const;
    const byId = new Map(VOCABULARY_POOL.map((w) => [w.id, w]));

    for (const level of [1, 2, 3] as const) {
      const questions = generateFuelQuestions(level, [], 4, {}, [...preferred]);
      expect(questions).toHaveLength(4);
      for (const q of questions) {
        const pickedWord = byId.get(q.wordId);
        expect(pickedWord).toBeDefined();
        expect(preferred).toContain(pickedWord!.category);
        const emojis = q.options.map((o) => o.emoji);
        expect(new Set(emojis).size).toBe(4);
      }
    }
  });
});
