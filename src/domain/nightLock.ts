import type { Routine } from './routine';
import { nextNight, type NightWindow } from './scheduling';

export const BREAK_MINUTES = 5;
export const MAX_BREAKS = 2;

export type Authorization = 'notDetermined' | 'denied' | 'approved';

/** Snapshot reported by the native NightEngine. This is the only authority on real restrictions. */
export type NativeNightStatus = {
  authorization: Authorization;
  selection: { apps: number; categories: number; domains: number };
  scheduledNights: number;
  shielding: boolean;
  shieldedSince: number | null;
  activeUntil: number | null;
  breakUntil: number | null;
  breaksUsed: number;
  lastError: string | null;
};

export type NightLock =
  | { kind: 'unavailable'; reason: string }
  | { kind: 'unauthorized'; canAsk: boolean }
  | { kind: 'unconfigured' }
  | { kind: 'failed'; message: string }
  | { kind: 'off' }
  | { kind: 'scheduled'; next: NightWindow | null }
  | { kind: 'activating' }
  | { kind: 'active'; since: number; until: number | null; breaksLeft: number }
  | { kind: 'overridden'; until: number; breaksLeft: number };

export const selectionCount = (s: NativeNightStatus['selection']) => s.apps + s.categories + s.domains;

export function deriveNightLock(
  status: NativeNightStatus | { unavailable: string },
  routine: Routine,
  now: Date,
  pending: boolean,
): NightLock {
  if ('unavailable' in status) return { kind: 'unavailable', reason: status.unavailable };
  if (status.authorization !== 'approved') return { kind: 'unauthorized', canAsk: status.authorization === 'notDetermined' };
  if (pending) return { kind: 'activating' };
  if (status.lastError) return { kind: 'failed', message: status.lastError };
  if (selectionCount(status.selection) === 0) return { kind: 'unconfigured' };
  const breaksLeft = Math.max(0, MAX_BREAKS - status.breaksUsed);
  if (status.breakUntil && status.breakUntil > now.getTime()) return { kind: 'overridden', until: status.breakUntil, breaksLeft };
  if (status.shielding) return { kind: 'active', since: status.shieldedSince ?? now.getTime(), until: status.activeUntil, breaksLeft };
  if (status.scheduledNights === 0) return { kind: 'off' };
  return { kind: 'scheduled', next: nextNight(now, routine) };
}
