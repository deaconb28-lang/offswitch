export const PREPARE_MS = 3_000;
export const SETTLE_MS = 2_400;

export type PauseReason = 'user' | 'background' | 'interruption';

export type SessionState =
  | { status: 'idle' }
  | { status: 'preparing'; readyAt: number }
  | { status: 'running'; startedAt: number; pausedMs: number }
  | { status: 'paused'; startedAt: number; pausedMs: number; pausedAt: number; reason: PauseReason }
  | { status: 'completing'; finishedAt: number }
  | { status: 'completed'; elapsedMs: number }
  | { status: 'interrupted'; elapsedMs: number };

export type SessionEvent =
  | { type: 'prepare'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'pause'; now: number; reason: PauseReason }
  | { type: 'resume'; now: number }
  | { type: 'end'; now: number };

export function elapsedMs(s: SessionState, now: number, totalMs: number): number {
  switch (s.status) {
    case 'running':
      return Math.min(totalMs, Math.max(0, now - s.startedAt - s.pausedMs));
    case 'paused':
      return Math.min(totalMs, Math.max(0, s.pausedAt - s.startedAt - s.pausedMs));
    case 'completing':
      return totalMs;
    case 'completed':
    case 'interrupted':
      return s.elapsedMs;
    default:
      return 0;
  }
}

export function reduceSession(s: SessionState, e: SessionEvent, totalMs: number): SessionState {
  switch (s.status) {
    case 'idle':
      return e.type === 'prepare' ? { status: 'preparing', readyAt: e.now + PREPARE_MS } : s;
    case 'preparing':
      if (e.type === 'end') return { status: 'idle' };
      if (e.type === 'tick' && e.now >= s.readyAt) return { status: 'running', startedAt: s.readyAt, pausedMs: 0 };
      return s;
    case 'running':
      if (e.type === 'pause') return { ...s, status: 'paused', pausedAt: e.now, reason: e.reason };
      if (e.type === 'end') return { status: 'interrupted', elapsedMs: elapsedMs(s, e.now, totalMs) };
      if (e.type === 'tick' && elapsedMs(s, e.now, totalMs) >= totalMs) return { status: 'completing', finishedAt: e.now };
      return s;
    case 'paused':
      if (e.type === 'resume')
        return { status: 'running', startedAt: s.startedAt, pausedMs: s.pausedMs + Math.max(0, e.now - s.pausedAt) };
      if (e.type === 'end') return { status: 'interrupted', elapsedMs: elapsedMs(s, e.now, totalMs) };
      return s;
    case 'completing':
      return e.type === 'tick' && e.now >= s.finishedAt + SETTLE_MS ? { status: 'completed', elapsedMs: totalMs } : s;
    case 'completed':
    case 'interrupted':
      return s;
  }
}

export const isLive = (s: SessionState) => s.status === 'preparing' || s.status === 'running' || s.status === 'completing';
