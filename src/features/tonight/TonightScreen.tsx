import { router } from 'expo-router';
import { useMemo } from 'react';
import { Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { eveningKey, streaks, summarize } from '../../domain/history';
import { selectionCount, type NightLock } from '../../domain/nightLock';
import { programById } from '../../domain/programs';
import { nextNight, tonightPhase } from '../../domain/scheduling';
import { formatDuration, formatTime } from '../../domain/time';
import { Notice, Screen } from '../../design/components';
import { confirm } from '../../design/confirm';
import { Icon } from '../../design/Icon';
import { Card, Chip, FloatingAction, IconTile, RoundButton, SectionLabel, StatRow, Suggestion } from '../../design/kit';
import { TAB_BAR_HEIGHT } from '../../design/PillTabBar';
import { NightSky } from '../../design/skia/NightSky';
import { WindowChart } from '../../design/skia/WindowChart';
import { color, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Caption, Heading } from '../../design/Type';
import { useApp } from '../../state/app';
import { useHealth } from '../../state/health';
import { useNight } from '../../state/night';
import { useReminders } from '../../state/reminders';
import { tonightView, type TonightAction } from './tonightView';

export function TonightScreen() {
  const { saved, dispatch, storageIssue, dismissStorageIssue } = useApp();
  const night = useNight();
  const health = useHealth();
  const reminders = useReminders();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { now, lock, status } = night;
  const r = saved.routine;
  const phase = tonightPhase(now, r);
  const view = tonightView(now, phase, lock, r);
  const program = programById(r.sessionId);
  const upcoming = phase.kind === 'morning' ? phase.next : nextNight(now, r);
  const count = status ? selectionCount(status.selection) : 0;

  const week = useMemo(() => summarize(now, 7, saved.nights, saved.sessions, health.sleep, r), [now, saved.nights, saved.sessions, health.sleep, r]);
  const run = useMemo(() => streaks(now, saved.nights, r).current, [now, saved.nights, r]);
  // Before noon, eveningKey(now) is last night; after noon it is tonight, so step back a day.
  const lastKey = eveningKey(now.getTime() - (now.getHours() >= 12 ? 86_400_000 : 0));
  const lastNight = week.days.find((d) => d.key === lastKey);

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
        if (await confirm('End Night Lock for tonight?', 'Your apps unlock now. Night Lock returns at your next bedtime.', 'End for tonight', true)) await night.endTonight();
        return;
      case 'seeWeek':
        return router.push('/progress');
      case 'chooseNights':
        return router.push('/schedule');
    }
  };

  const heroH = 300;
  const lockChip = lockChipFor(lock);
  const breakAction = view.secondary.find((s) => s.action === 'takeBreak');
  const endAction = view.secondary.find((s) => s.action === 'endTonight');
  const lockNowAction = view.secondary.find((s) => s.action === 'lockNow');

  return (
    <View style={{ flex: 1 }}>
      <Screen tabbed>
        <View style={{ position: 'absolute', top: -(insets.top + space.lg), left: -SCREEN_PADDING }} pointerEvents="none">
          <NightSky width={width} height={insets.top + heroH} dim={view.dim} />
        </View>
        <View style={styles.topBar}>
          <Text style={styles.wordmark}>OffSwitch</Text>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <RoundButton icon="help" label="How OffSwitch works" onPress={() => router.push('/help')} />
            <RoundButton icon="more" label="Routine" onPress={() => router.push('/schedule')} />
          </View>
        </View>

        <View style={styles.heroCopy} accessible accessibilityLabel={view.spoken}>
          <Text style={styles.heroLabel}>{view.center.label}</Text>
          <Text style={styles.heroValue} adjustsFontSizeToFit numberOfLines={1}>{view.center.value}</Text>
          <Chip label={view.center.caption} icon="moon" tone={lock.kind === 'active' ? 'live' : 'amber'} />
        </View>

        {storageIssue && <View style={styles.notice}><Notice tone="danger" title="Storage problem" body={storageIssue} action={{ label: 'Dismiss', onPress: dismissStorageIssue }} /></View>}
        {night.error && <View style={styles.notice}><Notice tone="danger" title="Night Lock needs attention" body={night.error} action={{ label: 'Dismiss', onPress: night.clearError }} /></View>}
        <LockIssue lock={lock} />

        <Card style={{ marginTop: space.xl }}>
          <StatRow
            stats={[
              { label: 'Last night', value: lastNight?.shieldedMinutes ? formatDuration(lastNight.shieldedMinutes) : '—', spoken: `Shielded last night ${lastNight?.shieldedMinutes ? formatDuration(lastNight.shieldedMinutes) : 'none'}` },
              { label: 'Streak', value: `${run} ${run === 1 ? 'night' : 'nights'}`, accent: run > 0 },
              { label: 'Resets', value: String(week.sessions), spoken: `${week.sessions} resets this week` },
            ]}
          />
          <View style={{ marginTop: space.lg }}>
            <WindowChart days={week.days} routine={r} width={width - SCREEN_PADDING * 2 - space.lg * 2} height={110} />
          </View>
        </Card>

        <SectionLabel title="Tonight" action={<Caption tone="faint">{upcoming ? `${formatTime(upcoming.start)} – ${formatTime(upcoming.end)}` : 'No nights planned'}</Caption>} />

        <Card onPress={() => void act('beginWindDown')} label={`Wind down with ${program.title}`}>
          <View style={styles.cardHead}>
            <IconTile icon="breath" />
            <Heading style={{ flex: 1, marginLeft: space.md }}>Wind down</Heading>
            <Icon name="chevron" size={16} color={color.textFaint} />
          </View>
          <View style={styles.chips}>
            <Chip label={phase.kind === 'windDown' ? 'Now' : 'Upcoming'} tone={phase.kind === 'windDown' ? 'live' : 'neutral'} />
            {upcoming && <Chip label={formatTime(new Date(upcoming.start.getTime() - r.windDownMinutes * 60_000))} />}
            <Chip label={`${program.title} · ${program.minutes} min`} />
          </View>
        </Card>

        <Card style={{ marginTop: space.md }}>
          <Pressable style={styles.cardHead} onPress={() => router.push('/schedule')} accessibilityRole="button" accessibilityLabel="Night Lock schedule">
            <IconTile icon="lock" />
            <Heading style={{ flex: 1, marginLeft: space.md }}>Night Lock</Heading>
            <Icon name="chevron" size={16} color={color.textFaint} />
          </Pressable>
          <View style={styles.chips}>
            <Chip label={lockChip.label} tone={lockChip.tone} icon={lockChip.icon} />
            {upcoming && <Chip label={`${formatTime(upcoming.start)} – ${formatTime(upcoming.end)}`} />}
          </View>
          <View style={styles.cardFoot}>
            <View style={styles.apps}>
              <Icon name="shield" size={14} color={color.textDim} />
              <Caption tone="dim" style={{ fontWeight: '600' }}>{count ? `${count} quiet` : 'No apps yet'}</Caption>
            </View>
            {lock.kind === 'unconfigured' && <SmallPill label="Choose apps" onPress={() => void night.chooseApps()} />}
            {lockNowAction && <SmallPill label="Lock now" onPress={() => void act('lockNow')} />}
            {breakAction && <SmallPill label={`Break (${lock.kind === 'active' ? lock.breaksLeft : 0}/2)`} onPress={() => void act('takeBreak')} />}
            {endAction && <SmallPill label="End tonight" subtle onPress={() => void act('endTonight')} />}
          </View>
        </Card>

        <Card style={{ marginTop: space.md }}>
          <View style={styles.cardHead}>
            <IconTile icon="sun" tone="neutral" />
            <Heading style={{ flex: 1, marginLeft: space.md }}>Wake</Heading>
          </View>
          <View style={styles.chips}>
            {upcoming && <Chip label={formatTime(upcoming.end)} />}
            <Chip label="Apps return by themselves" />
          </View>
        </Card>

        {r.reminderMinutes === null && (
          <Suggestion
            text={`Remind me ${r.windDownMinutes} min before bedtime`}
            onPress={async () => {
              if (reminders.permission !== 'granted' && (await reminders.request()) === 'denied') return void Linking.openSettings();
              dispatch({ type: 'setRoutine', routine: { ...r, reminderMinutes: r.windDownMinutes } });
            }}
          />
        )}
      </Screen>

      <View style={[styles.fabWrap, { bottom: Math.max(insets.bottom, space.md) + TAB_BAR_HEIGHT + space.md }]} pointerEvents="box-none">
        <FloatingAction
          label={view.primary.label}
          icon={view.primary.action === 'lockNow' ? 'lock' : view.primary.action === 'seeWeek' ? 'chart' : view.primary.action === 'chooseNights' ? 'plus' : 'breath'}
          busy={lock.kind === 'activating'}
          onPress={() => void act(view.primary.action)}
        />
      </View>
    </View>
  );
}

function lockChipFor(lock: NightLock): { label: string; tone: 'neutral' | 'amber' | 'solid' | 'live'; icon?: 'shield' } {
  switch (lock.kind) {
    case 'active':
    case 'activating':
      return { label: 'Blocking', tone: 'solid', icon: 'shield' };
    case 'overridden':
      return { label: 'On a break', tone: 'live' };
    case 'scheduled':
      return { label: 'Scheduled', tone: 'amber' };
    case 'off':
      return { label: 'Off', tone: 'neutral' };
    case 'failed':
      return { label: 'Not scheduled', tone: 'neutral' };
    case 'unconfigured':
      return { label: 'Needs apps', tone: 'neutral' };
    case 'unauthorized':
      return { label: 'Needs permission', tone: 'neutral' };
    case 'unavailable':
      return { label: 'iPhone only', tone: 'neutral' };
  }
}

function SmallPill({ label, onPress, subtle }: { label: string; onPress: () => void; subtle?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={({ pressed }) => [styles.smallPill, subtle && { backgroundColor: 'transparent' }, pressed && { opacity: 0.7 }]}>
      <Text style={[styles.smallPillText, subtle && { color: color.textDim }]}>{label}</Text>
    </Pressable>
  );
}

function LockIssue({ lock }: { lock: NightLock }) {
  const night = useNight();
  const content = (() => {
    switch (lock.kind) {
      case 'unavailable':
        return <Notice title="Night Lock isn't available here" body={lock.reason} />;
      case 'unauthorized':
        return lock.canAsk ? (
          <Notice
            title="Allow Screen Time"
            body="OffSwitch uses Apple's Screen Time to quiet the apps you choose at night. Your choices never leave this iPhone."
            action={{ label: 'Allow Screen Time', onPress: () => void night.requestAuthorization() }}
          />
        ) : (
          <Notice
            tone="danger"
            title="Screen Time access is off"
            body="Night Lock can't quiet apps until you allow it again in Settings › Screen Time › Apps with Screen Time Access."
            action={{ label: 'Open Settings', onPress: () => void Linking.openSettings() }}
          />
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
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wordmark: { color: color.amber, fontSize: 24, fontWeight: '800', letterSpacing: -0.6 },
  heroCopy: { alignItems: 'center', marginTop: space.xxl, gap: space.sm },
  heroLabel: { color: color.text, fontSize: 18, fontWeight: '700' },
  heroValue: { color: color.text, fontSize: 76, lineHeight: 84, fontWeight: '800', letterSpacing: -2.5, fontVariant: ['tabular-nums'] },
  notice: { marginTop: space.lg },
  cardHead: { flexDirection: 'row', alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md },
  cardFoot: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.lg, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline, borderStyle: 'dashed' },
  apps: { flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 'auto' },
  smallPill: { paddingHorizontal: space.md, height: 34, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: color.raised },
  smallPillText: { color: color.text, fontSize: 14, fontWeight: '700' },
  fabWrap: { position: 'absolute', left: space.lg, right: space.lg },
});
