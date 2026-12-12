import { deriveNightLock, type NativeNightStatus } from '../src/domain/nightLock';
import { DEFAULT_ROUTINE } from '../src/domain/routine';

const now = new Date('2026-12-11T20:00:00');
const base: NativeNightStatus = {
  authorization: 'approved',
  selection: { apps: 3, categories: 1, domains: 0 },
  scheduledNights: 7,
  shielding: false,
  shieldedSince: null,
  activeUntil: null,
  breakUntil: null,
  breaksUsed: 0,
  lastError: null,
};
const derive = (o: Partial<NativeNightStatus>, pending = false) => deriveNightLock({ ...base, ...o }, DEFAULT_ROUTINE, now, pending);

describe('deriveNightLock', () => {
  it('is unavailable when the platform cannot shield apps', () => {
    expect(deriveNightLock({ unavailable: 'web' }, DEFAULT_ROUTINE, now, false)).toEqual({ kind: 'unavailable', reason: 'web' });
  });

  it('distinguishes askable from denied authorization', () => {
    expect(derive({ authorization: 'notDetermined' })).toEqual({ kind: 'unauthorized', canAsk: true });
    expect(derive({ authorization: 'denied' })).toEqual({ kind: 'unauthorized', canAsk: false });
  });

  it('never reports active or scheduled without authorization, even if shields linger', () => {
    expect(derive({ authorization: 'denied', shielding: true }).kind).toBe('unauthorized');
  });

  it('requires a selection', () => {
    expect(derive({ selection: { apps: 0, categories: 0, domains: 0 } }).kind).toBe('unconfigured');
  });

  it('surfaces scheduling failures', () => {
    expect(derive({ lastError: 'intervalTooShort' })).toEqual({ kind: 'failed', message: 'intervalTooShort' });
  });

  it('reports scheduled with the next night', () => {
    const lock = derive({});
    expect(lock.kind).toBe('scheduled');
    if (lock.kind === 'scheduled') expect(lock.next?.evening).toBe('2026-12-11');
  });

  it('reports off when nothing is registered', () => {
    expect(derive({ scheduledNights: 0 }).kind).toBe('off');
  });

  it('reports active and remaining breaks', () => {
    expect(derive({ shielding: true, shieldedSince: 1, activeUntil: 2, breaksUsed: 1 })).toEqual({
      kind: 'active',
      since: 1,
      until: 2,
      breaksLeft: 1,
    });
  });

  it('reports a temporary override while a break is running', () => {
    const until = now.getTime() + 60_000;
    expect(derive({ shielding: false, breakUntil: until, breaksUsed: 2 })).toEqual({ kind: 'overridden', until, breaksLeft: 0 });
  });

  it('ignores an expired break', () => {
    expect(derive({ shielding: true, breakUntil: now.getTime() - 1 }).kind).toBe('active');
  });

  it('shows activating while a native call is in flight', () => {
    expect(derive({}, true).kind).toBe('activating');
  });
});
