import { DEFAULT_ROUTINE, routineIssue, windowMinutes, type Routine } from '../src/domain/routine';
import {
  currentNight,
  earlyActivation,
  nextNight,
  nightFor,
  reminderTriggers,
  tonightPhase,
  weeklyIntervals,
} from '../src/domain/scheduling';
import type { Weekday } from '../src/domain/time';

const at = (s: string) => new Date(s);
const routine = (o: Partial<Routine> = {}): Routine => ({ ...DEFAULT_ROUTINE, ...o });

describe('nightFor', () => {
  it('spans midnight for an evening bedtime', () => {
    const n = nightFor(at('2026-12-11T12:00:00'), routine());
    expect(n.start).toEqual(at('2026-12-11T23:00:00'));
    expect(n.end).toEqual(at('2026-12-12T07:00:00'));
    expect(n.evening).toBe('2026-12-11');
  });

  it('assigns an after-midnight bedtime to the previous evening', () => {
    const n = nightFor(at('2026-12-11T12:00:00'), routine({ bedtime: 30, wake: 8 * 60 }));
    expect(n.start).toEqual(at('2026-12-12T00:30:00'));
    expect(n.end).toEqual(at('2026-12-12T08:00:00'));
  });

  it('keeps wall-clock times across the spring-forward DST change', () => {
    const n = nightFor(at('2026-03-07T12:00:00'), routine());
    expect(n.start.getHours()).toBe(23);
    expect(n.end.getHours()).toBe(7);
    expect((n.end.getTime() - n.start.getTime()) / 3_600_000).toBe(7);
  });

  it('keeps wall-clock times across the fall-back DST change', () => {
    const n = nightFor(at('2026-10-31T12:00:00'), routine());
    expect((n.end.getTime() - n.start.getTime()) / 3_600_000).toBe(9);
  });
});

describe('current and next night', () => {
  const weekdaysOnly = routine({ nights: [0, 1, 2, 3, 4] as Weekday[] });

  it('finds the night in progress after midnight', () => {
    const now = at('2026-12-12T02:00:00');
    expect(currentNight(now, routine())?.evening).toBe('2026-12-11');
  });

  it('skips evenings that are not enabled', () => {
    // Friday 2026-12-11 and Saturday are off; next is Sunday night.
    const n = nextNight(at('2026-12-11T20:00:00'), weekdaysOnly);
    expect(n?.evening).toBe('2026-12-13');
    expect(currentNight(at('2026-12-12T02:00:00'), weekdaysOnly)).toBeNull();
  });

  it('returns null when no nights are enabled', () => {
    expect(nextNight(at('2026-12-11T20:00:00'), routine({ nights: [] }))).toBeNull();
  });
});

describe('tonightPhase', () => {
  const r = routine({ windDownMinutes: 30 });
  it.each([
    ['2026-12-11T15:00:00', 'day'],
    ['2026-12-11T22:40:00', 'windDown'],
    ['2026-12-11T23:30:00', 'night'],
    ['2026-12-12T06:59:00', 'night'],
    ['2026-12-12T08:00:00', 'morning'],
    ['2026-12-12T13:00:00', 'day'],
  ])('%s is %s', (time, kind) => {
    expect(tonightPhase(at(time), r).kind).toBe(kind);
  });

  it('is off without enabled nights', () => {
    expect(tonightPhase(at('2026-12-11T15:00:00'), routine({ nights: [] })).kind).toBe('off');
  });
});

describe('weeklyIntervals', () => {
  it('maps evenings to Apple calendar weekdays with an overnight end', () => {
    const [sunday, friday] = weeklyIntervals(routine({ nights: [5, 0] as Weekday[] }));
    expect(sunday).toEqual({ id: 'night.0', startWeekday: 1, startHour: 23, startMinute: 0, endWeekday: 2, endHour: 7, endMinute: 0 });
    expect(friday.startWeekday).toBe(6);
    expect(friday.endWeekday).toBe(7);
  });

  it('wraps Saturday night to Sunday morning', () => {
    const [sat] = weeklyIntervals(routine({ nights: [6] as Weekday[] }));
    expect(sat.startWeekday).toBe(7);
    expect(sat.endWeekday).toBe(1);
  });

  it('starts after-midnight bedtimes on the next weekday', () => {
    const [fri] = weeklyIntervals(routine({ bedtime: 45, wake: 8 * 60, nights: [5] as Weekday[] }));
    expect(fri.startWeekday).toBe(7);
    expect(fri.endWeekday).toBe(7);
  });
});

describe('reminderTriggers', () => {
  it('fires before bedtime on the same evening', () => {
    expect(reminderTriggers(routine({ nights: [1] as Weekday[], reminderMinutes: 30 }))).toEqual([
      { weekday: 2, hour: 22, minute: 30 },
    ]);
  });

  it('moves to the evening itself for an after-midnight bedtime', () => {
    expect(reminderTriggers(routine({ bedtime: 15, wake: 480, nights: [5] as Weekday[], reminderMinutes: 45 }))).toEqual([
      { weekday: 6, hour: 23, minute: 30 },
    ]);
  });

  it('is empty when reminders are off', () => {
    expect(reminderTriggers(routine({ reminderMinutes: null }))).toEqual([]);
  });
});

describe('earlyActivation', () => {
  const r = routine();
  it('locks until the next wake time', () => {
    const res = earlyActivation(at('2026-12-11T21:00:00'), r);
    expect(res).toEqual({ ok: true, until: at('2026-12-12T07:00:00') });
  });
  it('refuses within 15 minutes of wake', () => {
    expect(earlyActivation(at('2026-12-12T06:50:00'), r)).toEqual({ ok: false, reason: 'tooCloseToWake' });
  });
  it('refuses more than six hours before bedtime', () => {
    expect(earlyActivation(at('2026-12-11T12:00:00'), r)).toEqual({ ok: false, reason: 'tooEarly' });
  });
  it('refuses without nights', () => {
    expect(earlyActivation(at('2026-12-11T21:00:00'), routine({ nights: [] }))).toEqual({ ok: false, reason: 'noNights' });
  });
});

describe('routine validation', () => {
  it('measures overnight windows', () => {
    expect(windowMinutes({ bedtime: 23 * 60, wake: 7 * 60 })).toBe(480);
  });
  it('rejects windows that are too short or too long', () => {
    expect(routineIssue({ bedtime: 23 * 60, wake: 23 * 60 + 30 })).toBe('windowTooShort');
    expect(routineIssue({ bedtime: 18 * 60, wake: 11 * 60 })).toBe('windowTooLong');
    expect(routineIssue({ bedtime: 22 * 60, wake: 6 * 60 })).toBeNull();
  });
});
