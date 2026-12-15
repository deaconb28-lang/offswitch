import type { NightLock } from '../src/domain/nightLock';
import { DEFAULT_ROUTINE } from '../src/domain/routine';
import { tonightPhase } from '../src/domain/scheduling';
import { tonightView } from '../src/features/tonight/tonightView';

const view = (time: string, lock: NightLock, r = DEFAULT_ROUTINE) => {
  const now = new Date(time);
  return tonightView(now, tonightPhase(now, r), lock, r);
};
const scheduled: NightLock = { kind: 'scheduled', next: null };

describe('tonightView', () => {
  it('shows when the phone switches off and lets the switch lock now', () => {
    const v = view('2026-12-12T19:05:00', scheduled);
    expect(v.clock).toBe('11:00 PM');
    expect(v.line).toContain('3h 55m');
    expect(v.lockAction).toEqual({ locked: false, action: 'lockNow', label: 'Lock apps now' });
    expect(v.hero).toEqual({ label: 'Phone off in', value: '3h 55m', sub: 'at 11:00 PM · until 7:00 AM' });
    expect(v.primary?.action).toBe('beginWindDown');
  });

  it('flips up to end tonight while locked, and offers remaining breaks', () => {
    const v = view('2026-12-13T01:00:00', { kind: 'active', since: 0, until: new Date('2026-12-13T07:00:00').getTime(), breaksLeft: 1 });
    expect(v.clock).toBe('7:00 AM');
    expect(v.lockAction.locked).toBe(true);
    expect(v.lockAction.action).toBe('endTonight');
    expect(v.hero.value).toBe('7:00 AM');
    expect(v.secondary.map((s) => s.action)).toEqual(['takeBreak']);
  });

  it('always keeps the way out, even with no breaks left', () => {
    const v = view('2026-12-13T01:00:00', { kind: 'active', since: 0, until: null, breaksLeft: 0 });
    expect(v.lockAction.action).toBe('endTonight');
    expect(v.secondary).toEqual([]);
  });

  it('shows when a break ends', () => {
    const now = new Date('2026-12-13T00:20:00').getTime();
    const v = view('2026-12-13T00:20:00', { kind: 'overridden', until: now + 4 * 60_000, breaksLeft: 1 });
    expect(v.clock).toBe('12:24 AM');
    expect(v.lockAction.action).toBeNull();
    expect(v.hero.value).toBe('4 min');
  });

  it('routes the lock action to setup when Night Lock is not ready', () => {
    expect(view('2026-12-12T19:05:00', { kind: 'unauthorized', canAsk: true }).lockAction.action).toBe('allowScreenTime');
    expect(view('2026-12-12T19:05:00', { kind: 'unconfigured' }).lockAction.action).toBe('chooseApps');
    expect(view('2026-12-12T19:05:00', { kind: 'unavailable', reason: 'web' }).lockAction.action).toBeNull();
  });

  it('offers no lock action in the morning, when it would be refused', () => {
    const v = view('2026-12-13T08:15:00', scheduled);
    expect(v.hero.label).toBe('Good morning');
    expect(v.lockAction.action).toBeNull();
  });

  it('asks for nights when none are planned', () => {
    expect(view('2026-12-12T19:05:00', scheduled, { ...DEFAULT_ROUTINE, nights: [] }).primary?.action).toBe('chooseNights');
  });
});
