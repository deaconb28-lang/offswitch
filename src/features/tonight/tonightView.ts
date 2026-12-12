import type { NightLock } from '../../domain/nightLock';
import type { Routine } from '../../domain/routine';
import type { TonightPhase } from '../../domain/scheduling';
import { programById } from '../../domain/programs';
import { formatDuration, formatTime, spokenDuration, WEEKDAY_SHORT } from '../../domain/time';

export type TonightAction = 'beginWindDown' | 'breathe' | 'lockNow' | 'takeBreak' | 'endTonight' | 'seeWeek' | 'chooseNights';

export type TonightView = {
  eyebrow: string;
  lead: string;
  emphasis: string;
  spoken: string;
  detail: string;
  /** Text shown inside the ring. */
  center: { label: string; value: string; caption: string };
  /** Countdown geometry 0…1: evening approaching bedtime, then the night elapsing. */
  ring: number;
  primary: { action: TonightAction; label: string };
  secondary: { action: TonightAction; label: string; subtle?: boolean }[];
  dim: boolean;
};

const EVENING_SPAN_MIN = 6 * 60;
const minutesBetween = (a: Date | number, b: Date | number) => (new Date(b).getTime() - new Date(a).getTime()) / 60_000;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function tonightView(now: Date, phase: TonightPhase, lock: NightLock, r: Routine): TonightView {
  const reset = `Start ${programById(r.sessionId).minutes}-min reset`;
  const eyebrow = `Tonight · ${WEEKDAY_SHORT[now.getDay()]} ${now.getDate()}`;
  const locked = lock.kind === 'active' || lock.kind === 'activating';
  const canLock = lock.kind === 'scheduled' || lock.kind === 'off';
  const lockNow = canLock ? [{ action: 'lockNow' as const, label: 'Lock apps now' }] : [];
  const nightEnd = phase.kind === 'night' || phase.kind === 'day' || phase.kind === 'windDown' ? phase.night.end : null;
  const nightRing = phase.kind === 'night' ? clamp01(minutesBetween(phase.night.start, now) / minutesBetween(phase.night.start, phase.night.end)) : 1;

  if (lock.kind === 'overridden') {
    const left = Math.max(1, Math.ceil(minutesBetween(now, lock.until)));
    return {
      eyebrow,
      lead: 'Back in',
      emphasis: `${left} min`,
      spoken: `Break. Night Lock resumes in ${spokenDuration(left)}.`,
      detail: `Night Lock resumes by itself. ${lock.breaksLeft === 1 ? 'One break' : `${lock.breaksLeft} breaks`} left tonight.`,
      center: { label: 'Break ends in', value: `${left} min`, caption: `Night Lock back at ${formatTime(new Date(lock.until))}` },
      ring: nightRing,
      primary: { action: 'breathe', label: 'Breathe instead' },
      secondary: [],
      dim: true,
    };
  }

  if (locked) {
    const until = lock.kind === 'active' && lock.until ? new Date(lock.until) : nightEnd;
    const breaks = lock.kind === 'active' && lock.breaksLeft > 0;
    return {
      eyebrow,
      lead: "Phone's off.",
      emphasis: 'Rest now.',
      spoken: `Night Lock is on${until ? ` until ${formatTime(until)}` : ''}.`,
      detail: 'Your feeds are quiet. Nothing else needs you tonight.',
      center: { label: 'Phone off until', value: until ? formatTime(until) : 'morning', caption: 'Night Lock is on' },
      ring: nightRing,
      primary: { action: 'breathe', label: 'Breathe' },
      secondary: [
        ...(breaks ? [{ action: 'takeBreak' as const, label: `Five-minute break · ${lock.breaksLeft} left` }] : []),
        { action: 'endTonight', label: 'End Night Lock for tonight', subtle: true },
      ],
      dim: true,
    };
  }

  switch (phase.kind) {
    case 'off':
      return {
        eyebrow,
        lead: 'No nights',
        emphasis: 'planned yet',
        spoken: 'No nights are planned.',
        detail: 'Choose the nights you want OffSwitch to quiet your phone.',
        center: { label: 'Night Lock', value: 'Off', caption: 'No nights planned' },
        ring: 0,
        primary: { action: 'chooseNights', label: 'Choose nights' },
        secondary: [],
        dim: false,
      };
    case 'day': {
      const mins = minutesBetween(now, phase.night.start);
      return {
        eyebrow,
        lead: 'Lights out in',
        emphasis: formatDuration(mins),
        spoken: `Lights out in ${spokenDuration(mins)}.`,
        detail: `Wind down from ${formatTime(phase.windDownAt)}. Your apps come back at ${formatTime(phase.night.end)}.`,
        center: { label: 'Night Lock in', value: formatDuration(mins), caption: `Lights out ${formatTime(phase.night.start)}` },
        ring: clamp01(1 - mins / EVENING_SPAN_MIN),
        primary: { action: 'beginWindDown', label: reset },
        secondary: lockNow,
        dim: false,
      };
    }
    case 'windDown': {
      const mins = minutesBetween(now, phase.night.start);
      return {
        eyebrow,
        lead: 'Time to',
        emphasis: 'wind down',
        spoken: `Time to wind down. Night Lock begins in ${spokenDuration(mins)}.`,
        detail: 'Put the phone down soon. A short reset makes it easier.',
        center: { label: 'Wind down · Night Lock in', value: formatDuration(mins), caption: `Lights out ${formatTime(phase.night.start)}` },
        ring: clamp01(1 - mins / EVENING_SPAN_MIN),
        primary: { action: 'beginWindDown', label: reset },
        secondary: lockNow,
        dim: false,
      };
    }
    case 'night':
      return {
        eyebrow,
        lead: "It's past",
        emphasis: 'bedtime',
        spoken: 'It is past bedtime and Night Lock is not on.',
        detail: `Night Lock isn't on. You can still quiet your apps until ${formatTime(phase.night.end)}.`,
        center: { label: 'Past bedtime', value: formatTime(now), caption: 'Night Lock is off' },
        ring: nightRing,
        primary: canLock ? { action: 'lockNow', label: 'Lock apps now' } : { action: 'breathe', label: 'Breathe' },
        secondary: canLock ? [{ action: 'breathe', label: 'Breathe first' }] : [],
        dim: true,
      };
    case 'morning':
      return {
        eyebrow: `Morning · ${WEEKDAY_SHORT[now.getDay()]} ${now.getDate()}`,
        lead: 'Good',
        emphasis: 'morning',
        spoken: 'Good morning.',
        detail: phase.next ? `Tonight, wind down from ${formatTime(new Date(phase.next.start.getTime() - r.windDownMinutes * 60_000))}.` : 'Here is how last night went.',
        center: { label: 'Good morning', value: phase.next ? formatTime(phase.next.start) : formatTime(now), caption: phase.next ? 'Next Night Lock' : 'Rise and shine' },
        ring: 1,
        primary: { action: 'seeWeek', label: 'See your week' },
        secondary: [],
        dim: false,
      };
  }
}
