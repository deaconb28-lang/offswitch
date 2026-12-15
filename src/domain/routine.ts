import type { ProgramId } from './programs';
import { DAY_MINUTES, type Minutes, type Weekday } from './time';

export type Routine = {
  bedtime: Minutes;
  wake: Minutes;
  /** Evenings on which a night begins (Friday = Friday night, even for a 00:30 bedtime). */
  nights: readonly Weekday[];
  windDownMinutes: number;
  /** Minutes before bedtime to send a wind-down reminder; null when reminders are off. */
  reminderMinutes: number | null;
  sessionId: ProgramId;
};

export const DEFAULT_ROUTINE: Routine = {
  bedtime: 23 * 60,
  wake: 7 * 60,
  nights: [0, 1, 2, 3, 4, 5, 6],
  windDownMinutes: 30,
  reminderMinutes: 30,
  sessionId: 'slow-exhale',
};

export const MIN_WINDOW_MINUTES = 60;
export const MAX_WINDOW_MINUTES = 16 * 60;

/** Bedtimes before noon are treated as "after midnight" on the following calendar day. */
export const isAfterMidnight = (bedtime: Minutes) => bedtime < 12 * 60;

export function windowMinutes(r: Pick<Routine, 'bedtime' | 'wake'>): number {
  const len = (r.wake - r.bedtime + DAY_MINUTES) % DAY_MINUTES;
  return len === 0 ? DAY_MINUTES : len;
}

export type RoutineIssue = 'windowTooShort' | 'windowTooLong';

export function routineIssue(r: Pick<Routine, 'bedtime' | 'wake'>): RoutineIssue | null {
  const len = windowMinutes(r);
  if (len < MIN_WINDOW_MINUTES) return 'windowTooShort';
  if (len > MAX_WINDOW_MINUTES) return 'windowTooLong';
  return null;
}

export const ROUTINE_ISSUE_TEXT: Record<RoutineIssue, string> = {
  windowTooShort: 'Leave at least an hour between your rescue time and phone-back time.',
  windowTooLong: 'Keep your rescue window under 16 hours so your phone is never off all day.',
};
