import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { describeError } from '../services/native';
import { reminderPermission, requestReminderPermission, syncReminders, type ReminderPermission } from '../services/notifications';
import { useApp } from './app';

type RemindersValue = { permission: ReminderPermission | null; error: string | null; request: () => Promise<ReminderPermission> };
const RemindersContext = createContext<RemindersValue | null>(null);

/** Keeps scheduled reminders identical to the routine and exposes permission so nothing fails silently. */
export function RemindersProvider({ children }: { children: ReactNode }) {
  const { saved, ready } = useApp();
  const [permission, setPermission] = useState<ReminderPermission | null>(null);
  const [error, setError] = useState<string | null>(null);
  const active = ready && saved.onboarding.status === 'complete';

  const refresh = useCallback(() => reminderPermission().then(setPermission, (e) => setError(describeError(e))), []);

  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void refresh());
    return () => sub.remove();
  }, [refresh]);

  useEffect(() => {
    if (!active) return;
    syncReminders(saved.routine).then(() => setError(null), (e) => setError(`Reminders could not be scheduled: ${describeError(e)}`));
  }, [active, saved.routine, permission]);

  const value = useMemo<RemindersValue>(
    () => ({
      permission,
      error,
      request: async () => {
        const p = await requestReminderPermission();
        setPermission(p);
        return p;
      },
    }),
    [permission, error],
  );
  return <RemindersContext.Provider value={value}>{children}</RemindersContext.Provider>;
}

export function useReminders(): RemindersValue {
  const v = useContext(RemindersContext);
  if (!v) throw new Error('useReminders must be used inside RemindersProvider');
  return v;
}
