/** Midnight navy with a dusk glow, warm cream type, one amber accent. */
export const color = {
  bg: '#111C35',
  bgDeep: '#0B1328',
  surface: '#1B2A4B',
  raised: '#253760',
  chip: '#0B1328',
  hairline: 'rgba(238, 240, 246, 0.10)',
  hairlineStrong: 'rgba(238, 240, 246, 0.22)',
  text: '#F2EFEA',
  textDim: '#B6BED0',
  textFaint: '#8C97B2',
  amber: '#F2A65A',
  amberInk: '#2A1606',
  amberWash: 'rgba(242, 166, 90, 0.14)',
  mauve: '#6E4A5E',
  plate: '#E6DECF',
  plateShade: '#CFC5B2',
  danger: '#F08B76',
  sleep: '#8FB7D2',
} as const;

export const gradients = {
  dusk: ['rgba(110, 74, 94, 0.55)', 'rgba(17, 28, 53, 0)'] as const,
  duskCapsule: ['#7A4E66', '#5A3E63', '#3C3463'] as const,
  sunriseCapsule: ['#FFF4DF', '#FBD08A', '#F2A65A', '#EE7B4A'] as const,
};

export const font = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  mono: 'DMMono_400Regular',
  monoMedium: 'DMMono_500Medium',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 12, md: 16, lg: 28, pill: 999 } as const;
export const SCREEN_PADDING = 22;
