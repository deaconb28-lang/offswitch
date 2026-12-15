import { type ReactNode } from 'react';
import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Switch, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass } from './Glass';
import { Icon, type IconName } from './Icon';
import { spring } from './motion';
import { Smoke } from './Smoke';
import { color, font, radius, SCREEN_PADDING, space, TAB_CLEARANCE } from './tokens';
import { Body, Caption, Heading, Label, Mono } from './Type';

const tick = () => Platform.OS === 'ios' && void Haptics.selectionAsync();

/** Every screen sits on the same smoke ground, with the same safe-area padding and room for the floating tab bar. */
export function Screen({ children, scroll = true, style, depth = 0.5 }: { children: ReactNode; scroll?: boolean; style?: StyleProp<ViewStyle>; depth?: number }) {
  const insets = useSafeAreaInsets();
  const pad = { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + TAB_CLEARANCE, paddingHorizontal: SCREEN_PADDING };
  return (
    <Smoke depth={depth}>
      {scroll ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={[pad, style]} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad, style]}>{children}</View>
      )}
    </Smoke>
  );
}

/** Press feedback on a spring: a small dip on press, a settle on release. */
export function PressScale({ children, onPress, style, disabled, scaleTo = 0.97, haptic, ...a11y }: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  scaleTo?: number;
  haptic?: boolean;
} & Pick<React.ComponentProps<typeof Pressable>, 'accessibilityRole' | 'accessibilityLabel' | 'accessibilityHint' | 'accessibilityState' | 'testID' | 'hitSlop'>) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      {...a11y}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        s.value = spring(scaleTo, 'follow');
        if (haptic) tick();
      }}
      onPressOut={() => (s.value = spring(1, 'settle'))}
    >
      <Animated.View style={[style, anim]}>{children}</Animated.View>
    </Pressable>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** primary: white ink pill. accent: signal blue. secondary: glass. quiet: blue text. subtle: grey text. */
  variant?: 'primary' | 'accent' | 'secondary' | 'quiet' | 'subtle';
  disabled?: boolean;
  busy?: boolean;
  hint?: string;
  testID?: string;
};

export function Button({ label, onPress, variant = 'primary', disabled, busy, hint, testID }: ButtonProps) {
  const inactive = disabled || busy;
  const fg = variant === 'primary' ? color.onInk : variant === 'accent' ? color.onAccent : variant === 'quiet' ? color.accent : variant === 'subtle' ? color.textDim : color.text;
  const text = variant === 'quiet' || variant === 'subtle';
  const content = busy ? <ActivityIndicator color={fg} /> : <Heading style={{ color: fg, fontFamily: font.semibold }}>{label}</Heading>;
  return (
    <PressScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      disabled={inactive}
      onPress={onPress}
      hitSlop={text ? 10 : 0}
      style={[inactive && { opacity: 0.4 }]}
    >
      {variant === 'secondary' ? (
        <Glass radius={radius.pill} interactive style={styles.button}>{content}</Glass>
      ) : (
        <View style={[styles.button, variant === 'primary' && styles.primary, variant === 'accent' && styles.accent, text && styles.text]}>{content}</View>
      )}
    </PressScale>
  );
}

export function Section({ title, children, footer, style }: { title?: string; children: ReactNode; footer?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: space.xl }, style]}>
      {title && <Label tone="faint" style={{ marginBottom: space.sm, marginLeft: space.lg }}>{title}</Label>}
      <Glass radius={24}>{children}</Glass>
      {footer && <Caption tone="faint" style={{ marginTop: space.sm, marginHorizontal: space.lg }}>{footer}</Caption>}
    </View>
  );
}

type RowProps = {
  label: string;
  value?: string;
  detail?: string;
  onPress?: () => void;
  icon?: IconName;
  tone?: 'default' | 'danger' | 'accent';
  leading?: ReactNode;
  last?: boolean;
  testID?: string;
};

export function Row({ label, value, detail, onPress, icon, tone = 'default', leading, last, testID }: RowProps) {
  const labelColor = tone === 'danger' ? color.danger : tone === 'accent' ? color.accent : color.text;
  const content = (
    <View style={[styles.row, !last && styles.rowDivider]}>
      {leading}
      {icon && <View style={{ width: 30 }}><Icon name={icon} size={20} color={color.textDim} /></View>}
      <View style={{ flex: 1 }}>
        <Body style={{ color: labelColor }}>{label}</Body>
        {detail && <Caption tone="faint" style={{ marginTop: 2 }}>{detail}</Caption>}
      </View>
      {value !== undefined && <Body tone="dim" style={{ marginLeft: space.md, fontVariant: ['tabular-nums'] }}>{value}</Body>}
      {onPress && <View style={{ marginLeft: space.sm }}><Icon name="chevron" size={15} color={color.textFaint} /></View>}
    </View>
  );
  if (!onPress) return <View accessible accessibilityLabel={[label, value, detail].filter(Boolean).join(', ')}>{content}</View>;
  return (
    <Pressable testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={[label, value].filter(Boolean).join(', ')} accessibilityHint={detail} style={({ pressed }) => pressed && { backgroundColor: color.hairline }}>
      {content}
    </Pressable>
  );
}

export function ToggleRow({ label, detail, value, onChange, last, disabled }: { label: string; detail?: string; value: boolean; onChange: (v: boolean) => void; last?: boolean; disabled?: boolean }) {
  return (
    <View style={[styles.row, !last && styles.rowDivider]}>
      <View style={{ flex: 1, paddingRight: space.md }}>
        <Body>{label}</Body>
        {detail && <Caption tone="faint" style={{ marginTop: 2 }}>{detail}</Caption>}
      </View>
      <Switch
        accessibilityLabel={label}
        accessibilityHint={detail}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: color.accentStrong, false: color.raised }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={color.raised}
        {...({ activeThumbColor: '#FFFFFF' } as object)}
      />
    </View>
  );
}

/** A selectable glass capsule; the chosen one takes the signal blue. */
export function Choice({ label, detail, selected, onPress, multi, mono }: { label: string; detail?: string; selected: boolean; onPress: () => void; multi?: boolean; mono?: boolean }) {
  return (
    <PressScale
      onPress={onPress}
      haptic
      scaleTo={0.98}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: selected } : { selected }}
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      style={{ marginBottom: space.sm }}
    >
      <Glass radius={radius.pill} tint={selected ? color.accentStrong : undefined} style={styles.capsule}>
        <View style={{ flex: 1 }}>
          {mono ? <Mono style={{ fontSize: 18 }}>{label}</Mono> : <Body style={{ fontFamily: font.medium }}>{label}</Body>}
          {detail && <Caption tone="dim" style={{ marginTop: 2 }}>{detail}</Caption>}
        </View>
        <View style={[styles.check, selected && styles.checkOn]}>{selected && <Icon name="check" size={14} color={color.onAccent} weight={2.8} />}</View>
      </Glass>
    </PressScale>
  );
}

/** A glass panel, with an optional small label. */
export function Panel({ label, children, style }: { label?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Glass radius={radius.lg} style={[{ padding: space.lg }, style]}>
      {label && <Label tone="dim" style={{ marginBottom: space.md }}>{label}</Label>}
      {children}
    </Glass>
  );
}

export function Group({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Glass radius={24} style={style}>{children}</Glass>;
}

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <PressScale onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={10} scaleTo={0.9}>
      <Glass radius={22} interactive style={styles.iconButton}>
        <View><Icon name={icon} size={18} color={color.text} /></View>
      </Glass>
    </PressScale>
  );
}

export function Notice({ title, body, action, tone = 'default' }: { title: string; body: string; action?: { label: string; onPress: () => void }; tone?: 'default' | 'danger' }) {
  return (
    <Glass radius={24} tint={tone === 'danger' ? '#7F1D1D' : undefined} style={{ padding: space.lg }}>
      <View accessibilityRole="summary">
        <Heading style={tone === 'danger' ? { color: color.danger } : undefined}>{title}</Heading>
        <Body tone="dim" style={{ marginTop: space.xs }}>{body}</Body>
        {action && <View style={{ marginTop: space.sm, alignSelf: 'flex-start' }}><Button variant="quiet" label={action.label} onPress={action.onPress} /></View>}
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 56, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  primary: { backgroundColor: color.ink },
  accent: { backgroundColor: color.accentStrong },
  text: { minHeight: 44, paddingHorizontal: 0 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hairline },
  capsule: { minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xl, paddingVertical: space.md },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: color.hairlineStrong, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: color.accentStrong, borderColor: color.accentStrong },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
