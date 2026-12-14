import React, { useEffect, useRef } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

const CHECK_COOLDOWN_MS = 5 * 60 * 1000;

export const PwaUpdateBanner: React.FC = () => {
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const lastCheckAtRef = useRef(0);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        registrationRef.current = registration;
        lastCheckAtRef.current = Date.now();
      }
    },
    onRegisterError() {
      // Ignoruj błędy rejestracji SW w trybie deweloperskim lub blokadach prywatnych
    },
  });

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden || !registrationRef.current) return;
      const now = Date.now();
      if (now - lastCheckAtRef.current < CHECK_COOLDOWN_MS) return;
      lastCheckAtRef.current = now;
      registrationRef.current.update().catch(() => {
        // ciche niepowodzenie sprawdzania offline
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  if (!needRefresh) return null;

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-1.5rem)] max-w-md bg-emerald-900 text-white rounded-2xl shadow-2xl border-2 border-amber-300 px-4 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
        <span className="text-xs sm:text-sm font-extrabold leading-snug">
          ✨ Dostępna nowa wersja gry!
        </span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            void updateServiceWorker(true);
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs shadow transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Odśwież teraz
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          aria-label="Zamknij powiadomienie o aktualizacji"
          className="p-1.5 rounded-xl hover:bg-white/15 text-emerald-100 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
