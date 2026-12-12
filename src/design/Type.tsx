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
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: -0.4 },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '700', letterSpacing: -0.3 },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22 },
  caption: { fontSize: 13, lineHeight: 18 },
  label: { fontFamily: font.mono, fontSize: 12, lineHeight: 16, letterSpacing: 1.2, textTransform: 'uppercase' },
  clock: { fontFamily: font.mono, fontSize: 64, lineHeight: 72, letterSpacing: -3 },
  mono: { fontFamily: font.mono, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
});

export const LargeTitle = make(s.largeTitle, 1.3, 'header');
export const Title = make(s.title, 1.4, 'header');
export const Heading = make(s.heading, 1.8);
export const Body = make(s.body, 2);
export const Caption = make(s.caption, 2);
/** Monospaced uppercase label: dates, nights, section names. */
export const Label = make(s.label, 1.6);
const ClockFace = make(s.clock, 1.2);

/** The alarm-clock face for the one time that matters on a screen. The colon is pulled in so 11:00 reads as one figure. */
export function Clock({ children, style, ...rest }: Props & { children: string }) {
  const [h, m] = children.split(':');
  if (m === undefined) return <ClockFace style={style} {...rest}>{children}</ClockFace>;
  return (
    <View accessible accessibilityLabel={rest.accessibilityLabel ?? children} style={[{ flexDirection: 'row', alignItems: 'baseline' }, style as object]}>
      <ClockFace {...rest}>{h}</ClockFace>
      <ClockFace {...rest} style={{ marginHorizontal: -10 }}>:</ClockFace>
      <ClockFace {...rest}>{m}</ClockFace>
    </View>
  );
}
/** Inline monospaced figures: times, durations, counts. */
export const Mono = make(s.mono, 1.8);
