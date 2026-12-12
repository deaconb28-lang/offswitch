import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { color } from './tokens';

type Props = TextProps & { tone?: 'default' | 'dim' | 'faint' | 'amber' | 'danger'; align?: TextStyle['textAlign'] };

const tones = { default: color.text, dim: color.textDim, faint: color.textFaint, amber: color.amber, danger: color.danger };

function make(base: TextStyle, maxScale: number, role?: TextProps['accessibilityRole']) {
  return function Styled({ tone = 'default', align, style, ...rest }: Props) {
    return <Text accessibilityRole={role} maxFontSizeMultiplier={maxScale} style={[base, { color: tones[tone], textAlign: align }, style]} {...rest} />;
  };
}

const s = StyleSheet.create({
  display: { fontSize: 36, lineHeight: 42, fontWeight: '600', letterSpacing: -0.8 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600', letterSpacing: -0.5 },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 23 },
  caption: { fontSize: 13, lineHeight: 18 },
  eyebrow: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase' },
  numeral: { fontSize: 28, lineHeight: 32, fontWeight: '500', fontVariant: ['tabular-nums'], letterSpacing: -0.6 },
});

export const Display = make(s.display, 1.3, 'header');
export const Title = make(s.title, 1.4, 'header');
export const Heading = make(s.heading, 1.8);
export const Body = make(s.body, 2);
export const Caption = make(s.caption, 2);
export const Eyebrow = make(s.eyebrow, 1.6);
export const Numeral = make(s.numeral, 1.5);
/** Inline accent inside a heading: the warm glow color, same weight. */
export const Accent = ({ children }: { children: React.ReactNode }) => <Text style={{ color: color.amber }}>{children}</Text>;
