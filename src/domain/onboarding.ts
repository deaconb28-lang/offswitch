import type { ProgramId } from './programs';
import { DEFAULT_ROUTINE, routineIssue, type Routine } from './routine';
import type { Minutes, Weekday } from './time';

export type Goal = 'sleepSooner' | 'lessScrolling' | 'wakeRested' | 'calmerEvenings';
/** Kept so profiles saved by earlier versions still load; onboarding no longer asks. */
export const GOALS: readonly { id: Goal }[] = [{ id: 'sleepSooner' }, { id: 'lessScrolling' }, { id: 'wakeRested' }, { id: 'calmerEvenings' }];

export type ScrollHabit = 'under45' | 'oneToTwo' | 'overTwo';
export type Trap = 'early' | 'late' | 'nocturnal' | 'random';

/** When the scroll trap catches you. Each answer suggests a rescue time just before it. */
export const TRAPS: readonly { id: Trap; title: string; detail: string; bedtime: Minutes }[] = [
  { id: 'early', title: '11:00 PM to 12:30 AM', detail: 'Just one more video', bedtime: 22 * 60 + 45 },
  { id: 'late', title: '12:30 to 2:00 AM', detail: 'Deep in the feed', bedtime: 23 * 60 + 30 },
  { id: 'nocturnal', title: 'After 2:00 AM', detail: 'Fully nocturnal', bedtime: 0 },
  { id: 'random', title: 'It varies', detail: 'I need a rescue I can call anytime', bedtime: 23 * 60 },
];

/** Minutes of scrolling in bed on a usual night, as the user reports it. */
export const SCROLL_HABITS: readonly { id: ScrollHabit; title: string; minutes: number }[] = [
  { id: 'under45', title: '30 to 45 minutes', minutes: 38 },
  { id: 'oneToTwo', title: '1 to 2 hours', minutes: 90 },
  { id: 'overTwo', title: 'More than 2 hours', minutes: 130 },
];

export type Draft = { trap: Trap | null; scroll: ScrollHabit | null; bedtime: Minutes; wake: Minutes; nights: Weekday[] };

export const INITIAL_DRAFT: Draft = {
  trap: null,
  scroll: null,
  bedtime: DEFAULT_ROUTINE.bedtime,
  wake: DEFAULT_ROUTINE.wake,
  nights: [...DEFAULT_ROUTINE.nights],
};

export const STEPS = ['welcome', 'reframe', 'trap', 'window', 'tax', 'demo', 'screenTime', 'apps', 'plan', 'paywall'] as const;
export type Step = (typeof STEPS)[number];

export const stepIndex = (s: Step) => STEPS.indexOf(s);
export const nextStep = (s: Step): Step | null => STEPS[stepIndex(s) + 1] ?? null;
export const prevStep = (s: Step): Step | null => STEPS[stepIndex(s) - 1] ?? null;

export function canContinue(s: Step, d: Draft): boolean {
  switch (s) {
    case 'trap':
      return d.trap !== null;
    case 'window':
      return routineIssue(d) === null && d.nights.length > 0;
    case 'tax':
      return d.scroll !== null;
    default:
      return true;
  }
}

/** Choosing a trap window moves the rescue time to just before it. */
export const withTrap = (d: Draft, trap: Trap): Draft => ({ ...d, trap, bedtime: TRAPS.find((t) => t.id === trap)?.bedtime ?? d.bedtime });

export function buildRoutine(d: Draft): Routine {
  const windDownMinutes = d.scroll === 'overTwo' ? 45 : d.scroll === 'oneToTwo' ? 30 : 20;
  const sessionId: ProgramId = 'slow-exhale';
  return { bedtime: d.bedtime, wake: d.wake, nights: [...d.nights].sort(), windDownMinutes, reminderMinutes: windDownMinutes, sessionId };
}

export const scrollMinutes = (d: Draft) => SCROLL_HABITS.find((h) => h.id === d.scroll)?.minutes ?? null;

/** Hours a week the reported habit takes, across the chosen nights. A projection from the user's own answer, never a promise. */
export function weeklyHoursBack(d: Draft): number | null {
  const m = scrollMinutes(d);
  return m === null ? null : Math.round((m * d.nights.length) / 6) / 10;
}

/** The same projection over a year. */
export function yearlyHoursBack(d: Draft): number | null {
  const m = scrollMinutes(d);
  return m === null ? null : Math.round((m * d.nights.length * 52) / 60);
}
