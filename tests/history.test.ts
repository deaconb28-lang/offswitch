import { achievements, eveningKey, mergeNights, sleepByEvening, streak, streaks, summarize, type NightRecord } from '../src/domain/history';
import { DEFAULT_ROUTINE } from '../src/domain/routine';

const t = (s: string) => new Date(s).getTime();
const night = (start: string, end: string | null, endedBy: NightRecord['endedBy'] = 'schedule'): NightRecord => ({
  id: start,
  start: t(start),
  end: end ? t(end) : null,
  endedBy,
  manual: false,
});

describe('history', () => {
  const now = new Date('2026-12-12T09:00:00');
  const nights = [
    night('2026-12-09T23:00:00', '2026-12-10T07:00:00'),
    night('2026-12-10T22:30:00', '2026-12-11T07:00:00'),
    night('2026-12-11T23:05:00', '2026-12-12T07:00:00'),
  ];

  it('groups by evening, including after-midnight starts', () => {
    expect(eveningKey(t('2026-12-12T00:30:00'))).toBe('2026-12-11');
    expect(eveningKey(t('2026-12-11T20:00:00'))).toBe('2026-12-11');
  });

  it('merges by id without duplicates', () => {
    const updated = { ...nights[2], end: t('2026-12-12T07:00:00') };
    expect(mergeNights(nights, [updated])).toHaveLength(3);
  });

  it('counts consecutive kept nights', () => {
    expect(streak(now, nights, DEFAULT_ROUTINE)).toBe(3);
  });

  it('breaks the streak when a night was ended by the user', () => {
    const broken = [...nights.slice(0, 2), { ...nights[2], endedBy: 'user' as const }];
    expect(streak(now, broken, DEFAULT_ROUTINE)).toBe(0);
  });

  it('breaks the streak when the lock started too late', () => {
    expect(streak(now, [night('2026-12-11T23:40:00', '2026-12-12T07:00:00')], DEFAULT_ROUTINE)).toBe(0);
  });

  it('remembers the best run after a break', () => {
    const list = [
      night('2026-12-06T23:00:00', '2026-12-07T07:00:00'),
      night('2026-12-07T23:00:00', '2026-12-08T07:00:00'),
      night('2026-12-08T23:00:00', '2026-12-09T07:00:00'),
      night('2026-12-10T23:00:00', '2026-12-11T07:00:00'),
      night('2026-12-11T23:00:00', '2026-12-12T07:00:00'),
    ];
    expect(streaks(now, list, DEFAULT_ROUTINE)).toEqual({ current: 2, best: 3 });
  });

  it('summarizes a week with shielded spans', () => {
    const s = summarize(now, 7, nights, [], new Map(), DEFAULT_ROUTINE);
    expect(s.days).toHaveLength(7);
    expect(s.days[6].key).toBe('2026-12-11');
    expect(s.days[6].span).toEqual({ from: 305, to: 780 });
    expect(s.keptNights).toBe(3);
    expect(s.shieldedMinutes).toBe(480 + 510 + 475);
    expect(s.averageSleepMinutes).toBeNull();
  });

  it('keeps recorded sleep separate and only from night samples', () => {
    const sleep = sleepByEvening([
      { start: t('2026-12-11T23:30:00'), end: t('2026-12-12T06:30:00') },
      { start: t('2026-12-12T14:00:00'), end: t('2026-12-12T15:00:00') },
    ]);
    expect(sleep.get('2026-12-11')).toBe(420);
    expect(sleep.size).toBe(1);
  });

  it('never double counts overlapping samples from two sources', () => {
    const sleep = sleepByEvening([
      { start: t('2026-12-11T23:00:00'), end: t('2026-12-12T03:00:00') },
      { start: t('2026-12-12T01:00:00'), end: t('2026-12-12T06:00:00') },
      { start: t('2026-12-12T02:00:00'), end: t('2026-12-12T02:30:00') },
    ]);
    expect(sleep.get('2026-12-11')).toBe(420);
  });

  it('awards achievements from real records only', () => {
    const list = achievements(3, nights, [], now.getTime());
    expect(list.filter((a) => a.earned).map((a) => a.id)).toEqual(['first-night', 'three-nights']);
  });
});
