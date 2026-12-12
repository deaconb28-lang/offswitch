import { router } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';
import { eveningKey } from '../../domain/history';
import { selectionCount, type NightLock } from '../../domain/nightLock';
import { programById } from '../../domain/programs';
import { nextNight, tonightPhase } from '../../domain/scheduling';
import { formatDuration, formatTime } from '../../domain/time';
import { Button, Group, Notice, Row, Screen } from '../../design/components';
import { confirm } from '../../design/confirm';
import { RockerSwitch } from '../../design/RockerSwitch';
import { color, font, space } from '../../design/tokens';
import { Body, Caption, Clock, Label, Mono } from '../../design/Type';
import { useApp } from '../../state/app';
import { useHealth } from '../../state/health';
import { useNight } from '../../state/night';
import { tonightView, type TonightAction } from './tonightView';

export function TonightScreen() {
  const { saved, storageIssue, dismissStorageIssue } = useApp();
  const night = useNight();
  const { now, lock, status } = night;
  const r = saved.routine;
  const phase = tonightPhase(now, r);
  const view = tonightView(now, phase, lock, r);
  const upcoming = phase.kind === 'morning' ? phase.next : nextNight(now, r);
  const [digits, meridiem] = view.clock.split(' ');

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
        if (await confirm('Turn your phone back on?', 'Your apps unlock for the rest of tonight. Night Lock is back at your next bedtime.', 'Turn on', true)) await night.endTonight();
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
    <Screen>
      <View accessible accessibilityLabel={view.spoken} style={{ marginTop: space.xl }}>
        <Label tone="faint">{view.label}</Label>
        <View style={styles.clockRow}>
          <Clock tone={lock.kind === 'active' ? 'amber' : 'default'}>{digits}</Clock>
          {meridiem && <Mono tone="dim" style={styles.meridiem}>{meridiem}</Mono>}
        </View>
        <Body tone="dim" style={{ maxWidth: 320 }}>{view.line}</Body>
      </View>

      <View style={styles.switchArea}>
        <RockerSwitch
          testID="night-switch"
          off={view.switch.off}
          disabled={!view.switch.action || lock.kind === 'activating'}
          label="Phone"
          hint={view.switch.caption}
          onFlip={() => view.switch.action && void act(view.switch.action)}
        />
        <Caption tone="faint" align="center" style={{ marginTop: space.lg }}>{view.switch.caption}</Caption>
      </View>

      {storageIssue && <View style={styles.notice}><Notice tone="danger" title="Storage problem" body={storageIssue} action={{ label: 'Dismiss', onPress: dismissStorageIssue }} /></View>}
      {night.error && <View style={styles.notice}><Notice tone="danger" title="Night Lock" body={night.error} action={{ label: 'Dismiss', onPress: night.clearError }} /></View>}
      <LockIssue lock={lock} />

      {phase.kind === 'morning' && <LastNight evening={phase.last.evening} />}

      {upcoming && (
        <View style={{ marginTop: space.xxl }}>
          <Label tone="faint" style={styles.groupLabel}>{phase.kind === 'morning' ? 'Tonight' : 'Your night'}</Label>
          <Group>
            <TimeRow time={formatTime(new Date(upcoming.start.getTime() - r.windDownMinutes * 60_000))} title="Wind down" detail={`${programById(r.sessionId).title}, ${programById(r.sessionId).minutes} min`} onPress={() => void act('beginWindDown')} />
            <TimeRow time={formatTime(upcoming.start)} title="Phone off" detail={status && selectionCount(status.selection) ? `${selectionCount(status.selection)} apps and categories go quiet` : 'Choose apps in Settings'} />
            <TimeRow time={formatTime(upcoming.end)} title="Phone on" detail="Everything comes back on its own" last />
          </Group>
        </View>
      )}

      <View style={{ marginTop: space.xl, gap: space.xs }}>
        {view.primary && <Button variant="secondary" label={view.primary.label} onPress={() => void act(view.primary!.action)} testID="tonight-primary" />}
        {view.secondary.map((s) => <Button key={s.action} variant="quiet" label={s.label} onPress={() => void act(s.action)} />)}
      </View>
    </Screen>
  );
}

function TimeRow({ time, title, detail, onPress, last }: { time: string; title: string; detail: string; onPress?: () => void; last?: boolean }) {
  return (
    <Row
      label={title}
      detail={detail}
      onPress={onPress}
      last={last}
      leading={<Mono tone="amber" style={styles.rowTime}>{time.replace(' ', ' ')}</Mono>}
    />
  );
}

function LastNight({ evening }: { evening: string }) {
  const { saved } = useApp();
  const health = useHealth();
  const now = Date.now();
  const shielded = saved.nights.filter((n) => eveningKey(n.start) === evening).reduce((s, n) => s + ((n.end ?? now) - n.start) / 60_000, 0);
  const resets = saved.sessions.filter((s) => s.completed && eveningKey(s.startedAt) === evening).length;
  const sleep = health.sleep.get(evening);
  return (
    <View style={{ marginTop: space.xxl }}>
      <Label tone="faint" style={styles.groupLabel}>Last night</Label>
      <Group>
        <Row label="Phone off" value={shielded ? formatDuration(shielded) : '—'} />
        <Row label="Resets finished" value={String(resets)} last={!health.enabled} />
        {health.enabled && <Row label="Recorded sleep" value={sleep ? formatDuration(sleep) : '—'} detail="From Apple Health" last />}
      </Group>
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
  clockRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: space.sm, marginBottom: space.xs },
  meridiem: { fontFamily: font.mono, fontSize: 20, marginLeft: space.sm },
  switchArea: { alignItems: 'center', marginTop: space.xxl },
  notice: { marginTop: space.xl },
  groupLabel: { marginBottom: space.sm, marginLeft: space.lg },
  rowTime: { width: 86, fontSize: 14, color: color.amber },
});
