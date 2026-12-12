import type { ProgramId } from './programs';
import type { Routine } from './routine';
import { nightFor } from './scheduling';
import { addDays, atMinutes, dayKey, startOfDay, WEEKDAY_LETTER, type Weekday } from './time';

/** A period during which apps were actually shielded, as logged by the native NightEngine. */
export type NightRecord = { id: string; start: number; end: number | null; endedBy: 'schedule' | 'user' | 'failsafe' | null; manual: boolean };
export type SessionRecord = { id: string; programId: ProgramId; startedAt: number; elapsedMs: number; completed: boolean };
/** A recorded "asleep" sample from Apple Health. Never estimated by OffSwitch. */
export type SleepSample = { start: number; end: number };

const HOUR = 3_600_000;
export const KEPT_GRACE_MINUTES = 15;
const CHART_ORIGIN_MINUTES = 18 * 60;
export const CHART_SPAN_MINUTES = 16 * 60;

/** Nights are grouped by the evening they began: anything before noon belongs to the previous day. */
export const eveningKey = (ts: number) => dayKey(new Date(ts - 12 * HOUR));

export function mergeNights(existing: readonly NightRecord[], incoming: readonly NightRecord[]): NightRecord[] {
  const byId = new Map(existing.map((n) => [n.id, n]));
  for (const n of incoming) byId.set(n.id, n);
  return [...byId.values()].sort((a, b) => a.start - b.start);
}

/** Overlapping samples (e.g. Watch and iPhone both recording) are merged so time is never counted twice. */
export function unionOf(samples: readonly SleepSample[]): SleepSample[] {
  const sorted = [...samples].filter((s) => s.end > s.start).sort((a, b) => a.start - b.start);
  const out: SleepSample[] = [];
  for (const s of sorted) {
    const last = out[out.length - 1];
    if (last && s.start <= last.end) last.end = Math.max(last.end, s.end);
    else out.push({ ...s });
  }
  return out;
}

/** Minutes of recorded sleep per evening. Only samples that start between 6 PM and noon count as night sleep. */
export function sleepByEvening(samples: readonly SleepSample[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of unionOf(samples)) {
    const h = new Date(s.start).getHours();
    if (h < 18 && h >= 12) continue;
    const key = eveningKey(s.start);
    out.set(key, (out.get(key) ?? 0) + Math.max(0, s.end - s.start) / 60_000);
  }
  return out;
}

const shieldedMinutes = (n: NightRecord, now: number) => Math.max(0, (n.end ?? now) - n.start) / 60_000;

function keptEvening(evening: Date, nights: readonly NightRecord[], r: Routine): boolean {
  const target = nightFor(evening, r);
  const key = dayKey(evening);
  return nights.some(
    (n) =>
      eveningKey(n.start) === key &&
      n.start <= target.start.getTime() + KEPT_GRACE_MINUTES * 60_000 &&
      (n.endedBy === 'schedule' || (n.end === null && n.endedBy === null)),
  );
}

export type DaySummary = {
  key: string;
  letter: string;
  scheduled: boolean;
  kept: boolean;
  shieldedMinutes: number;
  /** Shielded span in minutes after 6 PM on that evening, clamped to the chart. */
  span: { from: number; to: number } | null;
  sessions: number;
  sleepMinutes: number | null;
};

export type Summary = {
  days: DaySummary[];
  shieldedMinutes: number;
  averageShieldedMinutes: number;
  sessions: number;
  keptNights: number;
  scheduledNights: number;
  averageSleepMinutes: number | null;
};

export function summarize(
  now: Date,
  span: number,
  nights: readonly NightRecord[],
  sessions: readonly SessionRecord[],
  sleep: Map<string, number>,
  r: Routine,
): Summary {
  const latest = startOfDay(new Date(now.getTime() - 12 * HOUR));
  const days: DaySummary[] = [];
  for (let i = span - 1; i >= 0; i--) {
    const evening = addDays(latest, -i);
    const key = dayKey(evening);
    const mine = nights.filter((n) => eveningKey(n.start) === key);
    const origin = atMinutes(evening, CHART_ORIGIN_MINUTES).getTime();
    const clamp = (ts: number) => Math.min(CHART_SPAN_MINUTES, Math.max(0, (ts - origin) / 60_000));
    const scheduled = r.nights.includes(evening.getDay() as Weekday);
    const target = nightFor(evening, r);
    days.push({
      key,
      letter: WEEKDAY_LETTER[evening.getDay()],
      scheduled,
      kept: scheduled && target.end.getTime() <= now.getTime() && keptEvening(evening, nights, r),
      shieldedMinutes: mine.reduce((s, n) => s + shieldedMinutes(n, now.getTime()), 0),
      span: mine.length
        ? { from: clamp(Math.min(...mine.map((n) => n.start))), to: clamp(Math.max(...mine.map((n) => n.end ?? now.getTime()))) }
        : null,
      sessions: sessions.filter((s) => s.completed && eveningKey(s.startedAt) === key).length,
      sleepMinutes: sleep.get(key) ?? null,
    });
  }
  const shielded = days.filter((d) => d.shieldedMinutes > 0);
  const slept = days.filter((d) => d.sleepMinutes !== null);
  const total = shielded.reduce((s, d) => s + d.shieldedMinutes, 0);
  return {
    days,
    shieldedMinutes: total,
    averageShieldedMinutes: shielded.length ? total / shielded.length : 0,
    sessions: days.reduce((s, d) => s + d.sessions, 0),
    keptNights: days.filter((d) => d.kept).length,
    scheduledNights: days.filter((d) => d.scheduled && nightFor(new Date(d.key + 'T12:00:00'), r).end.getTime() <= now.getTime()).length,
    averageSleepMinutes: slept.length ? slept.reduce((s, d) => s + (d.sleepMinutes ?? 0), 0) / slept.length : null,
  };
}

/**
 * Current and best runs of kept nights among finished, scheduled evenings.
 * Unscheduled evenings neither break nor extend a run.
 */
export function streaks(now: Date, nights: readonly NightRecord[], r: Routine): { current: number; best: number } {
  if (r.nights.length === 0 || nights.length === 0) return { current: 0, best: 0 };
  const first = startOfDay(new Date(Math.min(...nights.map((n) => n.start)) - 12 * HOUR));
  let run = 0;
  let best = 0;
  for (let evening = first; evening.getTime() <= now.getTime(); evening = addDays(evening, 1)) {
    if (!r.nights.includes(evening.getDay() as Weekday)) continue;
    if (nightFor(evening, r).end.getTime() > now.getTime()) break;
    run = keptEvening(evening, nights, r) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return { current: run, best };
}

export const streak = (now: Date, nights: readonly NightRecord[], r: Routine) => streaks(now, nights, r).current;

export type Achievement = { id: string; title: string; detail: string; earned: boolean };

export function achievements(bestStreak: number, nights: readonly NightRecord[], sessions: readonly SessionRecord[], now: number): Achievement[] {
  const resets = sessions.filter((s) => s.completed).length;
  const hours = nights.reduce((s, n) => s + shieldedMinutes(n, now), 0) / 60;
  return [
    { id: 'first-night', title: 'First quiet night', detail: 'Keep Night Lock from bedtime to wake.', earned: bestStreak >= 1 },
    { id: 'three-nights', title: 'Three in a row', detail: 'Keep three scheduled nights back to back.', earned: bestStreak >= 3 },
    { id: 'full-week', title: 'A full week', detail: 'Keep seven scheduled nights back to back.', earned: bestStreak >= 7 },
    { id: 'first-reset', title: 'First reset', detail: 'Finish a breathing or body scan session.', earned: resets >= 1 },
    { id: 'ten-resets', title: 'Ten resets', detail: 'Finish ten sessions.', earned: resets >= 10 },
    { id: 'hundred-hours', title: '100 quiet hours', detail: 'Spend 100 hours with distractions shielded.', earned: hours >= 100 },
  ];
}
