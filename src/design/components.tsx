import { type ReactNode } from 'react';
import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Switch, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { Night } from './Night';
import { color, font, radius, SCREEN_PADDING, space } from './tokens';
import { Body, Caption, Heading, Label, Mono } from './Type';

/** Every screen sits on the same night ground, with the same safe-area padding. */
export function Screen({ children, scroll = true, style, depth = 0.5 }: { children: ReactNode; scroll?: boolean; style?: StyleProp<ViewStyle>; depth?: number }) {
  const insets = useSafeAreaInsets();
  const pad = { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.xxxl, paddingHorizontal: SCREEN_PADDING };
  return (
    <Night depth={depth}>
      {scroll ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={[pad, style]} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad, style]}>{children}</View>
      )}
    </Night>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'quiet' | 'subtle';
  disabled?: boolean;
  busy?: boolean;
  hint?: string;
  testID?: string;
};

export function Button({ label, onPress, variant = 'primary', disabled, busy, hint, testID }: ButtonProps) {
  const inactive = disabled || busy;
  const fg = variant === 'primary' ? color.amberInk : variant === 'quiet' ? color.amber : variant === 'subtle' ? color.textDim : color.text;
  const text = variant === 'quiet' || variant === 'subtle';
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      disabled={inactive}
      onPress={onPress}
      hitSlop={text ? 10 : 0}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        text && styles.text,
        inactive && { opacity: 0.4 },
        pressed && { opacity: 0.7 },
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Heading style={{ color: fg }}>{label}</Heading>}
    </Pressable>
  );
}

export function Section({ title, children, footer, style }: { title?: string; children: ReactNode; footer?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: space.xxl }, style]}>
      {title && <Label tone="faint" style={{ marginBottom: space.sm, marginLeft: space.lg }}>{title}</Label>}
      <View style={styles.group}>{children}</View>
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
  tone?: 'default' | 'danger' | 'amber';
  leading?: ReactNode;
  last?: boolean;
  testID?: string;
};

export function Row({ label, value, detail, onPress, icon, tone = 'default', leading, last, testID }: RowProps) {
  const labelColor = tone === 'danger' ? color.danger : tone === 'amber' ? color.amber : color.text;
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
    <Pressable testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={[label, value].filter(Boolean).join(', ')} accessibilityHint={detail} style={({ pressed }) => pressed && { backgroundColor: color.raised }}>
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
        trackColor={{ true: color.amber, false: color.raised }}
        thumbColor={color.text}
        ios_backgroundColor={color.raised}
        {...({ activeThumbColor: color.text } as object)}
      />
    </View>
  );
}

/** A selectable row with a checkmark, grouped like an iOS settings list. */
export function Choice({ label, detail, selected, onPress, multi, mono }: { label: string; detail?: string; selected: boolean; onPress: () => void; multi?: boolean; last?: boolean; mono?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: selected } : { selected }}
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      onPressIn={() => Platform.OS === 'ios' && void Haptics.selectionAsync()}
      style={({ pressed }) => [styles.capsule, selected && styles.capsuleOn, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
    >
      <View style={{ flex: 1 }}>
        {mono ? <Mono style={{ fontSize: 18 }}>{label}</Mono> : <Body style={{ fontFamily: font.medium }}>{label}</Body>}
        {detail && <Caption tone="faint" style={{ marginTop: 2 }}>{detail}</Caption>}
      </View>
      <View style={[styles.check, selected && styles.checkOn]}>{selected && <Icon name="check" size={14} color={color.bg} weight={2.8} />}</View>
    </Pressable>
  );
}

/** The rounded night panel used across tabs, with an optional small label. */
export function Panel({ label, children, style }: { label?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.panel, style]}>
      {label && <Label tone="dim" style={{ marginBottom: space.md }}>{label}</Label>}
      {children}
    </View>
  );
}

export function Group({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.group, style]}>{children}</View>;
}

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={12} style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={20} color={color.text} />
    </Pressable>
  );
}

export function Notice({ title, body, action, tone = 'default' }: { title: string; body: string; action?: { label: string; onPress: () => void }; tone?: 'default' | 'danger' }) {
  return (
    <View style={[styles.notice, tone === 'danger' && { borderLeftColor: color.danger }]} accessibilityRole="summary">
      <Heading style={tone === 'danger' ? { color: color.danger } : undefined}>{title}</Heading>
      <Body tone="dim" style={{ marginTop: space.xs }}>{body}</Body>
      {action && <View style={{ marginTop: space.sm, alignSelf: 'flex-start' }}><Button variant="quiet" label={action.label} onPress={action.onPress} /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  button: { minHeight: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  primary: { backgroundColor: color.amber },
  secondary: { borderWidth: 1, borderColor: color.hairlineStrong },
  text: { minHeight: 44, paddingHorizontal: 0 },
  panel: { padding: space.lg, borderRadius: radius.lg, backgroundColor: color.surface },
  group: { backgroundColor: color.surface, borderRadius: radius.lg, overflow: 'hidden' },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hairline },
  capsule: { minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xl, paddingVertical: space.md, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1.5, borderColor: 'transparent', marginBottom: space.sm },
  capsuleOn: { borderColor: color.text, backgroundColor: color.raised },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: color.hairlineStrong, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: color.text, borderColor: color.text },
  iconButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  notice: { padding: space.lg, borderRadius: radius.md, backgroundColor: color.surface, borderLeftWidth: 3, borderLeftColor: color.amber },
});
