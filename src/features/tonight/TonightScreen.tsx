import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Image, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { eveningKey } from '../../domain/history';
import { selectionCount, type NightLock } from '../../domain/nightLock';
import { programById } from '../../domain/programs';
import { nextNight, tonightPhase } from '../../domain/scheduling';
import { formatDuration, formatTime } from '../../domain/time';
import { Button, Notice } from '../../design/components';
import { confirm } from '../../design/confirm';
import { Night } from '../../design/Night';
import { RoutineCapsule } from '../../design/RoutineCapsule';
import { color, font, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Body, Caption, Label, Title } from '../../design/Type';
import { useApp } from '../../state/app';
import { useHealth } from '../../state/health';
import { useNight } from '../../state/night';
import { tonightView, type TonightAction } from './tonightView';

const BEDROOM = require('../../../assets/art/bedroom.jpg');

export function TonightScreen() {
  const { saved, storageIssue, dismissStorageIssue } = useApp();
  const night = useNight();
  const insets = useSafeAreaInsets();
  const { now, lock, status } = night;
  const r = saved.routine;
  const phase = tonightPhase(now, r);
  const view = tonightView(now, phase, lock, r);
  const upcoming = phase.kind === 'morning' ? phase.next : nextNight(now, r);
  const program = programById(r.sessionId);
  const count = status ? selectionCount(status.selection) : 0;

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
    <Night>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.md, paddingBottom: space.xxxl, paddingHorizontal: SCREEN_PADDING }} showsVerticalScrollIndicator={false}>
        <Title>Tonight</Title>

        <View style={styles.hero} accessible accessibilityLabel={view.spoken}>
          <Image source={BEDROOM} style={styles.heroArt} resizeMode="cover" />
          <LinearGradient colors={['rgba(11,19,40,0)', 'rgba(11,19,40,0.92)']} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroText}>
            <Body style={styles.heroLabel}>{view.hero.label}</Body>
            <Title style={[styles.heroValue, lock.kind === 'active' && { color: color.amber }]}>{view.hero.value}</Title>
            <Caption tone="dim">{view.hero.sub}</Caption>
          </View>
        </View>

        <View style={styles.actions}>
          {view.primary && <Button testID="tonight-primary" label={view.primary.label} onPress={() => void act(view.primary!.action)} busy={lock.kind === 'activating'} />}
          {view.secondary.map((s) => <Button key={s.action} variant="quiet" label={s.label} onPress={() => void act(s.action)} />)}
          {view.lockAction.action && (
            <Button variant={view.lockAction.locked ? 'subtle' : 'quiet'} label={view.lockAction.label} onPress={() => void act(view.lockAction.action!)} />
          )}
        </View>

        {storageIssue && <View style={styles.notice}><Notice tone="danger" title="Storage problem" body={storageIssue} action={{ label: 'Dismiss', onPress: dismissStorageIssue }} /></View>}
        {night.error && <View style={styles.notice}><Notice tone="danger" title="Night Lock" body={night.error} action={{ label: 'Dismiss', onPress: night.clearError }} /></View>}
        <LockIssue lock={lock} />

        {phase.kind === 'morning' && <LastNight evening={phase.last.evening} />}

        {upcoming && (
          <View style={{ marginTop: space.xl }}>
            <Panel label="Wind down">
              <RoutineCapsule time={formatTime(new Date(upcoming.start.getTime() - r.windDownMinutes * 60_000))} label={program.title} detail={`${program.minutes} min · ${program.pattern}`} onPress={() => void act('beginWindDown')} />
            </Panel>
            <View style={styles.spine} />
            <Panel label="Phone off">
              <RoutineCapsule fill="dusk" time={formatTime(upcoming.start)} label="Apps go quiet" detail={count ? `${count} apps and categories` : 'Choose apps in Settings'} onPress={() => router.push('/schedule')} />
            </Panel>
            <View style={styles.spine} />
            <Panel label="Wake up">
              <RoutineCapsule fill="sunrise" time={formatTime(upcoming.end)} label="Apps come back" detail="Automatically" />
            </Panel>
          </View>
        )}
      </ScrollView>
    </Night>
  );
}

function Panel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.panel}>
      <Label tone="dim" style={{ marginBottom: space.md }}>{label}</Label>
      {children}
    </View>
  );
}

function LastNight({ evening }: { evening: string }) {
  const { saved } = useApp();
  const health = useHealth();
  const now = Date.now();
  const shielded = saved.nights.filter((n) => eveningKey(n.start) === evening).reduce((s, n) => s + ((n.end ?? now) - n.start) / 60_000, 0);
  const sleep = health.sleep.get(evening);
  return (
    <View style={[styles.panel, { marginTop: space.xl, flexDirection: 'row' }]}>
      <View style={{ flex: 1 }}>
        <Label tone="dim">Last night</Label>
        <Title style={styles.stat}>{shielded ? formatDuration(shielded) : '—'}</Title>
        <Caption tone="dim">phone off</Caption>
      </View>
      {health.enabled && (
        <View style={{ flex: 1 }}>
          <Label tone="dim">Recorded sleep</Label>
          <Title style={[styles.stat, { color: color.sleep }]}>{sleep ? formatDuration(sleep) : '—'}</Title>
          <Caption tone="dim">from Apple Health</Caption>
        </View>
      )}
    </View>
  );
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
  hero: { height: 360, borderRadius: radius.lg, overflow: 'hidden', marginTop: space.lg, justifyContent: 'flex-end', backgroundColor: color.surface },
  heroArt: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  heroText: { padding: space.xl },
  heroLabel: { fontFamily: font.medium, color: color.text },
  heroValue: { fontFamily: font.bold, fontSize: 52, lineHeight: 58, marginVertical: 2 },
  actions: { marginTop: space.xl, gap: space.xs },
  notice: { marginTop: space.xl },
  panel: { padding: space.lg, borderRadius: radius.lg, backgroundColor: color.surface },
  spine: { width: 2, height: 16, marginLeft: space.xxl, backgroundColor: color.surface },
  stat: { fontFamily: font.bold, fontSize: 30, lineHeight: 36, marginTop: space.xs },
});
