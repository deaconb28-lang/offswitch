export const color = {
  bgTop: '#1D2539',
  bg: '#111728',
  bgDeep: '#0A0E19',
  dune: '#18203A',
  surface: 'rgba(34, 43, 66, 0.72)',
  surfaceSolid: '#1C2438',
  raised: 'rgba(52, 62, 90, 0.85)',
  hairline: 'rgba(255, 214, 170, 0.08)',
  hairlineStrong: 'rgba(255, 214, 170, 0.16)',
  glowBorder: 'rgba(246, 168, 82, 0.55)',
  text: '#F8EBDC',
  textDim: '#BCAE9F',
  textFaint: '#7F786E',
  amber: '#F6A852',
  amberLight: '#FFC889',
  amberDeep: '#E07B36',
  amberInk: '#2B1606',
  amberWash: 'rgba(246, 168, 82, 0.14)',
  danger: '#F28C72',
  /** Recorded sleep from Apple Health: deliberately cool so it never reads as shielded time. */
  sleep: '#8FB7D2',
} as const;

export const gradient = {
  button: [color.amberLight, color.amber, color.amberDeep] as const,
  backdrop: [color.bgTop, color.bg, color.bgDeep] as const,
};

export const glow = (radius = 18, opacity = 0.5) => ({
  shadowColor: color.amber,
  shadowOpacity: opacity,
  shadowRadius: radius,
  shadowOffset: { width: 0, height: 4 },
});

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 12, md: 18, lg: 24, pill: 999 } as const;
export const SCREEN_PADDING = 22;
