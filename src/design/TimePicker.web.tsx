import { Pressable, StyleSheet, View } from 'react-native';
import { formatClock, wrapMinutes } from '../domain/time';
import { Icon } from './Icon';
import type { TimePickerProps } from './TimePicker';
import { color, glow, radius, space } from './tokens';
import { Body } from './Type';

/** Browser QA stand-in for the native picker: same contract, 15-minute steps. */
export function TimePicker({ value, onChange, label, variant = 'compact' }: TimePickerProps) {
  const big = variant === 'wheel';
  const step = (d: number) => onChange(wrapMinutes(value + d));
  return (
    <View style={[styles.row, big && styles.big]} accessibilityLabel={`${label}, ${formatClock(value)}`}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} earlier`} onPress={() => step(-15)} style={styles.btn}>
        <Icon name="back" size={18} color={color.textDim} />
      </Pressable>
      <Body style={big ? { fontSize: 40, lineHeight: 48, fontWeight: '500', color: color.amber, fontVariant: ['tabular-nums'] } : { fontVariant: ['tabular-nums'] }}>{formatClock(value)}</Body>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} later`} onPress={() => step(15)} style={styles.btn}>
        <Icon name="chevron" size={18} color={color.textDim} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, backgroundColor: 'rgba(28,36,56,0.7)', borderRadius: radius.pill, paddingHorizontal: space.xs, borderWidth: 1, borderColor: color.hairlineStrong },
  big: { alignSelf: 'stretch', justifyContent: 'space-between', height: 96, paddingHorizontal: space.lg, borderColor: color.amber, borderWidth: 1.5, ...glow(16, 0.4) },
  btn: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' },
});
