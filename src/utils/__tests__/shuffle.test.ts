import { describe, expect, it } from 'vitest';
import { shuffleArray } from '../shuffle';

describe('shuffleArray', () => {
  it('nie mutuje tablicy wejściowej i zachowuje wszystkie elementy', () => {
    const input = [1, 2, 2, 3, 4, 5];
    const snapshot = [...input];

    const shuffled = shuffleArray(input);

    expect(input).toEqual(snapshot);
    expect(shuffled).not.toBe(input);
    expect(shuffled).toHaveLength(input.length);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(
      [...input].sort((a, b) => a - b)
    );
  });

  it('obsługuje pustą i jednoelementową tablicę', () => {
    expect(shuffleArray([])).toEqual([]);
    expect(shuffleArray(['cat'])).toEqual(['cat']);
  });

  it('działa deterministycznie przy podaniu własnego RNG', () => {
    const items = ['a', 'b', 'c', 'd'];
    const firstZeroRng = shuffleArray(items, () => 0);
    // Dla rng = 0 każdy element przesuwa się deterministycznie w prawo o 1
    expect(firstZeroRng).toEqual(['b', 'c', 'd', 'a']);

    const fixedHighRng = shuffleArray(items, () => 0.9999);
    // Dla rng ~= 1 zamiana zawsze trafia w ten sam indeks -> identyczna kolejność
    expect(fixedHighRng).toEqual(['a', 'b', 'c', 'd']);
  });
});
