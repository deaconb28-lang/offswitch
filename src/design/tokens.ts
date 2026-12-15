/**
 * Jet black, white type, one signal-blue accent (the rescue light).
 * Neutral surfaces with no blue tint; glass floats over smoke.
 */
export const color = {
  bg: '#000000',
  bgDeep: '#000000',
  surface: '#141417',
  raised: '#1C1C20',
  chip: 'rgba(255, 255, 255, 0.08)',
  hairline: 'rgba(255, 255, 255, 0.08)',
  hairlineStrong: 'rgba(255, 255, 255, 0.16)',
  text: '#F4F4F5',
  textDim: '#A1A1AA',
  textFaint: '#7E7E87',
  /** Ink: primary neutral controls (white pill, black label). */
  ink: '#F4F4F5',
  onInk: '#09090B',
  /** Signal blue: the hero number, active state, progress. Bright for text on black, strong for fills. */
  accent: '#3B82F6',
  accentStrong: '#2563EB',
  onAccent: '#FFFFFF',
  accentWash: 'rgba(37, 99, 235, 0.18)',
  /** Flare red: the trap and what it costs. Soft, never alarming. */
  red: '#F2555A',
  redWash: 'rgba(242, 85, 90, 0.24)',
  blueWash: 'rgba(59, 130, 246, 0.24)',
  danger: '#F2555A',
  sleep: '#93C5FD',
  glassFill: 'rgba(255, 255, 255, 0.06)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  scrim: 'rgba(0, 0, 0, 0.72)',
} as const;

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  /** Display: Bricolage Grotesque, used with restraint for statements and the one big number. */
  display: 'BricolageGrotesque_700Bold',
  extrabold: 'BricolageGrotesque_800ExtraBold',
  /** Dispatch-log face for times and labels. */
  mono: 'MartianMono_400Regular',
  monoBold: 'MartianMono_600SemiBold',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
/** Concentric radii: inner = max(4, outer - padding). */
export const radius = { xs: 6, sm: 12, md: 18, lg: 28, pill: 999 } as const;
export const SCREEN_PADDING = 20;
/** Room a floating tab bar needs at the bottom of a tab screen. */
export const TAB_CLEARANCE = 96;
