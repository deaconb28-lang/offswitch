import { StyleSheet, Text, View, type TextProps, type TextStyle } from 'react-native';
import { color, font } from './tokens';

type Props = TextProps & { tone?: 'default' | 'dim' | 'faint' | 'amber' | 'danger'; align?: TextStyle['textAlign'] };

const tones = { default: color.text, dim: color.textDim, faint: color.textFaint, amber: color.amber, danger: color.danger };

function make(base: TextStyle, maxScale: number, role?: TextProps['accessibilityRole']) {
  return function Styled({ tone = 'default', align, style, ...rest }: Props) {
    return <Text accessibilityRole={role} maxFontSizeMultiplier={maxScale} style={[base, { color: tones[tone], textAlign: align }, style]} {...rest} />;
  };
}

const s = StyleSheet.create({
  largeTitle: { fontFamily: font.semibold, fontSize: 34, lineHeight: 40, letterSpacing: -0.4 },
  title: { fontFamily: font.semibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.3 },
  heading: { fontFamily: font.semibold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: font.regular, fontSize: 17, lineHeight: 25 },
  caption: { fontFamily: font.regular, fontSize: 14, lineHeight: 19 },
  label: { fontFamily: font.semibold, fontSize: 13, lineHeight: 16, letterSpacing: 2, textTransform: 'uppercase' },
  clock: { fontFamily: font.semibold, fontSize: 64, lineHeight: 70, letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  mono: { fontFamily: font.medium, fontSize: 16, lineHeight: 21, fontVariant: ['tabular-nums'] },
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
