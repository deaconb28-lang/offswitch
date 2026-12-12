import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { BREAK_MINUTES, deriveNightLock, MAX_BREAKS, selectionCount, type NativeNightStatus, type NightLock } from '../domain/nightLock';
import { EARLY_ACTIVATION_TEXT, earlyActivation, weeklyIntervals } from '../domain/scheduling';
import { useNow } from '../hooks/useNow';
import { describeError, nativeApi, UNAVAILABLE_REASON, type NativeApi } from '../services/native';
import { useApp } from './app';

type NightValue = {
  lock: NightLock;
  status: NativeNightStatus | null;
  now: Date;
  error: string | null;
  clearError: () => void;
  requestAuthorization: () => Promise<void>;
  chooseApps: () => Promise<void>;
  lockNow: () => Promise<void>;
  takeBreak: () => Promise<void>;
  endTonight: () => Promise<void>;
  retrySchedule: () => Promise<void>;
};

const NightContext = createContext<NightValue | null>(null);
const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function NightProvider({ children }: { children: ReactNode }) {
  const { saved, dispatch, ready } = useApp();
  const now = useNow();
  const api = nativeApi();
  const [status, setStatus] = useState<NativeNightStatus | null>(() => api?.nightStatus() ?? null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const syncedKey = useRef<string | null>(null);

  const importLog = useCallback((a: NativeApi) => dispatch({ type: 'mergeNights', nights: a.nightLog() }), [dispatch]);

  const run = useCallback(
    async (fn: (a: NativeApi) => Promise<NativeNightStatus>) => {
      if (!api) return;
      setPending(true);
      setError(null);
      try {
        setStatus(await fn(api));
      } catch (e) {
        setError(describeError(e));
        setStatus(api.nightStatus());
      } finally {
        setPending(false);
        importLog(api);
      }
    },
    [api, importLog],
  );

  // Native state is authoritative: refresh it every minute and reconcile on launch and foreground.
  useEffect(() => {
    if (api) setStatus(api.nightStatus());
  }, [api, now]);

  useEffect(() => {
    if (!api) return;
    void run((a) => a.reconcile());
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void run((a) => a.reconcile()));
    return () => sub.remove();
  }, [api, run]);

  // Register the weekly schedule whenever the routine, permission, selection or time zone changes.
  const canSchedule = status?.authorization === 'approved' && selectionCount(status.selection) > 0;
  const intervals = useMemo(() => weeklyIntervals(saved.routine), [saved.routine]);
  useEffect(() => {
    if (!api || !ready || !canSchedule || saved.onboarding.status !== 'complete') return;
    const key = JSON.stringify([intervals, timeZone()]);
    if (key === syncedKey.current) return;
    syncedKey.current = key;
    void run((a) => a.syncSchedule(intervals));
  }, [api, ready, canSchedule, intervals, run, saved.onboarding.status, now]);

  const value = useMemo<NightValue>(
    () => ({
      lock: deriveNightLock(api ? (status ?? api.nightStatus()) : { unavailable: UNAVAILABLE_REASON }, saved.routine, now, pending),
      status,
      now,
      error,
      clearError: () => setError(null),
      requestAuthorization: () =>
        run(async (a) => {
          await a.requestAuthorization();
          return a.nightStatus();
        }),
      chooseApps: () =>
        run(async (a) => {
          await a.presentAppPicker();
          return a.nightStatus();
        }),
      lockNow: async () => {
        const plan = earlyActivation(new Date(), saved.routine);
        if (!plan.ok) return setError(EARLY_ACTIVATION_TEXT[plan.reason]);
        await run((a) => a.activateNow(plan.until.getTime()));
      },
      takeBreak: () => run((a) => a.startBreak(BREAK_MINUTES, MAX_BREAKS)),
      endTonight: () => run((a) => a.endTonight()),
      retrySchedule: () => run((a) => a.syncSchedule(intervals)),
    }),
    [api, status, saved.routine, now, pending, error, run, intervals],
  );

  return <NightContext.Provider value={value}>{children}</NightContext.Provider>;
}

export function useNight(): NightValue {
  const v = useContext(NightContext);
  if (!v) throw new Error('useNight must be used inside NightProvider');
  return v;
}
