export type ProgramId = 'rescue' | 'slow-exhale' | 'box' | 'four-seven-eight' | 'body-scan';
export type BreathKind = 'in' | 'holdFull' | 'out' | 'holdEmpty';
export type BreathStep = { kind: BreathKind; seconds: number };
/** One stage of the Rescue: its length, the breath rhythm the orb follows, and optional spoken prompts. */
export type RescuePhase = { id: 'slow' | 'breathe' | 'drop'; seconds: number; steps: readonly BreathStep[]; prompts: readonly string[] };
export type Guide =
  | { kind: 'breath'; steps: readonly BreathStep[] }
  | { kind: 'scan'; stepSeconds: number; prompts: readonly string[] }
  | { kind: 'rescue'; phases: readonly RescuePhase[] };

export type Program = {
  id: ProgramId;
  title: string;
  pattern: string;
  summary: string;
  minutes: number;
  premium: boolean;
  guide: Guide;
};

const breath = (...pairs: [BreathKind, number][]): Guide => ({
  kind: 'breath',
  steps: pairs.map(([kind, seconds]) => ({ kind, seconds })),
});

export const PROGRAMS: readonly Program[] = [
  {
    id: 'rescue',
    title: 'Rescue',
    pattern: 'Slow down · breathe · lights out',
    summary: 'Three minutes from the feed to the pillow, then your apps stay off until morning.',
    minutes: 3,
    premium: true,
    guide: {
      kind: 'rescue',
      phases: [
        { id: 'slow', seconds: 48, steps: [{ kind: 'in', seconds: 3 }, { kind: 'out', seconds: 3 }], prompts: [] },
        { id: 'breathe', seconds: 70, steps: [{ kind: 'in', seconds: 4 }, { kind: 'out', seconds: 6 }], prompts: [] },
        {
          id: 'drop',
          seconds: 60,
          steps: [{ kind: 'in', seconds: 5 }, { kind: 'out', seconds: 7 }],
          prompts: ['Let your eyes get heavy.', 'Put the phone face down.', 'Lights out. Sleep well.'],
        },
      ],
    },
  },
  {
    id: 'slow-exhale',
    title: 'Slow Exhale',
    pattern: '4 in · 6 out',
    summary: 'A longer out-breath tells your body the day is over.',
    minutes: 5,
    premium: false,
    guide: breath(['in', 4], ['out', 6]),
  },
  {
    id: 'box',
    title: 'Box Breath',
    pattern: '4 · 4 · 4 · 4',
    summary: 'Four even sides. Steady when your thoughts are racing.',
    minutes: 4,
    premium: true,
    guide: breath(['in', 4], ['holdFull', 4], ['out', 4], ['holdEmpty', 4]),
  },
  {
    id: 'four-seven-eight',
    title: 'Long Release',
    pattern: '4 in · 7 hold · 8 out',
    summary: 'A deep hold and a long release for heavy, sleepy limbs.',
    minutes: 4,
    premium: true,
    guide: breath(['in', 4], ['holdFull', 7], ['out', 8]),
  },
  {
    id: 'body-scan',
    title: 'Body Scan',
    pattern: 'Guided · head to heel',
    summary: 'Move slowly through your body and let each part go heavy.',
    minutes: 8,
    premium: true,
    guide: {
      kind: 'scan',
      stepSeconds: 45,
      prompts: [
        'Settle into a position you could stay in. Let the bed take your weight.',
        'Notice your breath without changing it. Let it arrive and leave.',
        'Bring your attention to your forehead and eyes. Let them soften.',
        'Unclench your jaw. Let your tongue rest away from your teeth.',
        'Let your shoulders drop away from your ears.',
        'Feel your arms grow heavy, from your elbows to your fingertips.',
        'Notice your chest and belly rising and falling on their own.',
        'Let your hips and lower back sink a little deeper.',
        'Feel the weight of your legs, all the way down to your heels.',
        'Your whole body is heavy and warm. There is nothing left to do tonight.',
      ],
    },
  },
];

export const programById = (id: ProgramId): Program => PROGRAMS.find((p) => p.id === id) ?? PROGRAMS[0];
export const isProgramId = (v: unknown): v is ProgramId => PROGRAMS.some((p) => p.id === v);

/** The scan's orb follows a gentle 5-in / 5-out rhythm. */
const SCAN_RHYTHM: readonly BreathStep[] = [
  { kind: 'in', seconds: 5 },
  { kind: 'out', seconds: 5 },
];

/** The Rescue's rhythm laid end to end: each phase repeats its steps to fill its time. */
function rescueSteps(phases: readonly RescuePhase[]): BreathStep[] {
  return phases.flatMap((ph) => {
    const cycle = cycleSeconds(ph.steps);
    return Array.from({ length: Math.max(1, Math.round(ph.seconds / cycle)) }, () => ph.steps).flat();
  });
}

export const rhythmOf = (g: Guide): readonly BreathStep[] => (g.kind === 'breath' ? g.steps : g.kind === 'rescue' ? rescueSteps(g.phases) : SCAN_RHYTHM);
const cycleSeconds = (steps: readonly BreathStep[]) => steps.reduce((s, x) => s + x.seconds, 0);

export function totalSeconds(p: Program): number {
  if (p.guide.kind === 'scan') return p.guide.stepSeconds * p.guide.prompts.length;
  if (p.guide.kind === 'rescue') return cycleSeconds(rescueSteps(p.guide.phases));
  const cycle = cycleSeconds(p.guide.steps);
  return Math.max(1, Math.round((p.minutes * 60) / cycle)) * cycle;
}

/** Flat numeric plan the UI thread can evaluate every frame without allocation. */
export type OrbPlan = { durations: number[]; from: number[]; to: number[]; cycle: number };

const LEVEL: Record<BreathKind, [number, number]> = { in: [0, 1], holdFull: [1, 1], out: [1, 0], holdEmpty: [0, 0] };

export function orbPlan(g: Guide): OrbPlan {
  const steps = rhythmOf(g);
  return {
    durations: steps.map((s) => s.seconds),
    from: steps.map((s) => LEVEL[s.kind][0]),
    to: steps.map((s) => LEVEL[s.kind][1]),
    cycle: cycleSeconds(steps),
  };
}

/** Breath level 0…1 at `elapsed` seconds. Pure, allocation-free, runs as a worklet. */
export function orbLevel(plan: OrbPlan, elapsed: number): number {
  'worklet';
  let t = elapsed % plan.cycle;
  for (let i = 0; i < plan.durations.length; i++) {
    const d = plan.durations[i];
    if (t < d) {
      const eased = 0.5 - Math.cos(Math.PI * (t / d)) / 2;
      return plan.from[i] + (plan.to[i] - plan.from[i]) * eased;
    }
    t -= d;
  }
  return plan.from[0];
}

export const BREATH_LABEL: Record<BreathKind, string> = {
  in: 'Breathe in',
  holdFull: 'Hold',
  out: 'Breathe out',
  holdEmpty: 'Rest',
};

export type Cue = { key: string; label: string; detail: string | null; kind: BreathKind; secondsLeft: number };

/** What to show and announce at `elapsed` seconds. `key` changes exactly when the cue changes. */
/** The Rescue phase at `elapsed` seconds, and seconds into it. */
export function rescuePhaseAt(phases: readonly RescuePhase[], elapsed: number): { phase: RescuePhase; at: number } {
  let t = Math.max(0, elapsed);
  for (const phase of phases) {
    const len = cycleSeconds(phase.steps) * Math.max(1, Math.round(phase.seconds / cycleSeconds(phase.steps)));
    if (t < len) return { phase, at: t };
    t -= len;
  }
  const last = phases[phases.length - 1];
  return { phase: last, at: last.seconds };
}

/** The haptic pulse in the Rescue's first phase slows from 90 to 60 beats a minute. */
export function pulseIntervalMs(at: number, phaseSeconds: number): number {
  const p = Math.min(1, Math.max(0, at / phaseSeconds));
  return Math.round(60_000 / (90 - 30 * p));
}

export function cueAt(p: Program, elapsed: number): Cue {
  if (p.guide.kind === 'rescue') {
    const { phase, at } = rescuePhaseAt(p.guide.phases, elapsed);
    const cycle = cycleSeconds(phase.steps);
    const n = Math.floor(at / cycle);
    let t = at - n * cycle;
    let i = 0;
    while (i < phase.steps.length - 1 && t >= phase.steps[i].seconds) t -= phase.steps[i++].seconds;
    const step = phase.steps[i];
    const secondsLeft = Math.max(1, Math.ceil(step.seconds - t));
    if (phase.id === 'drop' && phase.prompts.length) {
      const k = Math.min(phase.prompts.length - 1, Math.floor(at / (phase.seconds / phase.prompts.length)));
      return { key: `drop-${k}`, label: phase.prompts[k], detail: null, kind: step.kind, secondsLeft };
    }
    if (phase.id === 'slow') return { key: `slow-${n}-${i}`, label: 'Slow down', detail: 'Follow the pulse', kind: step.kind, secondsLeft };
    return { key: `breathe-${n}-${i}`, label: BREATH_LABEL[step.kind], detail: null, kind: step.kind, secondsLeft };
  }
  const steps = rhythmOf(p.guide);
  const cycle = cycleSeconds(steps);
  const cycleIndex = Math.floor(elapsed / cycle);
  let t = elapsed - cycleIndex * cycle;
  let i = 0;
  while (i < steps.length - 1 && t >= steps[i].seconds) t -= steps[i++].seconds;
  const step = steps[i];
  const secondsLeft = Math.max(1, Math.ceil(step.seconds - t));
  if (p.guide.kind === 'scan') {
    const n = Math.min(p.guide.prompts.length - 1, Math.floor(elapsed / p.guide.stepSeconds));
    return { key: `scan-${n}`, label: p.guide.prompts[n], detail: BREATH_LABEL[step.kind], kind: step.kind, secondsLeft };
  }
  return { key: `${cycleIndex}-${i}`, label: BREATH_LABEL[step.kind], detail: null, kind: step.kind, secondsLeft };
}
