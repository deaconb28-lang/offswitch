/** An unlit bedroom: warm black, plaster white, and one amber neon locator light. */
export const color = {
  bg: '#121110',
  surface: '#1C1A17',
  raised: '#272420',
  hairline: 'rgba(237, 230, 218, 0.10)',
  hairlineStrong: 'rgba(237, 230, 218, 0.18)',
  text: '#EDE6DA',
  textDim: '#B4AC9F',
  textFaint: '#8A8378',
  amber: '#FFAE42',
  amberInk: '#1A1208',
  amberWash: 'rgba(255, 174, 66, 0.10)',
  plate: '#E6DECF',
  plateShade: '#CFC5B2',
  danger: '#E8826B',
  sleep: '#8FB2C9',
} as const;

export const font = { mono: 'DMMono_400Regular', monoMedium: 'DMMono_500Medium' } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 10, md: 14, lg: 20 } as const;
export const SCREEN_PADDING = 20;
