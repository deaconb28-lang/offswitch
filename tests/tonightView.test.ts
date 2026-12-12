import type { NightLock } from '../src/domain/nightLock';
import { DEFAULT_ROUTINE } from '../src/domain/routine';
import { tonightPhase } from '../src/domain/scheduling';
import { tonightView } from '../src/features/tonight/tonightView';

const view = (time: string, lock: NightLock) => {
  const now = new Date(time);
  return tonightView(now, tonightPhase(now, DEFAULT_ROUTINE), lock, DEFAULT_ROUTINE);
};
const scheduled: NightLock = { kind: 'scheduled', next: null };

describe('tonightView', () => {
  it('counts down to bedtime during the day', () => {
    const v = view('2026-12-12T19:05:00', scheduled);
    expect(v.center).toEqual({ label: 'Night Lock in', value: '3h 55m', caption: 'Lights out 11:00 PM' });
    expect(v.primary.action).toBe('beginWindDown');
    expect(v.secondary.map((s) => s.action)).toEqual(['lockNow']);
  });

  it('offers breaks and an always-available exit while locked', () => {
    const v = view('2026-12-13T01:00:00', { kind: 'active', since: 0, until: new Date('2026-12-13T07:00:00').getTime(), breaksLeft: 1 });
    expect(v.center.value).toBe('7:00 AM');
    expect(v.secondary.map((s) => s.action)).toEqual(['takeBreak', 'endTonight']);
  });

  it('hides the break action when none are left, but never the exit', () => {
    const v = view('2026-12-13T01:00:00', { kind: 'active', since: 0, until: null, breaksLeft: 0 });
    expect(v.secondary.map((s) => s.action)).toEqual(['endTonight']);
  });

  it('shows a break countdown', () => {
    const now = new Date('2026-12-13T00:20:00').getTime();
    const v = view('2026-12-13T00:20:00', { kind: 'overridden', until: now + 4 * 60_000, breaksLeft: 1 });
    expect(v.center.value).toBe('4 min');
  });

  it('does not offer to lock apps when Night Lock is unavailable', () => {
    const v = view('2026-12-12T19:05:00', { kind: 'unavailable', reason: 'web' });
    expect(v.secondary).toEqual([]);
  });

  it('asks for nights when none are planned', () => {
    const now = new Date('2026-12-12T19:05:00');
    const r = { ...DEFAULT_ROUTINE, nights: [] };
    expect(tonightView(now, tonightPhase(now, r), scheduled, r).primary.action).toBe('chooseNights');
  });
});
