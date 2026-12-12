import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';
import { color, glow, gradient, radius, space } from './tokens';
import { Caption } from './Type';

/** Circular glass button used in top bars. */
export function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={({ pressed }) => [styles.round, pressed && { opacity: 0.7 }]}>
      <Icon name={icon} size={20} color={color.text} weight={1.9} />
    </Pressable>
  );
}

/** Large page title with a small count line and trailing round buttons. */
export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={styles.pageHeader}>
      <View style={{ flex: 1 }}>
        <Text style={styles.pageTitle} accessibilityRole="header">{title}</Text>
        {subtitle && <Caption tone="dim" style={{ fontWeight: '600' }}>{subtitle}</Caption>}
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>{right}</View>
    </View>
  );
}

/** Collapsible-looking section header: chevron + muted bold label. */
export function SectionLabel({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionLabel}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ transform: [{ rotate: '90deg' }] }}><Icon name="chevron" size={14} color={color.textFaint} weight={2.2} /></View>
        <Text style={styles.sectionText}>{title}</Text>
      </View>
      {action}
    </View>
  );
}

type ChipTone = 'neutral' | 'amber' | 'solid' | 'live';
/** Small status chip, e.g. "Upcoming", "Active", "5 min". */
export function Chip({ label, icon, tone = 'neutral' }: { label: string; icon?: IconName; tone?: ChipTone }) {
  const fg = tone === 'solid' ? color.amberInk : tone === 'neutral' ? color.textDim : color.amber;
  return (
    <View style={[styles.chip, tone === 'amber' && styles.chipAmber, tone === 'solid' && styles.chipSolid, tone === 'live' && styles.chipLive]}>
      {tone === 'live' && <View style={styles.liveDot} />}
      {icon && <Icon name={icon} size={12} color={fg} weight={2.2} />}
      <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
    </View>
  );
}

/** Frosted card. */
export function Card({ children, style, onPress, label }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.card, style, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  );
}

/** Three-column stat row with hairline dividers. */
export function StatRow({ stats }: { stats: { label: string; value: string; spoken?: string; accent?: boolean }[] }) {
  return (
    <View style={styles.statRow}>
      {stats.map((s, i) => (
        <View key={s.label} style={[styles.stat, i > 0 && styles.statDivider]} accessible accessibilityLabel={s.spoken ?? `${s.label}: ${s.value}`}>
          <Text style={styles.statLabel}>{s.label}</Text>
          <Text style={[styles.statValue, s.accent && { color: color.amber }]}>{s.value}</Text>
        </View>
      ))}
    </View>
  );
}

/** Dashed placeholder suggesting what to add next. */
export function Suggestion({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={text} style={({ pressed }) => [styles.suggestion, pressed && { opacity: 0.7 }]}>
      <Caption tone="faint" style={{ flex: 1 }}>{text}</Caption>
      <View style={styles.plus}><Icon name="sparkle" size={12} color={color.textFaint} /></View>
    </Pressable>
  );
}

/** The floating primary action that sits above the tab bar. */
export function FloatingAction({ label, icon, onPress, busy }: { label: string; icon?: IconName; onPress: () => void; busy?: boolean }) {
  return (
    <Pressable
      testID="floating-action"
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.fab, glow(20, 0.5), pressed && { transform: [{ scale: 0.985 }] }, busy && { opacity: 0.6 }]}
    >
      <LinearGradient colors={[...gradient.button]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[StyleSheet.absoluteFill, { borderRadius: radius.pill }]} />
      {icon && <Icon name={icon} size={18} color={color.amberInk} weight={2.4} />}
      <Text style={styles.fabText}>{label}</Text>
    </Pressable>
  );
}

/** Horizontal usage-style bar: label, track with fill, trailing value. */
export function BarRow({ label, detail, value, fraction, tone = 'amber' }: { label: string; detail?: string; value: string; fraction: number; tone?: 'amber' | 'dim' | 'sleep' }) {
  const fill = tone === 'amber' ? color.amber : tone === 'sleep' ? color.sleep : 'rgba(248,235,220,0.28)';
  return (
    <View style={styles.barRow} accessible accessibilityLabel={`${label}${detail ? `, ${detail}` : ''}: ${value}`}>
      <View style={styles.barTop}>
        <Text style={styles.barLabel}>{label}</Text>
        <Text style={styles.barValue}>{value}</Text>
      </View>
      <View style={styles.barTrack}><View style={[styles.barFill, { width: `${Math.max(2, Math.min(1, fraction) * 100)}%`, backgroundColor: fill }]} /></View>
      {detail && <Caption tone="faint" style={{ marginTop: 6 }}>{detail}</Caption>}
    </View>
  );
}

/** Square tinted icon tile used at the start of cards and rows. */
export function IconTile({ icon, tone = 'amber', size = 36 }: { icon: IconName; tone?: 'amber' | 'neutral'; size?: number }) {
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.3 }, tone === 'neutral' && { backgroundColor: color.raised }]}>
      <Icon name={icon} size={size * 0.52} color={tone === 'amber' ? color.amber : color.textDim} weight={2} />
    </View>
  );
}

const styles = StyleSheet.create({
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(40,50,76,0.75)', borderWidth: 1, borderColor: color.hairline },
  pageHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: space.lg },
  pageTitle: { color: color.text, fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.8 },
  sectionLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xl, marginBottom: space.md },
  sectionText: { color: color.textFaint, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairlineStrong },
  chipAmber: { borderColor: 'rgba(246,168,82,0.45)', backgroundColor: color.amberWash },
  chipSolid: { backgroundColor: color.amber, borderColor: color.amber },
  chipLive: { borderColor: 'rgba(246,168,82,0.45)' },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.amber },
  chipText: { fontSize: 12, fontWeight: '700' },
  card: { backgroundColor: color.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: color.hairlineStrong, padding: space.lg },
  statRow: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center' },
  statDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: color.hairlineStrong },
  statLabel: { color: color.textDim, fontSize: 13, fontWeight: '600' },
  statValue: { color: color.text, fontSize: 22, fontWeight: '800', marginTop: 4, fontVariant: ['tabular-nums'] },
  suggestion: { flexDirection: 'row', alignItems: 'center', marginTop: space.md, marginHorizontal: space.xl, paddingHorizontal: space.lg, height: 44, borderRadius: radius.pill, borderWidth: 1.2, borderStyle: 'dashed', borderColor: color.hairlineStrong },
  plus: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: color.raised },
  fab: { height: 58, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  fabText: { color: color.amberInk, fontSize: 18, fontWeight: '800' },
  barRow: { paddingVertical: space.md },
  barTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  barLabel: { color: color.text, fontSize: 16, fontWeight: '700' },
  barValue: { color: color.text, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(248,235,220,0.07)', overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  tile: { alignItems: 'center', justifyContent: 'center', backgroundColor: color.amberWash },
});
