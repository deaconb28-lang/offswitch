import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Image, Linking, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { eveningKey } from '../../domain/history';
import type { NightLock } from '../../domain/nightLock';
import { tonightPhase } from '../../domain/scheduling';
import { formatDuration, formatTime } from '../../domain/time';
import { Button, Notice } from '../../design/components';
import { confirm } from '../../design/confirm';
import { color, font, SCREEN_PADDING, space } from '../../design/tokens';
import { Body, Title } from '../../design/Type';
import { useApp } from '../../state/app';
import { useNight } from '../../state/night';
import { tonightView, type TonightAction } from './tonightView';

const BEDROOM = require('../../../assets/art/bedroom.jpg');

export function TonightScreen() {
  const { saved, storageIssue, dismissStorageIssue } = useApp();
  const night = useNight();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { now, lock } = night;
  const r = saved.routine;
  const phase = tonightPhase(now, r);
  const view = tonightView(now, phase, lock, r);
  const last = phase.kind === 'morning' ? shieldedOn(saved.nights, phase.last.evening) : 0;
  const hero =
    phase.kind === 'morning' && last > 0
      ? { label: 'Good morning. Phone off for', value: formatDuration(last), sub: phase.next ? `Again tonight at ${formatTime(phase.next.start)}` : 'Your phone is back on' }
      : phase.kind === 'morning'
        ? { ...view.hero, label: 'Good morning. Phone off again at' }
        : view.hero;

  const act = async (a: TonightAction) => {
    switch (a) {
      case 'beginWindDown':
        return router.push({ pathname: '/session/[id]', params: { id: r.sessionId } });
      case 'breathe':
        return router.push({ pathname: '/session/[id]', params: { id: 'slow-exhale' } });
      case 'lockNow':
        return night.lockNow();
      case 'takeBreak':
        return night.takeBreak();
      case 'endTonight':
        if (await confirm('Turn your apps back on?', 'They stay unlocked for the rest of tonight. Night Lock is back at your next bedtime.', 'Turn on', true)) await night.endTonight();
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
    <View style={styles.screen}>
      <View style={[styles.art, { height: height * 0.72 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Image source={BEDROOM} style={styles.img} resizeMode="cover" />
        <LinearGradient colors={['rgba(11,19,40,0.35)', 'rgba(11,19,40,0)', 'rgba(11,19,40,0.6)', color.bgDeep]} locations={[0, 0.25, 0.7, 1]} style={StyleSheet.absoluteFill} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + space.md }]} showsVerticalScrollIndicator={false}>
        <Body style={styles.eyebrow}>Tonight</Body>
        <View style={{ flex: 1 }} />

        {storageIssue && <View style={styles.notice}><Notice tone="danger" title="Storage problem" body={storageIssue} action={{ label: 'Dismiss', onPress: dismissStorageIssue }} /></View>}
        {night.error && <View style={styles.notice}><Notice tone="danger" title="Night Lock" body={night.error} action={{ label: 'Dismiss', onPress: night.clearError }} /></View>}
        <LockIssue lock={lock} />

        <Animated.View entering={FadeIn.duration(600)} accessible accessibilityLabel={view.spoken}>
          <Body style={styles.heroLabel}>{hero.label}</Body>
          <Title style={[styles.heroValue, lock.kind === 'active' && { color: color.amber }]}>{hero.value}</Title>
          <Body tone="dim">{hero.sub}</Body>
        </Animated.View>

        <View style={styles.actions}>
          {view.primary && <Button testID="tonight-primary" label={view.primary.label} onPress={() => void act(view.primary!.action)} busy={lock.kind === 'activating'} />}
          {view.secondary.map((s) => <Button key={s.action} variant="quiet" label={s.label} onPress={() => void act(s.action)} />)}
          {view.lockAction.action && (
            <Button variant={view.lockAction.locked ? 'subtle' : 'quiet'} label={view.lockAction.label} onPress={() => void act(view.lockAction.action!)} />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/** Minutes the phone was shielded on a given evening. */
function shieldedOn(nights: readonly { start: number; end?: number | null }[], evening: string): number {
  const now = Date.now();
  return nights.filter((n) => eveningKey(n.start) === evening).reduce((s, n) => s + ((n.end ?? now) - n.start) / 60_000, 0);
}

function LockIssue({ lock }: { lock: NightLock }) {
  const night = useNight();
  const content = (() => {
    switch (lock.kind) {
      case 'unavailable':
        return <Notice title="Night Lock runs on iPhone" body={lock.reason} />;
      case 'unauthorized':
        return lock.canAsk ? null : (
          <Notice tone="danger" title="Screen Time access is off" body="Turn it back on in Settings › Screen Time › Apps with Screen Time Access." action={{ label: 'Open Settings', onPress: () => void Linking.openSettings() }} />
        );
      case 'failed':
        return <Notice tone="danger" title="Night Lock isn't scheduled" body={lock.message} action={{ label: 'Try again', onPress: () => void night.retrySchedule() }} />;
      default:
        return null;
    }
  })();
  return content && <View style={styles.notice}>{content}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bgDeep },
  art: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  img: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  content: { flexGrow: 1, paddingHorizontal: SCREEN_PADDING, paddingBottom: space.xl },
  eyebrow: { fontFamily: font.semibold, color: color.text },
  heroLabel: { fontFamily: font.medium, color: color.text },
  heroValue: { fontFamily: font.bold, fontSize: 64, lineHeight: 70, letterSpacing: -1.5, marginVertical: 2 },
  actions: { marginTop: space.xxl, gap: space.xs },
  notice: { marginBottom: space.xl },
});
