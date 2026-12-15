import DateTimePicker from '@react-native-community/datetimepicker';
import { minutesOf, type Minutes } from '../domain/time';
import { color } from './tokens';

export type TimePickerProps = { value: Minutes; onChange: (m: Minutes) => void; label: string; variant?: 'wheel' | 'compact' };

const asDate = (m: Minutes) => new Date(2026, 0, 1, Math.floor(m / 60), m % 60);

/** Apple's native time picker: the compact pill in lists, the wheel when choosing is the whole screen. */
export function TimePicker({ value, onChange, label, variant = 'compact' }: TimePickerProps) {
  return (
    <DateTimePicker
      value={asDate(value)}
      mode="time"
      display={variant === 'wheel' ? 'spinner' : 'compact'}
      minuteInterval={5}
      themeVariant="dark"
      accentColor={color.accent}
      textColor={color.text}
      accessibilityLabel={label}
      onChange={(_, d) => d && onChange(minutesOf(d))}
      style={variant === 'wheel' ? { alignSelf: 'stretch', height: 216 } : undefined}
    />
  );
}
