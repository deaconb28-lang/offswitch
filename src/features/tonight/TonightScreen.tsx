import { router } from 'expo-router';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { eveningKey, type NightRecord } from '../../domain/history';
import type { NightLock } from '../../domain/nightLock';
import { tonightPhase } from '../../domain/scheduling';
import { formatClock, formatDuration, formatTime } from '../../domain/time';
import { Beacon } from '../../design/Beacon';
import { Button, Notice } from '../../design/components';
import { confirm } from '../../design/confirm';
import { Glass } from '../../design/Glass';
import { Smoke } from '../../design/Smoke';
import { color, font, SCREEN_PADDING, space, TAB_CLEARANCE } from '../../design/tokens';
import { Body, Label, Title } from '../../design/Type';
import { useApp } from '../../state/app';
import { useNight } from '../../state/night';
import { usePurchases } from '../../state/purchases';
import { tonightView, type TonightAction } from './tonightView';

export function TonightScreen() {
  const { saved, storageIssue, dismissStorageIssue } = useApp();
  const night = useNight();
  const { premium } = usePurchases();
  const insets = useSafeAreaInsets();
  const { now, lock } = night;
  const r = saved.routine;
  const phase = tonightPhase(now, r);
  const view = tonightView(now, phase, lock, r);
  const rescued = lock.kind === 'active';
  const receipt = phase.kind === 'morning' ? lastNight(saved.nights, phase.last.evening) : null;
  const hero = receipt
    ? { label: `Rescued at ${formatTime(new Date(receipt.start))}`, value: formatDuration(receipt.minutes), sub: phase.kind === 'morning' && phase.next ? `of phone-off quiet · tonight at ${formatTime(phase.next.start)}` : 'of phone-off quiet' }
    : view.hero;

  const act = async (a: TonightAction) => {
    switch (a) {
      case 'rescueNow':
        return premium ? router.push({ pathname: '/session/[id]', params: { id: 'rescue' } }) : router.push('/paywall');
      case 'beginWindDown':
        return router.push({ pathname: '/session/[id]', params: { id: r.sessionId } });
      case 'breathe':
        return router.push({ pathname: '/session/[id]', params: { id: 'slow-exhale' } });
      case 'takeBreak':
        return night.takeBreak();
      case 'endTonight':
        if (await confirm('Turn your apps back on?', 'They stay on for the rest of tonight. Your rescue is back at your next rescue time.', 'Turn on', true)) await night.endTonight();
        return;
      case 'seeWeek':
        return router.push('/progress');
      case 'chooseNights':
        return router.push('/schedule');
      case 'allowScreenTime':
        return night.requestAuthorization();
      case 'chooseApps':
        return night.chooseApps();
    }
  };

  return (
    <Smoke depth={rescued ? 1 : 0.75}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + TAB_CLEARANCE }]} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <Label tone="dim">Tonight</Label>
          <Glass radius={999} style={styles.window}>
            <View style={[styles.dot, { backgroundColor: rescued ? color.accent : color.red }]} />
            <Label tone="default">{formatClock(r.bedtime)} – {formatClock(r.wake)}</Label>
          </Glass>
        </View>

        <View style={styles.light}>
          <Beacon size={rescued ? 240 : 200} active={rescued} />
        </View>

        {storageIssue && <View style={styles.notice}><Notice tone="danger" title="Storage problem" body={storageIssue} action={{ label: 'Dismiss', onPress: dismissStorageIssue }} /></View>}
        {night.error && <View style={styles.notice}><Notice tone="danger" title="Rescue" body={night.error} action={{ label: 'Dismiss', onPress: night.clearError }} /></View>}
        <LockIssue lock={lock} />

        <Animated.View key={hero.label} entering={FadeInDown.duration(500)} accessible accessibilityLabel={view.spoken}>
          <Label tone={rescued || receipt ? 'accent' : 'red'}>{hero.label}</Label>
          <Title style={[styles.heroValue, rescued && { color: color.accent }]}>{hero.value}</Title>
          <Body tone="dim">{hero.sub}</Body>
        </Animated.View>

        <Animated.View entering={FadeIn.delay(150).duration(500)} style={styles.actions}>
          {view.primary && (
            <Button testID="tonight-primary" variant={view.primary.action === 'rescueNow' ? 'accent' : 'primary'} label={view.primary.label} onPress={() => void act(view.primary!.action)} busy={lock.kind === 'activating'} />
          )}
          {view.secondary.map((s) => <Button key={s.action} variant="secondary" label={s.label} onPress={() => void act(s.action)} />)}
          {view.lockAction.action && (
            <Button variant={view.lockAction.locked ? 'subtle' : 'quiet'} label={view.lockAction.label} onPress={() => void act(view.lockAction.action!)} />
          )}
        </Animated.View>
      </ScrollView>
    </Smoke>
  );
}

/** Last night's first rescue and the total phone-off minutes, or null when there was none. */
function lastNight(nights: readonly NightRecord[], evening: string): { start: number; minutes: number } | null {
  const now = Date.now();
  const mine = nights.filter((n) => eveningKey(n.start) === evening);
  if (!mine.length) return null;
  const minutes = mine.reduce((s, n) => s + ((n.end ?? now) - n.start) / 60_000, 0);
  return minutes > 0 ? { start: Math.min(...mine.map((n) => n.start)), minutes } : null;
}

function LockIssue({ lock }: { lock: NightLock }) {
  const night = useNight();
  const content = (() => {
    switch (lock.kind) {
      case 'unavailable':
        return <Notice title="Rescue runs on iPhone" body={lock.reason} />;
      case 'unauthorized':
        return lock.canAsk ? null : (
          <Notice tone="danger" title="Screen Time access is off" body="Turn it back on in Settings › Screen Time › Apps with Screen Time Access." action={{ label: 'Open Settings', onPress: () => void Linking.openSettings() }} />
        );
      case 'failed':
        return <Notice tone="danger" title="Tonight's rescue isn't set" body={lock.message} action={{ label: 'Try again', onPress: () => void night.retrySchedule() }} />;
      default:
        return null;
    }
  })();
  return content && <View style={styles.notice}>{content}</View>;
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: SCREEN_PADDING },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  window: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm },
  dot: { width: 6, height: 6, borderRadius: 3 },
  light: { flex: 1, minHeight: 240, alignItems: 'center', justifyContent: 'center' },
  heroValue: { fontFamily: font.extrabold, fontSize: 76, lineHeight: 80, letterSpacing: -3, marginTop: space.sm, fontVariant: ['tabular-nums'] },
  actions: { marginTop: space.xl, gap: space.sm },
  notice: { marginBottom: space.lg },
});
