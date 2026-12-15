import { cueAt, orbLevel, orbPlan, programById, PROGRAMS, pulseIntervalMs, totalSeconds } from '../src/domain/programs';
import { elapsedMs, PREPARE_MS, reduceSession, SETTLE_MS, type SessionEvent, type SessionState } from '../src/domain/session';

const TOTAL = 60_000;
const run = (events: SessionEvent[], from: SessionState = { status: 'idle' }) =>
  events.reduce((s, e) => reduceSession(s, e, TOTAL), from);

describe('session state machine', () => {
  it('prepares, runs, settles and completes on one clock', () => {
    let s = run([{ type: 'prepare', now: 0 }]);
    expect(s).toEqual({ status: 'preparing', readyAt: PREPARE_MS });
    s = run([{ type: 'tick', now: PREPARE_MS - 1 }], s);
    expect(s.status).toBe('preparing');
    s = run([{ type: 'tick', now: PREPARE_MS + 10 }], s);
    expect(s).toEqual({ status: 'running', startedAt: PREPARE_MS, pausedMs: 0 });
    expect(elapsedMs(s, PREPARE_MS + 10, TOTAL)).toBe(10);
    s = run([{ type: 'tick', now: PREPARE_MS + TOTAL }], s);
    expect(s.status).toBe('completing');
    s = run([{ type: 'tick', now: PREPARE_MS + TOTAL + SETTLE_MS }], s);
    expect(s).toEqual({ status: 'completed', elapsedMs: TOTAL });
  });

  it('excludes paused time so the clock and animation never diverge', () => {
    const s = run([
      { type: 'prepare', now: 0 },
      { type: 'tick', now: PREPARE_MS },
      { type: 'pause', now: PREPARE_MS + 10_000, reason: 'background' },
      { type: 'tick', now: PREPARE_MS + 500_000 },
      { type: 'resume', now: PREPARE_MS + 40_000 },
    ]);
    expect(s).toEqual({ status: 'running', startedAt: PREPARE_MS, pausedMs: 30_000 });
    expect(elapsedMs(s, PREPARE_MS + 45_000, TOTAL)).toBe(15_000);
  });

  it('does not complete while paused', () => {
    const s = run([
      { type: 'prepare', now: 0 },
      { type: 'tick', now: PREPARE_MS },
      { type: 'pause', now: PREPARE_MS + 1_000, reason: 'user' },
      { type: 'tick', now: PREPARE_MS + TOTAL * 3 },
    ]);
    expect(s.status).toBe('paused');
    expect(elapsedMs(s, PREPARE_MS + TOTAL * 3, TOTAL)).toBe(1_000);
  });

  it('records partial progress when ended early', () => {
    const s = run([
      { type: 'prepare', now: 0 },
      { type: 'tick', now: PREPARE_MS },
      { type: 'end', now: PREPARE_MS + 12_000 },
    ]);
    expect(s).toEqual({ status: 'interrupted', elapsedMs: 12_000 });
  });

  it('returns to idle when cancelled during preparation', () => {
    expect(run([{ type: 'prepare', now: 0 }, { type: 'end', now: 100 }])).toEqual({ status: 'idle' });
  });

  it('ignores events in terminal states', () => {
    const done: SessionState = { status: 'completed', elapsedMs: TOTAL };
    expect(run([{ type: 'resume', now: 1 }, { type: 'prepare', now: 2 }], done)).toBe(done);
  });
});

describe('programs', () => {
  it('fill whole breath cycles', () => {
    const p = programById('four-seven-eight');
    expect(totalSeconds(p) % 19).toBe(0);
    expect(totalSeconds(programById('body-scan'))).toBe(450);
  });

  it('orb level follows inhale, hold and exhale', () => {
    const plan = orbPlan(programById('box').guide);
    expect(orbLevel(plan, 0)).toBeCloseTo(0);
    expect(orbLevel(plan, 2)).toBeCloseTo(0.5);
    expect(orbLevel(plan, 6)).toBeCloseTo(1);
    expect(orbLevel(plan, 10)).toBeCloseTo(0.5);
    expect(orbLevel(plan, 14)).toBeCloseTo(0);
    expect(orbLevel(plan, 16)).toBeCloseTo(0);
  });

  it('cue keys change exactly at step boundaries', () => {
    const p = programById('slow-exhale');
    expect(cueAt(p, 0)).toMatchObject({ label: 'Breathe in', secondsLeft: 4 });
    expect(cueAt(p, 3.9).key).toBe(cueAt(p, 0).key);
    expect(cueAt(p, 4)).toMatchObject({ label: 'Breathe out', secondsLeft: 6 });
    expect(cueAt(p, 10).key).toBe('1-0');
  });

  it('body scan advances prompts every step', () => {
    const p = programById('body-scan');
    expect(cueAt(p, 0).key).toBe('scan-0');
    expect(cueAt(p, 46).key).toBe('scan-1');
    expect(cueAt(p, 10_000).key).toBe('scan-9');
  });

  it('every program has a non-zero duration', () => {
    for (const p of PROGRAMS) expect(totalSeconds(p)).toBeGreaterThan(0);
  });
});

describe('rescue program', () => {
  const rescue = programById('rescue');
  it('runs slow-down, breathe, then lights out, about three minutes in all', () => {
    expect(totalSeconds(rescue)).toBe(178);
    expect(cueAt(rescue, 2).key.startsWith('slow')).toBe(true);
    expect(cueAt(rescue, 2).label).toBe('Slow down');
    expect(cueAt(rescue, 60).label).toMatch(/Breathe (in|out)/);
    expect(cueAt(rescue, 125).key).toBe('drop-0');
    expect(cueAt(rescue, 177).label).toBe('Lights out. Sleep well.');
  });
  it('slows the pulse from 90 to 60 a minute across the first phase', () => {
    expect(pulseIntervalMs(0, 48)).toBe(667);
    expect(pulseIntervalMs(48, 48)).toBe(1000);
    expect(pulseIntervalMs(24, 48)).toBe(800);
  });
  it('lays the orb rhythm end to end so it never repeats out of phase', () => {
    expect(orbPlan(rescue.guide).cycle).toBe(178);
  });
});
