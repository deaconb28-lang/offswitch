import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, View, type ViewStyle, type StyleProp } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { Backdrop } from './skia/Backdrop';
import { color, glow, gradient, radius, SCREEN_PADDING, space } from './tokens';
import { Body, Caption, Eyebrow, Heading } from './Type';

export function Screen({ children, scroll = true, style, tabbed }: { children: ReactNode; scroll?: boolean; style?: StyleProp<ViewStyle>; tabbed?: boolean }) {
  const insets = useSafeAreaInsets();
  const pad = { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + (tabbed ? 170 : space.xxxl), paddingHorizontal: SCREEN_PADDING };
  return (
    <View style={styles.screen}>
      <Backdrop />
      {scroll ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={[pad, style]} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad, style]}>{children}</View>
      )}
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'quiet' | 'subtle';
  disabled?: boolean;
  busy?: boolean;
  hint?: string;
  icon?: IconName;
  testID?: string;
};

export function Button({ label, onPress, variant = 'primary', disabled, busy, hint, icon, testID }: ButtonProps) {
  const inactive = disabled || busy;
  const fg = variant === 'primary' ? color.amberInk : variant === 'quiet' ? color.amber : variant === 'subtle' ? color.textDim : color.text;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      disabled={inactive}
      onPress={onPress}
      hitSlop={variant === 'quiet' || variant === 'subtle' ? 10 : 0}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && !inactive && glow(16, 0.45),
        variant === 'secondary' && styles.secondary,
        (variant === 'quiet' || variant === 'subtle') && styles.quiet,
        inactive && { opacity: 0.45 },
        pressed && { opacity: 0.8, transform: [{ scale: 0.985 }] },
      ]}
    >
      {variant === 'primary' && <LinearGradient colors={[...gradient.button]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: radius.md }]} />}
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.buttonInner}>
          {icon && <Icon name={icon} size={18} color={fg} weight={1.8} />}
          <Heading style={{ color: fg }}>{label}</Heading>
        </View>
      )}
    </Pressable>
  );
}

export function Section({ title, children, footer, style }: { title?: string; children: ReactNode; footer?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: space.xxl }, style]}>
      {title && <Eyebrow tone="faint" style={{ marginBottom: space.md, marginLeft: space.xs }}>{title}</Eyebrow>}
      <View style={styles.group}>{children}</View>
      {footer && <Caption tone="faint" style={{ marginTop: space.sm, marginHorizontal: space.xs }}>{footer}</Caption>}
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
  accessory?: ReactNode;
  last?: boolean;
  testID?: string;
};

export function Row({ label, value, detail, onPress, icon, tone = 'default', accessory, last, testID }: RowProps) {
  const labelColor = tone === 'danger' ? color.danger : tone === 'amber' ? color.amber : color.text;
  const content = (
    <View style={[styles.row, !last && styles.rowDivider]}>
      {icon && <View style={styles.rowIcon}><Icon name={icon} size={20} color={tone === 'default' ? color.textDim : labelColor} /></View>}
      <View style={{ flex: 1 }}>
        <Body style={{ color: labelColor }}>{label}</Body>
        {detail && <Caption tone="faint" style={{ marginTop: 2 }}>{detail}</Caption>}
      </View>
      {value !== undefined && <Body tone="dim" style={{ marginLeft: space.md, fontVariant: ['tabular-nums'] }}>{value}</Body>}
      {accessory}
      {onPress && !accessory && <View style={{ marginLeft: space.sm }}><Icon name="chevron" size={16} color={color.textFaint} /></View>}
    </View>
  );
  if (!onPress) return <View accessible accessibilityLabel={[label, value, detail].filter(Boolean).join(', ')}>{content}</View>;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[label, value].filter(Boolean).join(', ')}
      accessibilityHint={detail}
      style={({ pressed }) => pressed && { backgroundColor: color.raised }}
    >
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

/** Full-width selectable option. Rows instead of pills: easier to read and to hit. */
export function Choice({ label, detail, icon, selected, onPress, multi }: { label: string; detail?: string; icon?: IconName; selected: boolean; onPress: () => void; multi?: boolean }) {
  const card = !!detail;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: selected } : { selected }}
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      style={({ pressed }) => [styles.choice, card && styles.choiceCard, selected && styles.choiceOn, pressed && { opacity: 0.8 }]}
    >
      {icon && <View style={[styles.choiceIcon, selected && { backgroundColor: color.amberWash }]}><Icon name={icon} size={20} color={selected ? color.amber : color.textDim} weight={2} /></View>}
      <View style={{ flex: 1 }}>
        <Heading style={{ color: selected || !card ? color.text : color.text, fontWeight: card ? '700' : '500' }}>{label}</Heading>
        {detail && <Caption tone="faint" style={{ marginTop: 2 }}>{detail}</Caption>}
      </View>
      <View style={[styles.tick, selected && styles.tickOn]}>{selected && <Icon name="check" size={14} color={color.amberInk} weight={2.4} />}</View>
    </Pressable>
  );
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
    <View style={[styles.notice, tone === 'danger' && { borderColor: 'rgba(232,128,106,0.35)' }]} accessibilityRole="summary">
      <Heading style={tone === 'danger' ? { color: color.danger } : undefined}>{title}</Heading>
      <Body tone="dim" style={{ marginTop: space.xs }}>{body}</Body>
      {action && <View style={{ marginTop: space.md, alignSelf: 'flex-start' }}><Button variant="quiet" label={action.label} onPress={action.onPress} /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bgDeep },
  button: { minHeight: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  secondary: { borderWidth: 1.5, borderColor: color.glowBorder, backgroundColor: 'rgba(28,36,56,0.6)' },
  quiet: { minHeight: 44, paddingHorizontal: 0 },
  group: { backgroundColor: color.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: color.hairlineStrong, overflow: 'hidden' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hairline },
  rowIcon: { width: 28, marginRight: space.sm },
  choice: { minHeight: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xl, borderRadius: radius.pill, backgroundColor: 'rgba(28,36,56,0.65)', borderWidth: 1, borderColor: color.hairlineStrong, marginBottom: space.md },
  choiceOn: { borderColor: color.amber, borderWidth: 1.5, backgroundColor: color.amberWash, ...glow(14, 0.4) },
  choiceCard: { borderRadius: radius.md, minHeight: 72, paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.md },
  choiceIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: color.raised },
  tick: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: color.hairlineStrong, alignItems: 'center', justifyContent: 'center' },
  tickOn: { backgroundColor: color.amber, borderColor: color.amber },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairline },
  notice: { padding: space.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: color.hairlineStrong, backgroundColor: color.surface },
});
