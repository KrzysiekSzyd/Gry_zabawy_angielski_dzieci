import { describe, expect, it, vi } from 'vitest';
import { createTimeoutRegistry } from '../useSafeTimeouts';

describe('createTimeoutRegistry', () => {
  it('wykonuje zaplanowany callback i usuwa go z rejestru', () => {
    vi.useFakeTimers();
    const registry = createTimeoutRegistry();
    const fn = vi.fn();

    registry.schedule(fn, 650);
    expect(registry.size()).toBe(1);

    vi.advanceTimersByTime(649);
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(registry.size()).toBe(0);

    vi.useRealTimers();
  });

  it('clearAll anuluje wszystkie oczekujące timery (np. przy odmontowaniu)', () => {
    vi.useFakeTimers();
    const registry = createTimeoutRegistry();
    const fn1 = vi.fn();
    const fn2 = vi.fn();

    registry.schedule(fn1, 400);
    registry.schedule(fn2, 900);
    expect(registry.size()).toBe(2);

    registry.clearAll();
    expect(registry.size()).toBe(0);

    vi.advanceTimersByTime(2000);
    expect(fn1).not.toHaveBeenCalled();
    expect(fn2).not.toHaveBeenCalled();

    vi.useRealTimers();
  });
});
