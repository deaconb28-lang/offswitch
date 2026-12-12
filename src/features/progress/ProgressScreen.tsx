import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { achievements, streaks, summarize } from '../../domain/history';
import { formatDuration } from '../../domain/time';
import { Button, Group, Notice, Row, Screen } from '../../design/components';
import { Icon } from '../../design/Icon';
import { NightBars } from '../../design/NightBars';
import { color, radius, space } from '../../design/tokens';
import { Body, Caption, Label, LargeTitle, Mono } from '../../design/Type';
import { useApp } from '../../state/app';
import { useHealth } from '../../state/health';
import { useNight } from '../../state/night';
import { usePurchases } from '../../state/purchases';

type Range = 'week' | 'month';

export function ProgressScreen() {
  const { saved } = useApp();
  const { now } = useNight();
  const health = useHealth();
  const { premium } = usePurchases();
  const [range, setRange] = useState<Range>('week');
  const r = saved.routine;
  const span = range === 'week' ? 7 : 30;
  const locked = range === 'month' && !premium;
  const summary = useMemo(() => summarize(now, span, saved.nights, saved.sessions, health.sleep, r), [now, span, saved.nights, saved.sessions, health.sleep, r]);
  const runs = useMemo(() => streaks(now, saved.nights, r), [now, saved.nights, r]);
  const awards = achievements(runs.best, saved.nights, saved.sessions, now.getTime());
  const empty = saved.nights.length === 0 && saved.sessions.length === 0;

  const sentence =
    summary.scheduledNights === 0
      ? 'No planned nights have finished yet.'
      : `You kept ${summary.keptNights} of ${summary.scheduledNights} nights. Your phone was off ${summary.averageShieldedMinutes ? formatDuration(summary.averageShieldedMinutes) : 'no time'} a night on average.`;

  return (
    <Screen>
      <View style={styles.header}>
        <LargeTitle>Nights</LargeTitle>
        <View style={styles.segment} accessibilityRole="tablist">
          {(['week', 'month'] as const).map((k) => (
            <Pressable key={k} onPress={() => setRange(k)} hitSlop={6} accessibilityRole="tab" accessibilityState={{ selected: range === k }} style={[styles.segmentItem, range === k && styles.segmentOn]}>
              <Mono style={{ fontSize: 13, color: range === k ? color.text : color.textDim }}>{k === 'week' ? '7d' : '30d'}</Mono>
            </Pressable>
          ))}
        </View>
      </View>

      {empty ? (
        <Body tone="dim" style={{ marginTop: space.lg }}>Your first night will show up here: when your phone switched off, when it came back, and whether you kept it.</Body>
      ) : locked ? (
        <View style={{ marginTop: space.lg }}>
          <Notice title="30 days is part of Plus" body="Your last 7 nights are always free." action={{ label: 'See Plus', onPress: () => router.push('/paywall') }} />
        </View>
      ) : (
        <>
          <Body style={{ marginTop: space.lg }}>{sentence}</Body>
          <View style={{ marginTop: space.xl }}>
            <NightBars days={range === 'week' ? summary.days : summary.days.slice(-14)} routine={r} />
          </View>
          <Caption tone="faint" style={{ marginTop: space.md }}>
            Amber: switched off on time and kept until morning. Shaded: your planned window.{range === 'month' ? ' Showing the last 14 of 30.' : ''}
          </Caption>

          <Label tone="faint" style={styles.groupLabel}>Totals</Label>
          <Group>
            <Row label="Nights kept" value={`${summary.keptNights} of ${summary.scheduledNights}`} />
            <Row label="Phone off, total" value={formatDuration(summary.shieldedMinutes)} />
            <Row label="Resets finished" value={String(summary.sessions)} />
            <Row label="Current streak" value={`${runs.current} ${runs.current === 1 ? 'night' : 'nights'}`} />
            <Row label="Best streak" value={`${runs.best} ${runs.best === 1 ? 'night' : 'nights'}`} last />
          </Group>

          {health.enabled ? (
            <>
              <Label tone="faint" style={styles.groupLabel}>Recorded sleep</Label>
              <Group>
                <Row label="Average per night" value={summary.averageSleepMinutes ? formatDuration(summary.averageSleepMinutes) : '—'} detail="From Apple Health, never estimated by OffSwitch" last />
              </Group>
            </>
          ) : health.available ? (
            <View style={{ marginTop: space.lg, alignSelf: 'flex-start' }}><Button variant="quiet" label="Show recorded sleep from Apple Health" onPress={() => void health.enable()} /></View>
          ) : null}
          {health.error && <View style={{ marginTop: space.md }}><Notice tone="danger" title="Apple Health" body={health.error} /></View>}
        </>
      )}

      <Label tone="faint" style={styles.groupLabel}>Milestones</Label>
      <Group>
        {awards.map((a, i) => (
          <Row
            key={a.id}
            label={a.title}
            detail={a.detail}
            last={i === awards.length - 1}
            leading={<View style={{ width: 30 }}><Icon name={a.earned ? 'check' : 'lock'} size={16} color={a.earned ? color.amber : color.textFaint} weight={2} /></View>}
          />
        ))}
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.lg },
  segment: { flexDirection: 'row', padding: 3, borderRadius: radius.sm, backgroundColor: color.surface },
  segmentItem: { paddingHorizontal: space.lg, height: 36, justifyContent: 'center', borderRadius: 8 },
  segmentOn: { backgroundColor: color.raised },
  groupLabel: { marginTop: space.xxl, marginBottom: space.sm, marginLeft: space.lg },
});
