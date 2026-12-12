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
    expect(v.switch).toEqual({ off: false, action: 'lockNow', caption: 'Flip down to switch your phone off now' });
    expect(v.primary?.action).toBe('beginWindDown');
  });

  it('flips up to end tonight while locked, and offers remaining breaks', () => {
    const v = view('2026-12-13T01:00:00', { kind: 'active', since: 0, until: new Date('2026-12-13T07:00:00').getTime(), breaksLeft: 1 });
    expect(v.clock).toBe('7:00 AM');
    expect(v.switch.off).toBe(true);
    expect(v.switch.action).toBe('endTonight');
    expect(v.secondary.map((s) => s.action)).toEqual(['takeBreak']);
  });

  it('always keeps the way out, even with no breaks left', () => {
    const v = view('2026-12-13T01:00:00', { kind: 'active', since: 0, until: null, breaksLeft: 0 });
    expect(v.switch.action).toBe('endTonight');
    expect(v.secondary).toEqual([]);
  });

  it('shows when a break ends', () => {
    const now = new Date('2026-12-13T00:20:00').getTime();
    const v = view('2026-12-13T00:20:00', { kind: 'overridden', until: now + 4 * 60_000, breaksLeft: 1 });
    expect(v.clock).toBe('12:24 AM');
    expect(v.switch.action).toBeNull();
  });

  it('routes the switch to setup when Night Lock is not ready', () => {
    expect(view('2026-12-12T19:05:00', { kind: 'unauthorized', canAsk: true }).switch.action).toBe('allowScreenTime');
    expect(view('2026-12-12T19:05:00', { kind: 'unconfigured' }).switch.action).toBe('chooseApps');
    expect(view('2026-12-12T19:05:00', { kind: 'unavailable', reason: 'web' }).switch.action).toBeNull();
  });

  it('asks for nights when none are planned', () => {
    expect(view('2026-12-12T19:05:00', scheduled, { ...DEFAULT_ROUTINE, nights: [] }).primary?.action).toBe('chooseNights');
  });
});
