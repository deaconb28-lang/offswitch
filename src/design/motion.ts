import { withSpring, type WithSpringConfig } from 'react-native-reanimated';

/** Spring presets (stiffness, damping) from the d3motion-pro skill. Never linear for physical UI. */
export const SPRING = {
  /** Pointer tracking: no overshoot, no lag. */
  follow: { stiffness: 900, damping: 50, mass: 1 },
  /** Landing on a value: one subtle overshoot. */
  settle: { stiffness: 280, damping: 22, mass: 1 },
  /** Large panels and layout shifts. */
  soft: { stiffness: 260, damping: 24, mass: 1 },
  /** Icon or badge pop on selection. */
  pop: { stiffness: 520, damping: 16, mass: 1 },
  /** Opacity and small slides. */
  fade: { stiffness: 420, damping: 32, mass: 1 },
} as const satisfies Record<string, WithSpringConfig>;

export const spring = (to: number, preset: keyof typeof SPRING = 'settle') => {
  'worklet';
  return withSpring(to, SPRING[preset]);
};
