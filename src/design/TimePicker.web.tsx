import { Pressable, StyleSheet, View } from 'react-native';
import { formatClock, wrapMinutes } from '../domain/time';
import { Icon } from './Icon';
import type { TimePickerProps } from './TimePicker';
import { color, radius, space } from './tokens';
import { Mono } from './Type';

/** Browser QA stand-in for the native picker: same contract, 15-minute steps. */
export function TimePicker({ value, onChange, label }: TimePickerProps) {
  const step = (d: number) => onChange(wrapMinutes(value + d));
  return (
    <View style={styles.row} accessibilityLabel={`${label}, ${formatClock(value)}`}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} earlier`} onPress={() => step(-15)} style={styles.btn}>
        <Icon name="back" size={16} color={color.textDim} />
      </Pressable>
      <Mono>{formatClock(value)}</Mono>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} later`} onPress={() => step(15)} style={styles.btn}>
        <Icon name="chevron" size={16} color={color.textDim} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, backgroundColor: color.raised, borderRadius: radius.sm, paddingHorizontal: space.xs },
  btn: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
});
