import { useCallback, useEffect, useRef } from 'react';

export interface TimeoutRegistry {
  schedule: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearAll: () => void;
  size: () => number;
}

export function createTimeoutRegistry(): TimeoutRegistry {
  const activeTimers = new Set<ReturnType<typeof setTimeout>>();

  const schedule = (fn: () => void, ms: number): ReturnType<typeof setTimeout> => {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, ms);
    activeTimers.add(id);
    return id;
  };

  const clearAll = () => {
    for (const id of activeTimers) {
      clearTimeout(id);
    }
    activeTimers.clear();
  };

  const size = () => activeTimers.size;

  return { schedule, clearAll, size };
}

export function useSafeTimeouts() {
  const registryRef = useRef<TimeoutRegistry | null>(null);
  if (!registryRef.current) {
    registryRef.current = createTimeoutRegistry();
  }

  useEffect(() => {
    const registry = registryRef.current;
    return () => {
      registry?.clearAll();
    };
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    return registryRef.current!.schedule(fn, ms);
  }, []);

  const clearAllTimeouts = useCallback(() => {
    registryRef.current?.clearAll();
  }, []);

  return { scheduleTimeout, clearAllTimeouts };
}
