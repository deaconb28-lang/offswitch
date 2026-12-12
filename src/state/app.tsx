import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { mergeNights, type NightRecord, type SessionRecord } from '../domain/history';
import type { Goal, ScrollHabit } from '../domain/onboarding';
import type { Routine } from '../domain/routine';
import { clearSaved, DEFAULT_SAVED, loadSaved, writeSaved, type Prefs, type Saved } from '../services/persistence';
import { describeError } from '../services/native';

export type AppAction =
  | { type: 'hydrate'; saved: Saved }
  | { type: 'completeOnboarding'; at: number; profile: { goals: Goal[]; scroll: ScrollHabit | null }; routine: Routine }
  | { type: 'setRoutine'; routine: Routine }
  | { type: 'setPrefs'; prefs: Partial<Prefs> }
  | { type: 'recordSession'; session: SessionRecord }
  | { type: 'mergeNights'; nights: NightRecord[] }
  | { type: 'reset' };

export function appReducer(s: Saved, a: AppAction): Saved {
  switch (a.type) {
    case 'hydrate':
      return a.saved;
    case 'completeOnboarding':
      return { ...s, onboarding: { status: 'complete', at: a.at }, profile: a.profile, routine: a.routine };
    case 'setRoutine':
      return { ...s, routine: a.routine };
    case 'setPrefs':
      return { ...s, prefs: { ...s.prefs, ...a.prefs } };
    case 'recordSession':
      return { ...s, sessions: [...s.sessions.filter((x) => x.id !== a.session.id), a.session].slice(-1000) };
    case 'mergeNights': {
      const merged = mergeNights(s.nights, a.nights);
      const same = merged.length === s.nights.length && merged.every((n, i) => JSON.stringify(n) === JSON.stringify(s.nights[i]));
      return same ? s : { ...s, nights: merged.slice(-1000) };
    }
    case 'reset':
      return DEFAULT_SAVED;
  }
}

type AppValue = {
  ready: boolean;
  saved: Saved;
  dispatch: (a: AppAction) => void;
  /** User-facing problem with local storage. Never swallowed. */
  storageIssue: string | null;
  dismissStorageIssue: () => void;
  resetLocal: () => Promise<void>;
};

const AppContext = createContext<AppValue | null>(null);

export function AppProvider({ children, initial }: { children: ReactNode; initial?: Saved }) {
  const [saved, dispatch] = useReducer(appReducer, initial ?? DEFAULT_SAVED);
  const [ready, setReady] = useState(!!initial);
  const [storageIssue, setStorageIssue] = useState<string | null>(null);
  const hydrated = useRef(!!initial);

  useEffect(() => {
    if (initial) return;
    loadSaved()
      .then(({ saved: s, corrupt }) => {
        dispatch({ type: 'hydrate', saved: s });
        if (corrupt) setStorageIssue('Your saved routine could not be read, so OffSwitch started fresh. A copy was kept on this device.');
      })
      .catch((e) => setStorageIssue(`Your saved data could not be loaded: ${describeError(e)}`))
      .finally(() => {
        hydrated.current = true;
        setReady(true);
      });
  }, [initial]);

  useEffect(() => {
    if (!hydrated.current) return;
    writeSaved(saved).catch((e) => setStorageIssue(`Changes could not be saved: ${describeError(e)}`));
  }, [saved]);

  const resetLocal = useCallback(async () => {
    await clearSaved();
    dispatch({ type: 'reset' });
  }, []);

  const value = useMemo<AppValue>(
    () => ({ ready, saved, dispatch, storageIssue, dismissStorageIssue: () => setStorageIssue(null), resetLocal }),
    [ready, saved, storageIssue, resetLocal],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const v = useContext(AppContext);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
