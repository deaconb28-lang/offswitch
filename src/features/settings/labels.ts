import type { NightLock } from '../../domain/nightLock';
import { WEEKDAY_SHORT, type Weekday } from '../../domain/time';

const same = (a: readonly Weekday[], b: readonly Weekday[]) => a.length === b.length && b.every((d) => a.includes(d));

export function nightsLabel(nights: readonly Weekday[]): string {
  if (nights.length === 7) return 'Every night';
  if (nights.length === 0) return 'No nights';
  if (same(nights, [0, 1, 2, 3, 4])) return 'School nights';
  if (same(nights, [5, 6])) return 'Weekends';
  return [...nights].sort().map((d) => WEEKDAY_SHORT[d]).join(', ');
}

export function lockLabel(lock: NightLock): string {
  switch (lock.kind) {
    case 'unavailable':
      return 'Unavailable';
    case 'unauthorized':
      return lock.canAsk ? 'Needs permission' : 'Permission off';
    case 'unconfigured':
      return 'No apps chosen';
    case 'failed':
      return 'Not scheduled';
    case 'off':
      return 'Off';
    case 'scheduled':
      return 'Scheduled';
    case 'activating':
      return 'Updating…';
    case 'active':
      return 'On now';
    case 'overridden':
      return 'On a break';
  }
}
