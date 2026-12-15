import type { NightLock } from '../../domain/nightLock';
import { programById } from '../../domain/programs';
import type { Routine } from '../../domain/routine';
import type { TonightPhase } from '../../domain/scheduling';
import { formatDuration, formatTime, spokenDuration } from '../../domain/time';

export type TonightAction =
  | 'beginWindDown'
  | 'breathe'
  | 'lockNow'
  | 'takeBreak'
  | 'endTonight'
  | 'seeWeek'
  | 'chooseNights'
  | 'allowScreenTime'
  | 'chooseApps';

export type TonightView = {
  label: string;
  /** The single time that matters right now. */
  clock: string;
  line: string;
  spoken: string;
  /** The lock action offered as a quiet secondary button, if any. */
  lockAction: { locked: boolean; action: TonightAction | null; label: string };
  /** Text over the hero art. */
  hero: { label: string; value: string; sub: string };
  primary: { action: TonightAction; label: string } | null;
  secondary: { action: TonightAction; label: string }[];
};

const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const minutesBetween = (a: Date | number, b: Date | number) => (new Date(b).getTime() - new Date(a).getTime()) / 60_000;

/** What the app can do about the lock while the phone is still on. */
function unlockedAction(lock: NightLock): { action: TonightAction | null; label: string } {
  switch (lock.kind) {
    case 'scheduled':
    case 'off':
      return { action: 'lockNow', label: 'Lock apps now' };
    case 'unauthorized':
      return lock.canAsk ? { action: 'allowScreenTime', label: 'Allow Screen Time' } : { action: null, label: '' };
    case 'unconfigured':
      return { action: 'chooseApps', label: 'Choose apps to quiet' };
    default:
      return { action: null, label: '' };
  }
}

export function tonightView(now: Date, phase: TonightPhase, lock: NightLock, r: Routine): TonightView {
  const program = programById(r.sessionId);
  const windDown = { action: 'beginWindDown' as const, label: `Start wind-down · ${program.minutes} min` };
  const weekday = WEEKDAY_LONG[now.getDay()];

  if (lock.kind === 'overridden') {
    const left = Math.max(1, Math.ceil(minutesBetween(now, lock.until)));
    const back = formatTime(new Date(lock.until));
    return {
      label: `${weekday} night · break`,
      clock: back,
      line: `You're on a ${left}-minute break. Your phone switches back off at ${back}.`,
      spoken: `Break. Night Lock switches back on in ${spokenDuration(left)}.`,
      lockAction: { locked: false, action: null, label: '' },
      hero: { label: 'Apps back on for', value: `${left} min`, sub: `Night Lock returns at ${back}` },
      primary: { action: 'breathe', label: 'Breathe instead' },
      secondary: [],
    };
  }

  if (lock.kind === 'active' || lock.kind === 'activating') {
    const until = lock.kind === 'active' && lock.until ? new Date(lock.until) : phase.kind === 'night' ? phase.night.end : null;
    const breaks = lock.kind === 'active' ? lock.breaksLeft : 0;
    return {
      label: 'Phone off until',
      clock: until ? formatTime(until) : 'Morning',
      line: 'Your apps are switched off for the night. They come back on their own.',
      spoken: `Night Lock is on${until ? ` until ${formatTime(until)}` : ''}.`,
      lockAction: { locked: true, action: 'endTonight', label: 'Turn apps back on tonight' },
      hero: { label: 'Phone off until', value: until ? formatTime(until) : 'morning', sub: 'Rest now. Nothing else needs you.' },
      primary: { action: 'breathe', label: 'Breathe' },
      secondary: breaks > 0 ? [{ action: 'takeBreak', label: `Five-minute break · ${breaks} left` }] : [],
    };
  }

  const flip = unlockedAction(lock);
  switch (phase.kind) {
    case 'off':
      return {
        label: 'No nights planned',
        clock: '--:--',
        line: 'Choose which nights OffSwitch should switch your phone off.',
        spoken: 'No nights are planned.',
        lockAction: { locked: false, ...flip },
        hero: { label: 'Night Lock', value: 'Off', sub: 'No nights planned yet' },
        primary: { action: 'chooseNights', label: 'Choose nights' },
        secondary: [],
      };
    case 'day':
    case 'windDown': {
      const mins = minutesBetween(now, phase.night.start);
      const at = formatTime(phase.night.start);
      return {
        label: `${weekday} night`,
        clock: at,
        line:
          phase.kind === 'windDown'
            ? `Time to wind down. Your phone switches off in ${formatDuration(mins)}.`
            : `Your phone switches off in ${formatDuration(mins)}. Wind down from ${formatTime(phase.windDownAt)}.`,
        spoken: `Your phone switches off at ${at}, in ${spokenDuration(mins)}.`,
        lockAction: { locked: false, ...flip },
        hero: { label: phase.kind === 'windDown' ? 'Time to wind down' : 'Phone off in', value: formatDuration(mins), sub: `at ${at} · until ${formatTime(phase.night.end)}` },
        primary: windDown,
        secondary: [],
      };
    }
    case 'night':
      return {
        label: 'Past bedtime',
        clock: formatTime(phase.night.end),
        line: `Night Lock isn't on. You can still lock your apps until ${formatTime(phase.night.end)}.`,
        spoken: 'It is past bedtime and Night Lock is not on.',
        lockAction: { locked: false, ...flip },
        hero: { label: 'Past bedtime', value: formatTime(now), sub: `Lock apps until ${formatTime(phase.night.end)}` },
        primary: { action: 'breathe', label: 'Breathe' },
        secondary: [],
      };
    case 'morning': {
      const next = phase.next ? formatTime(phase.next.start) : null;
      return {
        label: 'Good morning',
        clock: next ?? formatTime(now),
        line: next ? `Your phone is back on. Tonight it switches off at ${next}.` : 'Your phone is back on.',
        spoken: 'Good morning.',
        lockAction: { locked: false, action: null, label: '' },
        hero: { label: 'Good morning', value: next ?? formatTime(now), sub: next ? 'Phone off again tonight' : 'Your phone is back on' },
        primary: { action: 'seeWeek', label: 'See your week' },
        secondary: [],
      };
    }
  }
}
