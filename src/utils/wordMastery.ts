import { EnglishLevel, PlayerProfile, WordItem, WordMasteryStat } from '../types/game';
import { shuffleArray as shuffleLocal } from './shuffle';

export type WordBucket = 'mastered' | 'weak' | 'new';

export interface SelectAdaptiveOptions {
  preferredLevel?: EnglishLevel;
  rng?: () => number;
}

export function classifyWordBucket(stat?: WordMasteryStat): WordBucket {
  if (!stat || (stat.seen === 0 && stat.mistakes === 0)) return 'new';
  if (stat.mastery >= 70) return 'mastered';
  return 'weak';
}

export function recordWordAttempt(
  profile: PlayerProfile,
  wordId: string,
  opts: {
    outcome: 'correct_first_try' | 'correct_after_mistake' | 'mistake';
    isSpelling?: boolean;
  }
): PlayerProfile {
  const prevStats = profile.wordStats || {};
  const prev: WordMasteryStat = prevStats[wordId] || {
    wordId,
    seen: 0,
    correct: 0,
    firstTryCorrect: 0,
    mistakes: 0,
    spellingMistakes: 0,
    streak: 0,
    mastery: 0,
    lastSeenAt: 0,
  };

  const prevFirstTry = prev.firstTryCorrect ?? prev.correct;
  const isBrandNew = prev.seen === 0 && prev.mistakes === 0;

  let nextStat: WordMasteryStat;
  const now = Date.now();

  if (opts.outcome === 'mistake') {
    const base = isBrandNew ? 45 : prev.mastery;
    const penalty = opts.isSpelling ? 28 : 18;
    nextStat = {
      ...prev,
      wordId,
      seen: prev.seen,
      correct: prev.correct,
      firstTryCorrect: prevFirstTry,
      mistakes: prev.mistakes + 1,
      spellingMistakes: prev.spellingMistakes + (opts.isSpelling ? 1 : 0),
      streak: 0,
      mastery: Math.max(5, base - penalty),
      lastSeenAt: now,
    };
  } else if (opts.outcome === 'correct_first_try') {
    const nextMastery = isBrandNew
      ? opts.isSpelling
        ? 72
        : 50
      : Math.min(100, prev.mastery + (opts.isSpelling ? 32 : 28));
    nextStat = {
      ...prev,
      wordId,
      seen: prev.seen + 1,
      correct: prev.correct + 1,
      firstTryCorrect: prevFirstTry + 1,
      streak: prev.streak + 1,
      mastery: nextMastery,
      lastSeenAt: now,
    };
  } else {
    // correct_after_mistake: utrwala w słabszych, nie nabija fałszywego `correct`
    nextStat = {
      ...prev,
      wordId,
      seen: prev.seen + 1,
      correct: prev.correct,
      firstTryCorrect: prevFirstTry,
      streak: 0,
      mastery: isBrandNew ? 35 : Math.min(60, prev.mastery + 6),
      lastSeenAt: now,
    };
  }

  let nextReview = [...profile.reviewWords];
  if (nextStat.mastery < 65 && nextStat.mistakes > 0) {
    if (!nextReview.includes(wordId)) {
      nextReview.push(wordId);
    }
  } else if (nextStat.mastery >= 70 && nextStat.streak >= 1) {
    nextReview = nextReview.filter((id) => id !== wordId);
  }

  return {
    ...profile,
    reviewWords: nextReview,
    wordStats: {
      ...prevStats,
      [wordId]: nextStat,
    },
  };
}

/**
 * Wybiera słowa zgodnie z proporcją 60% bardzo dobrze znane / 20% słabsze / 20% nowe (lub słabsze).
 */
export function selectAdaptiveWords(
  candidates: WordItem[],
  wordStats: Record<string, WordMasteryStat> | undefined,
  count: number,
  excludeIds: Set<string> = new Set(),
  options: SelectAdaptiveOptions = {}
): { word: WordItem; bucket: WordBucket }[] {
  const rng = options.rng ?? Math.random;
  const statsMap = wordStats || {};
  const available = candidates.filter((w) => !excludeIds.has(w.id));
  const pool = available.length > 0 ? available : candidates;
  if (pool.length === 0 || count <= 0) return [];

  const mastered: WordItem[] = [];
  const weak: WordItem[] = [];
  const fresh: WordItem[] = [];

  for (const w of pool) {
    const bucket = classifyWordBucket(statsMap[w.id]);
    if (bucket === 'mastered') mastered.push(w);
    else if (bucket === 'weak') weak.push(w);
    else fresh.push(w);
  }

  // Sortowanie wewnętrzne z deterministyczną transformatą Schwartza (bez niestabilnych komparatorów)
  // 1) mastered: najdawniej widziane najpierw, żeby wszystkie znane słowa rotowały
  const masteredOrdered = mastered
    .map((word) => ({
      word,
      key: (statsMap[word.id]?.lastSeenAt || 0) + (rng() - 0.5) * 4000,
    }))
    .sort((a, b) => a.key - b.key)
    .map((entry) => entry.word);

  // 2) weak: najniższe opanowanie i najwięcej błędów pisowni na początek
  const weakOrdered = weak
    .map((word) => {
      const s = statsMap[word.id];
      const score = (s?.mastery ?? 50) - (s?.spellingMistakes ?? 0) * 14;
      return {
        word,
        key: score + (rng() - 0.5) * 14,
      };
    })
    .sort((a, b) => a.key - b.key)
    .map((entry) => entry.word);

  // 3) new: dla wyższego poziomu preferuj ~70% z docelowego poziomu + ~30% niższych
  let freshOrdered: WordItem[];
  if (options.preferredLevel && options.preferredLevel > 1) {
    const targetFresh = shuffleLocal(
      fresh.filter((w) => w.level === options.preferredLevel),
      rng
    );
    const otherFresh = shuffleLocal(
      fresh.filter((w) => w.level !== options.preferredLevel),
      rng
    );
    const pattern = [true, true, false, true, true, true, false, true, true, false];
    freshOrdered = [];
    let tIdx = 0;
    let oIdx = 0;
    let pIdx = 0;
    while (tIdx < targetFresh.length || oIdx < otherFresh.length) {
      const takeTarget = pattern[pIdx % pattern.length];
      pIdx++;
      if (takeTarget && tIdx < targetFresh.length) {
        freshOrdered.push(targetFresh[tIdx++]);
      } else if (!takeTarget && oIdx < otherFresh.length) {
        freshOrdered.push(otherFresh[oIdx++]);
      } else if (tIdx < targetFresh.length) {
        freshOrdered.push(targetFresh[tIdx++]);
      } else if (oIdx < otherFresh.length) {
        freshOrdered.push(otherFresh[oIdx++]);
      }
    }
  } else {
    freshOrdered = [
      ...shuffleLocal(fresh.filter((w) => w.level === 1), rng),
      ...shuffleLocal(fresh.filter((w) => w.level === 2), rng),
      ...shuffleLocal(fresh.filter((w) => w.level === 3), rng),
    ];
  }

  // Koszyk zapasowy słabszych: najpierw bez błędów w trakcie nauki albo najniższe mastery
  const weakForMasteredFallback = [...weakOrdered].sort((a, b) => {
    const sA = statsMap[a.id];
    const sB = statsMap[b.id];
    const errDiff = (sA?.mistakes ?? 0) - (sB?.mistakes ?? 0);
    if (errDiff !== 0 && (sA?.mistakes === 0 || sB?.mistakes === 0)) {
      return errDiff;
    }
    return (sB?.mastery ?? 0) - (sA?.mastery ?? 0);
  });

  const pickedIds = new Set<string>();
  const picked: { word: WordItem; bucket: WordBucket }[] = [];

  const takeOneFrom = (list: WordItem[], bucket: WordBucket): boolean => {
    const found = list.find((w) => !pickedIds.has(w.id));
    if (!found) return false;
    pickedIds.add(found.id);
    picked.push({ word: found, bucket });
    return true;
  };

  if (count === 1) {
    const roll = rng();
    if (roll < 0.6) {
      takeOneFrom(masteredOrdered, 'mastered') ||
        takeOneFrom(weakForMasteredFallback, 'weak') ||
        takeOneFrom(freshOrdered, 'new');
    } else if (roll < 0.8) {
      takeOneFrom(weakOrdered, 'weak') ||
        takeOneFrom(freshOrdered, 'new') ||
        takeOneFrom(masteredOrdered, 'mastered');
    } else {
      takeOneFrom(freshOrdered, 'new') ||
        takeOneFrom(weakOrdered, 'weak') ||
        takeOneFrom(masteredOrdered, 'mastered');
    }
    return picked;
  }

  let targetMastered = 0;
  let targetWeak = 0;
  let targetNew = 0;

  if (count === 2) {
    targetMastered = 1;
    const roll = rng();
    if (roll < 0.2) targetMastered = 2;
    else if (roll < 0.6) targetWeak = 1;
    else targetNew = 1;
  } else if (count === 3) {
    const roll = rng();
    if (roll < 0.4) {
      targetMastered = 2;
      targetWeak = 1;
      targetNew = 0;
    } else if (roll < 0.8) {
      targetMastered = 2;
      targetWeak = 0;
      targetNew = 1;
    } else {
      targetMastered = 1;
      targetWeak = 1;
      targetNew = 1;
    }
  } else {
    targetMastered = Math.round(count * 0.6);
    targetWeak = Math.max(1, Math.round(count * 0.2));
    targetNew = Math.max(0, count - targetMastered - targetWeak);
  }

  for (let i = 0; i < targetMastered && picked.length < count; i++) {
    takeOneFrom(masteredOrdered, 'mastered') ||
      takeOneFrom(weakForMasteredFallback, 'weak') ||
      takeOneFrom(freshOrdered, 'new');
  }

  for (let i = 0; i < targetWeak && picked.length < count; i++) {
    takeOneFrom(weakOrdered, 'weak') ||
      takeOneFrom(freshOrdered, 'new') ||
      takeOneFrom(masteredOrdered, 'mastered');
  }

  for (let i = 0; i < targetNew && picked.length < count; i++) {
    // 20% nowe lub te, które idą słabiej
    takeOneFrom(freshOrdered, 'new') ||
      takeOneFrom(weakOrdered, 'weak') ||
      takeOneFrom(masteredOrdered, 'mastered');
  }

  // Gdyby jeszcze brakowało do count
  let guard = 0;
  while (picked.length < count && picked.length < pool.length && guard < pool.length * 2) {
    guard++;
    const added =
      takeOneFrom(weakOrdered, 'weak') ||
      takeOneFrom(freshOrdered, 'new') ||
      takeOneFrom(masteredOrdered, 'mastered');
    if (!added) break;
  }

  return shuffleLocal(picked, rng);
}

export function getPlayerDictionarySummary(
  wordStats: Record<string, WordMasteryStat> | undefined,
  allWords: WordItem[]
): {
  masteredCount: number;
  weakCount: number;
  newCount: number;
  usedCount: number;
  totalCount: number;
} {
  const stats = wordStats || {};
  let masteredCount = 0;
  let weakCount = 0;
  let newCount = 0;

  for (const w of allWords) {
    const bucket = classifyWordBucket(stats[w.id]);
    if (bucket === 'mastered') masteredCount++;
    else if (bucket === 'weak') weakCount++;
    else newCount++;
  }

  return {
    masteredCount,
    weakCount,
    newCount,
    usedCount: masteredCount + weakCount,
    totalCount: allWords.length,
  };
}
