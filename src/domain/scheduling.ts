import { isAfterMidnight, windowMinutes, type Routine } from './routine';
import { addDays, atMinutes, DAY_MINUTES, dayKey, startOfDay, toWeekday, type Weekday } from './time';

export type NightWindow = { evening: string; start: Date; end: Date };

/** The night that begins on the evening of `evening` (date part only). */
export function nightFor(evening: Date, r: Routine): NightWindow {
  const startDay = isAfterMidnight(r.bedtime) ? addDays(startOfDay(evening), 1) : startOfDay(evening);
  const start = atMinutes(startDay, r.bedtime);
  const crosses = r.wake <= r.bedtime;
  const end = atMinutes(crosses ? addDays(startDay, 1) : startDay, r.wake);
  return { evening: dayKey(evening), start, end };
}

const enabled = (r: Routine, evening: Date) => r.nights.includes(evening.getDay() as Weekday);

/** Enabled nights whose window ends after `now`, nearest first (looks back two evenings, ahead eight). */
function upcoming(now: Date, r: Routine): NightWindow[] {
  const today = startOfDay(now);
  const out: NightWindow[] = [];
  for (let offset = -2; offset <= 8; offset++) {
    const evening = addDays(today, offset);
    if (!enabled(r, evening)) continue;
    const night = nightFor(evening, r);
    if (night.end.getTime() > now.getTime()) out.push(night);
  }
  return out;
}

export function currentNight(now: Date, r: Routine): NightWindow | null {
  const first = upcoming(now, r)[0];
  return first && first.start.getTime() <= now.getTime() ? first : null;
}

export function nextNight(now: Date, r: Routine): NightWindow | null {
  return upcoming(now, r)[0] ?? null;
}

function lastEndedNight(now: Date, r: Routine): NightWindow | null {
  const today = startOfDay(now);
  for (let offset = 0; offset >= -3; offset--) {
    const evening = addDays(today, offset);
    if (!enabled(r, evening)) continue;
    const night = nightFor(evening, r);
    if (night.end.getTime() <= now.getTime()) return night;
  }
  return null;
}

export const MORNING_HOURS = 5;

export type TonightPhase =
  | { kind: 'off' }
  | { kind: 'day'; night: NightWindow; windDownAt: Date }
  | { kind: 'windDown'; night: NightWindow; windDownAt: Date }
  | { kind: 'night'; night: NightWindow }
  | { kind: 'morning'; last: NightWindow; next: NightWindow | null };

export function tonightPhase(now: Date, r: Routine): TonightPhase {
  const next = nextNight(now, r);
  if (!next) return { kind: 'off' };
  const t = now.getTime();
  if (next.start.getTime() <= t) return { kind: 'night', night: next };
  const last = lastEndedNight(now, r);
  if (last && t - last.end.getTime() < MORNING_HOURS * 3600_000) return { kind: 'morning', last, next };
  const windDownAt = new Date(next.start.getTime() - r.windDownMinutes * 60_000);
  return t >= windDownAt.getTime() ? { kind: 'windDown', night: next, windDownAt } : { kind: 'day', night: next, windDownAt };
}

/** Calendar weekday as Apple's DateComponents expects it: 1 = Sunday … 7 = Saturday. */
export type CalendarWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
const calendarWeekday = (w: Weekday) => (w + 1) as CalendarWeekday;

export type WeeklyInterval = {
  id: string;
  startWeekday: CalendarWeekday;
  startHour: number;
  startMinute: number;
  endWeekday: CalendarWeekday;
  endHour: number;
  endMinute: number;
};

/** One repeating DeviceActivity interval per enabled night, in local wall-clock components. */
export function weeklyIntervals(r: Routine): WeeklyInterval[] {
  const startShift = isAfterMidnight(r.bedtime) ? 1 : 0;
  const endShift = startShift + (r.wake <= r.bedtime ? 1 : 0);
  return [...r.nights].sort().map((evening) => ({
    id: `night.${evening}`,
    startWeekday: calendarWeekday(toWeekday(evening + startShift)),
    startHour: Math.floor(r.bedtime / 60),
    startMinute: r.bedtime % 60,
    endWeekday: calendarWeekday(toWeekday(evening + endShift)),
    endHour: Math.floor(r.wake / 60),
    endMinute: r.wake % 60,
  }));
}

export type ReminderTrigger = { weekday: CalendarWeekday; hour: number; minute: number };

export function reminderTriggers(r: Routine): ReminderTrigger[] {
  if (r.reminderMinutes === null) return [];
  const startOffset = r.bedtime + (isAfterMidnight(r.bedtime) ? DAY_MINUTES : 0) - r.reminderMinutes;
  const dayShift = Math.floor(startOffset / DAY_MINUTES);
  const minuteOfDay = startOffset - dayShift * DAY_MINUTES;
  return [...r.nights].sort().map((evening) => ({
    weekday: calendarWeekday(toWeekday(evening + dayShift)),
    hour: Math.floor(minuteOfDay / 60),
    minute: minuteOfDay % 60,
  }));
}

/** DeviceActivity rejects intervals shorter than 15 minutes. */
export const MIN_MANUAL_MINUTES = 15;
export const MAX_EARLY_HOURS = 6;

export type EarlyActivation =
  | { ok: true; until: Date }
  | { ok: false; reason: 'noNights' | 'tooEarly' | 'tooCloseToWake' };

/** "Lock now": runs from now until the end of the current or next night. */
export function earlyActivation(now: Date, r: Routine): EarlyActivation {
  const night = nextNight(now, r);
  if (!night) return { ok: false, reason: 'noNights' };
  const remaining = (night.end.getTime() - now.getTime()) / 60_000;
  if (remaining < MIN_MANUAL_MINUTES) return { ok: false, reason: 'tooCloseToWake' };
  if (remaining > windowMinutes(r) + MAX_EARLY_HOURS * 60) return { ok: false, reason: 'tooEarly' };
  return { ok: true, until: night.end };
}

export const EARLY_ACTIVATION_TEXT: Record<Exclude<EarlyActivation, { ok: true }>['reason'], string> = {
  noNights: 'Choose at least one night for Night Lock first.',
  tooEarly: `You can start Night Lock up to ${MAX_EARLY_HOURS} hours before bedtime.`,
  tooCloseToWake: 'It is almost time to wake up.',
};
