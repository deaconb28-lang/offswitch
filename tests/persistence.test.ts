jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
import { appReducer } from '../src/state/app';
import { DEFAULT_SAVED, parseSaved } from '../src/services/persistence';

describe('parseSaved', () => {
  it('starts fresh without data', () => {
    expect(parseSaved(null)).toEqual({ saved: DEFAULT_SAVED, corrupt: false });
  });

  it('round-trips a valid state', () => {
    const s = { ...DEFAULT_SAVED, onboarding: { status: 'complete' as const, at: 1 } };
    expect(parseSaved(JSON.stringify(s))).toEqual({ saved: s, corrupt: false });
  });

  it('flags unreadable data instead of silently trusting it', () => {
    expect(parseSaved('{oops').corrupt).toBe(true);
    expect(parseSaved(JSON.stringify({ version: 2 })).corrupt).toBe(true);
  });

  it('rejects an invalid routine', () => {
    const bad = { ...DEFAULT_SAVED, routine: { ...DEFAULT_SAVED.routine, bedtime: 23 * 60, wake: 23 * 60 + 10 } };
    expect(parseSaved(JSON.stringify(bad)).corrupt).toBe(true);
  });

  it('drops malformed records but keeps good ones', () => {
    const s = {
      ...DEFAULT_SAVED,
      nights: [{ id: 'a', start: 1, end: 2, endedBy: 'schedule', manual: false }, { id: 'b', start: 'x' }],
      sessions: [{ id: 's', programId: 'nope', startedAt: 1, elapsedMs: 1, completed: true }],
    };
    const { saved } = parseSaved(JSON.stringify(s));
    expect(saved.nights).toHaveLength(1);
    expect(saved.sessions).toHaveLength(0);
  });
});

describe('appReducer', () => {
  it('completes onboarding with the personalized routine', () => {
    const routine = { ...DEFAULT_SAVED.routine, bedtime: 22 * 60 };
    const s = appReducer(DEFAULT_SAVED, { type: 'completeOnboarding', at: 5, profile: { goals: ['wakeRested'], scroll: 'under45' }, routine });
    expect(s.onboarding).toEqual({ status: 'complete', at: 5 });
    expect(s.routine.bedtime).toBe(22 * 60);
  });

  it('returns the same object when merged nights are unchanged', () => {
    const n = { id: '1', start: 1, end: 2, endedBy: 'schedule' as const, manual: false };
    const s = appReducer(DEFAULT_SAVED, { type: 'mergeNights', nights: [n] });
    expect(appReducer(s, { type: 'mergeNights', nights: [n] })).toBe(s);
  });

  it('records a session once per id', () => {
    const rec = { id: 'x', programId: 'box' as const, startedAt: 1, elapsedMs: 2, completed: true };
    const s = appReducer(appReducer(DEFAULT_SAVED, { type: 'recordSession', session: rec }), { type: 'recordSession', session: rec });
    expect(s.sessions).toHaveLength(1);
  });

  it('resets to defaults', () => {
    expect(appReducer({ ...DEFAULT_SAVED, sessions: [] }, { type: 'reset' })).toBe(DEFAULT_SAVED);
  });
});
