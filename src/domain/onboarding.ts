import type { ProgramId } from './programs';
import { DEFAULT_ROUTINE, routineIssue, type Routine } from './routine';
import type { Minutes, Weekday } from './time';

export type Goal = 'sleepSooner' | 'lessScrolling' | 'wakeRested' | 'calmerEvenings';
export type ScrollHabit = 'under15' | '15to30' | '30to60' | 'over60';

export const GOALS: readonly { id: Goal; title: string; detail: string }[] = [
  { id: 'lessScrolling', title: 'I scroll when I should be sleeping', detail: 'Put the phone down at a set time' },
  { id: 'sleepSooner', title: "My mind won't switch off", detail: 'Slow breathing for a busy mind' },
  { id: 'wakeRested', title: 'I wake up tired', detail: 'Keep a steady bedtime and wake time' },
  { id: 'calmerEvenings', title: 'My evenings vanish into my phone', detail: 'A short routine to end the day' },
];

export const SCROLL_HABITS: readonly { id: ScrollHabit; title: string; detail: string; minutes: number }[] = [
  { id: 'under15', title: 'Under 15 minutes', detail: 'A quick check, then sleep', minutes: 10 },
  { id: '15to30', title: '15 to 30 minutes', detail: 'One more video, then another', minutes: 22 },
  { id: '30to60', title: '30 minutes to an hour', detail: 'Bedtime slips most nights', minutes: 45 },
  { id: 'over60', title: 'More than an hour', detail: 'Scrolling eats into sleep', minutes: 75 },
];

export type Draft = { name: string; goals: Goal[]; scroll: ScrollHabit | null; bedtime: Minutes; wake: Minutes; nights: Weekday[] };

export const INITIAL_DRAFT: Draft = {
  name: '',
  goals: [],
  scroll: null,
  bedtime: DEFAULT_ROUTINE.bedtime,
  wake: DEFAULT_ROUTINE.wake,
  nights: [...DEFAULT_ROUTINE.nights],
};

export const STEPS = ['welcome', 'name', 'goals', 'scroll', 'math', 'news', 'insight', 'goodNews', 'bedtime', 'wake', 'nights', 'screenTime', 'apps', 'reminders', 'plan', 'paywall'] as const;
export type Step = (typeof STEPS)[number];

export const stepIndex = (s: Step) => STEPS.indexOf(s);
export const nextStep = (s: Step): Step | null => STEPS[stepIndex(s) + 1] ?? null;
export const prevStep = (s: Step): Step | null => STEPS[stepIndex(s) - 1] ?? null;

export function canContinue(s: Step, d: Draft): boolean {
  switch (s) {
    case 'goals':
      return d.goals.length > 0;
    case 'scroll':
      return d.scroll !== null;
    case 'wake':
      return routineIssue(d) === null;
    case 'nights':
      return d.nights.length > 0;
    default:
      return true;
  }
}

export function buildRoutine(d: Draft): Routine {
  const windDownMinutes = d.scroll === 'over60' ? 45 : d.scroll === '30to60' ? 30 : 20;
  const sessionId: ProgramId = d.goals.includes('calmerEvenings') && !d.goals.includes('sleepSooner') ? 'body-scan' : 'slow-exhale';
  return { bedtime: d.bedtime, wake: d.wake, nights: [...d.nights].sort(), windDownMinutes, reminderMinutes: windDownMinutes, sessionId };
}

export const scrollMinutes = (d: Draft) => SCROLL_HABITS.find((h) => h.id === d.scroll)?.minutes ?? null;

/** Hours per year reclaimed if the reported habit stops, used only as an illustrative projection. */
export function yearlyHoursBack(d: Draft): number | null {
  const habit = SCROLL_HABITS.find((h) => h.id === d.scroll);
  return habit ? Math.round((habit.minutes * d.nights.length * 52) / 60) : null;
}
