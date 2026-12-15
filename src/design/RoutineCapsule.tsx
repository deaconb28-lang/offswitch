import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { color, font, gradients, radius, space } from './tokens';
import { Body, Caption } from './Type';

type Props = {
  time: string;
  label: string;
  detail?: string;
  fill?: 'plain' | 'dusk' | 'sunrise';
  onPress?: () => void;
};

/** A night step as a capsule: a dark time chip, then what happens. Dusk for lights-out, sunrise for wake. */
export function RoutineCapsule({ time, label, detail, fill = 'plain', onPress }: Props) {
  const dark = fill === 'sunrise';
  const content = (
    <View style={styles.capsule}>
      {fill === 'dusk' && <LinearGradient colors={[...gradients.duskCapsule]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />}
      {fill === 'sunrise' && <LinearGradient colors={[...gradients.sunriseCapsule]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />}
      <View style={styles.chip}>
        <Body style={styles.time}>{time}</Body>
      </View>
      <View style={{ flex: 1, paddingRight: space.lg }}>
        <Body style={{ fontFamily: font.medium, color: dark ? color.amberInk : color.text }} numberOfLines={1}>{label}</Body>
        {detail && <Caption numberOfLines={1} style={{ color: dark ? 'rgba(42,22,6,0.75)' : color.textDim }}>{detail}</Caption>}
      </View>
    </View>
  );
  if (!onPress) return <View accessible accessibilityLabel={`${time}, ${label}${detail ? `, ${detail}` : ''}`}>{content}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${time}, ${label}`} accessibilityHint={detail} style={({ pressed }) => pressed && { opacity: 0.85 }}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  capsule: { minHeight: 64, borderRadius: radius.pill, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: space.md, padding: 6, backgroundColor: color.surface },
  chip: { minWidth: 112, height: 52, borderRadius: radius.pill, backgroundColor: color.chip, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  time: { fontFamily: font.semibold, color: color.text, fontVariant: ['tabular-nums'] },
});
