import { StyleSheet, Text, View, type TextProps, type TextStyle } from 'react-native';
import { color, font } from './tokens';

type Props = TextProps & { tone?: 'default' | 'dim' | 'faint' | 'accent' | 'red' | 'danger'; align?: TextStyle['textAlign'] };

const tones = { default: color.text, dim: color.textDim, faint: color.textFaint, accent: color.accent, red: color.red, danger: color.danger };

function make(base: TextStyle, maxScale: number, role?: TextProps['accessibilityRole']) {
  return function Styled({ tone = 'default', align, style, ...rest }: Props) {
    return <Text accessibilityRole={role} maxFontSizeMultiplier={maxScale} style={[base, { color: tones[tone], textAlign: align }, style]} {...rest} />;
  };
}

const s = StyleSheet.create({
  largeTitle: { fontFamily: font.display, fontSize: 34, lineHeight: 38, letterSpacing: -1.1 },
  title: { fontFamily: font.display, fontSize: 28, lineHeight: 32, letterSpacing: -0.8 },
  heading: { fontFamily: font.semibold, fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, letterSpacing: -0.1 },
  caption: { fontFamily: font.regular, fontSize: 14, lineHeight: 19 },
  label: { fontFamily: font.mono, fontSize: 10, lineHeight: 14, letterSpacing: 0.8, textTransform: 'uppercase' },
  clock: { fontFamily: font.extrabold, fontSize: 64, lineHeight: 70, letterSpacing: -2.4, fontVariant: ['tabular-nums'] },
  mono: { fontFamily: font.mono, fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] },
});

export const LargeTitle = make(s.largeTitle, 1.3, 'header');
export const Title = make(s.title, 1.4, 'header');
export const Heading = make(s.heading, 1.8);
export const Body = make(s.body, 2);
export const Caption = make(s.caption, 2);
/** Small uppercase section label: SLEEP, WIND DOWN, WAKE. */
export const Label = make(s.label, 1.6);
/** Tabular figures for times, durations and counts. */
export const Mono = make(s.mono, 1.8);
const ClockFace = make(s.clock, 1.2);

/** The one large time on a screen. */
export function Clock({ children, style, ...rest }: Props & { children: string }) {
  return (
    <View accessible accessibilityLabel={rest.accessibilityLabel ?? children} style={style as object}>
      <ClockFace {...rest}>{children}</ClockFace>
    </View>
  );
}
