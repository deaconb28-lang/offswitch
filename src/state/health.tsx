import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { sleepByEvening, type SleepSample } from '../domain/history';
import { describeError, nativeApi } from '../services/native';
import { useApp } from './app';

type HealthValue = {
  available: boolean;
  enabled: boolean;
  sleep: Map<string, number>;
  error: string | null;
  enable: () => Promise<void>;
  disable: () => void;
};

const HealthContext = createContext<HealthValue | null>(null);
const LOOKBACK_MS = 60 * 86_400_000;

export function HealthProvider({ children }: { children: ReactNode }) {
  const { saved, dispatch } = useApp();
  const api = nativeApi();
  const available = !!api?.isHealthAvailable();
  const enabled = available && saved.prefs.health;
  const [samples, setSamples] = useState<SleepSample[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!api || !enabled) return;
    api.sleepSamples(Date.now() - LOOKBACK_MS).then(
      (s) => {
        setSamples(s);
        setError(null);
      },
      (e) => setError(describeError(e)),
    );
  }, [api, enabled]);

  useEffect(() => {
    load();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && load());
    return () => sub.remove();
  }, [load]);

  const value = useMemo<HealthValue>(
    () => ({
      available,
      enabled,
      sleep: enabled ? sleepByEvening(samples) : new Map(),
      error,
      enable: async () => {
        if (!api) return;
        try {
          await api.requestHealthAccess();
          dispatch({ type: 'setPrefs', prefs: { health: true } });
        } catch (e) {
          setError(describeError(e));
        }
      },
      disable: () => {
        setSamples([]);
        dispatch({ type: 'setPrefs', prefs: { health: false } });
      },
    }),
    [api, available, enabled, samples, error, dispatch],
  );
  return <HealthContext.Provider value={value}>{children}</HealthContext.Provider>;
}

export function useHealth(): HealthValue {
  const v = useContext(HealthContext);
  if (!v) throw new Error('useHealth must be used inside HealthProvider');
  return v;
}
