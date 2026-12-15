import type { NightLock } from '../../domain/nightLock';
import { programById } from '../../domain/programs';
import type { Routine } from '../../domain/routine';
import type { TonightPhase } from '../../domain/scheduling';
import { formatDuration, formatTime, spokenDuration } from '../../domain/time';

export type TonightAction =
  | 'beginWindDown'
  | 'breathe'
  | 'rescueNow'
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

/** Setup the rescue still needs before it can switch apps off, if any. */
function unlockedAction(lock: NightLock): { action: TonightAction | null; label: string } {
  switch (lock.kind) {
    case 'unauthorized':
      return lock.canAsk ? { action: 'allowScreenTime', label: 'Allow Screen Time' } : { action: null, label: '' };
    case 'unconfigured':
      return { action: 'chooseApps', label: 'Choose apps to switch off' };
    default:
      return { action: null, label: '' };
  }
}

export function tonightView(now: Date, phase: TonightPhase, lock: NightLock, r: Routine): TonightView {
  const program = programById(r.sessionId);
  const windDown = { action: 'beginWindDown' as const, label: `Unwind first · ${program.minutes} min` };
  const rescue = { action: 'rescueNow' as const, label: 'Rescue me now' };
  const weekday = WEEKDAY_LONG[now.getDay()];

  if (lock.kind === 'overridden') {
    const left = Math.max(1, Math.ceil(minutesBetween(now, lock.until)));
    const back = formatTime(new Date(lock.until));
    return {
      label: `${weekday} night · break`,
      clock: back,
      line: `You're on a ${left}-minute break. Your phone switches back off at ${back}.`,
      spoken: `Break. Your rescue resumes in ${spokenDuration(left)}.`,
      lockAction: { locked: false, action: null, label: '' },
      hero: { label: 'Break ends in', value: `${left} min`, sub: `Your rescue resumes at ${back}` },
      primary: { action: 'breathe', label: 'Breathe instead' },
      secondary: [],
    };
  }

  if (lock.kind === 'active' || lock.kind === 'activating') {
    const until = lock.kind === 'active' && lock.until ? new Date(lock.until) : phase.kind === 'night' ? phase.night.end : null;
    const breaks = lock.kind === 'active' ? lock.breaksLeft : 0;
    return {
      label: 'Rescued until',
      clock: until ? formatTime(until) : 'Morning',
      line: 'Your apps are off for the night. They come back on their own.',
      spoken: `Rescued${until ? ` until ${formatTime(until)}` : ''}. Your apps are off.`,
      lockAction: { locked: true, action: 'endTonight', label: 'Turn apps back on tonight' },
      hero: { label: 'Rescued until', value: until ? formatTime(until) : 'morning', sub: 'You\u2019re out. Rest now.' },
      primary: { action: 'breathe', label: 'Breathe' },
      secondary: breaks > 0 ? [{ action: 'takeBreak', label: `Five-minute break · ${breaks} left` }] : [],
    };
  }

  const flip = unlockedAction(lock);
  switch (phase.kind) {
    case 'off':
      return {
        label: 'No rescue nights',
        clock: '--:--',
        line: 'Choose which nights OffSwitch should come get you.',
        spoken: 'No rescue nights are set.',
        lockAction: { locked: false, ...flip },
        hero: { label: 'Nightly rescue', value: 'Off', sub: 'No rescue nights set yet' },
        primary: { action: 'chooseNights', label: 'Choose rescue nights' },
        secondary: [rescue],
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
            ? `Your rescue starts in ${formatDuration(mins)}. Time to unwind.`
            : `Your rescue starts in ${formatDuration(mins)}. Unwind from ${formatTime(phase.windDownAt)}.`,
        spoken: `Your rescue starts at ${at}, in ${spokenDuration(mins)}.`,
        lockAction: { locked: false, ...flip },
        hero: { label: phase.kind === 'windDown' ? 'Rescue soon' : 'Rescue in', value: formatDuration(mins), sub: `at ${at} · phone back at ${formatTime(phase.night.end)}` },
        primary: rescue,
        secondary: [windDown],
      };
    }
    case 'night':
      return {
        label: 'Past your rescue time',
        clock: formatTime(phase.night.end),
        line: `Still up? A rescue switches your apps off until ${formatTime(phase.night.end)}.`,
        spoken: 'It is past your rescue time and your apps are still on.',
        lockAction: { locked: false, ...flip },
        hero: { label: 'Still up?', value: formatTime(now), sub: `Three minutes, then apps off until ${formatTime(phase.night.end)}` },
        primary: rescue,
        secondary: [],
      };
    case 'morning': {
      const next = phase.next ? formatTime(phase.next.start) : null;
      return {
        label: 'Good morning',
        clock: next ?? formatTime(now),
        line: next ? `Your phone is back. Tonight's rescue starts at ${next}.` : 'Your phone is back.',
        spoken: 'Good morning.',
        lockAction: { locked: false, action: null, label: '' },
        hero: { label: 'Good morning', value: next ?? formatTime(now), sub: next ? 'Tonight\u2019s rescue' : 'Your phone is back' },
        primary: { action: 'seeWeek', label: 'See your record' },
        secondary: [],
      };
    }
  }
}
