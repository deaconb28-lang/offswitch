import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { achievements, streaks, summarize } from '../../domain/history';
import { formatClock, formatDuration } from '../../domain/time';
import { SCENE_ART } from '../../design/art';
import { Group, Notice, Panel, Row, Screen } from '../../design/components';
import { Icon } from '../../design/Icon';
import { NightBars } from '../../design/NightBars';
import { color, font, radius, space } from '../../design/tokens';
import { Body, Caption, Heading, Label, LargeTitle, Title } from '../../design/Type';
import { useApp } from '../../state/app';
import { useHealth } from '../../state/health';
import { useNight } from '../../state/night';
import { usePurchases } from '../../state/purchases';

type Range = 'week' | 'month';
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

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
  const earned = awards.filter((a) => a.earned).length;
  const empty = saved.nights.length === 0 && saved.sessions.length === 0;

  return (
    <Screen depth={0.6}>
      <View style={styles.header}>
        <LargeTitle>Nights</LargeTitle>
        {!empty && (
          <View style={styles.segment} accessibilityRole="tablist">
            {(['week', 'month'] as const).map((k) => (
              <Pressable key={k} onPress={() => setRange(k)} hitSlop={6} accessibilityRole="tab" accessibilityState={{ selected: range === k }} style={[styles.segmentItem, range === k && styles.segmentOn]}>
                <Caption style={{ fontFamily: font.semibold, color: range === k ? color.text : color.textDim }}>{k === 'week' ? 'Week' : 'Month'}</Caption>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {empty ? (
        <View style={styles.hero}>
          <Image source={SCENE_ART.hills} style={styles.art} resizeMode="cover" accessibilityIgnoresInvertColors />
          <LinearGradient colors={['rgba(11,19,40,0.05)', 'rgba(11,19,40,0.92)']} locations={[0.25, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroText}>
            <Label tone="dim">Your first night</Label>
            <Title style={{ marginTop: space.sm }}>Starts at {formatClock(r.bedtime)}</Title>
            <Body tone="dim" style={{ marginTop: space.xs }}>Each night you keep shows up here: when your phone went quiet, and when it came back.</Body>
          </View>
        </View>
      ) : locked ? (
        <View style={{ marginTop: space.xl }}>
          <Notice title="A month of nights is in Plus" body="Your last 7 nights are always free." action={{ label: 'See Plus', onPress: () => router.push('/paywall') }} />
        </View>
      ) : (
        <>
          <View style={styles.hero} accessible accessibilityLabel={`${summary.keptNights} of ${summary.scheduledNights} nights kept. Current streak ${plural(runs.current, 'night')}.`}>
            <Image source={SCENE_ART.bedroom} style={styles.art} resizeMode="cover" accessibilityIgnoresInvertColors />
            <LinearGradient colors={['rgba(11,19,40,0.1)', 'rgba(11,19,40,0.94)']} locations={[0.1, 0.95]} style={StyleSheet.absoluteFill} />
            <View style={styles.heroText}>
              <Label tone="dim">{range === 'week' ? 'This week' : 'This month'}</Label>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: space.sm }}>
                <Title style={styles.big}>{summary.keptNights}</Title>
                <Heading tone="dim" style={{ marginLeft: space.sm }}>of {plural(summary.scheduledNights, 'night')} kept</Heading>
              </View>
              <Body tone="dim" style={{ marginTop: space.xs }}>
                {summary.averageShieldedMinutes ? `Phone off ${formatDuration(summary.averageShieldedMinutes)} a night, on average.` : 'No finished nights in this range yet.'}
              </Body>
            </View>
          </View>

          <View style={styles.tiles}>
            <Tile value={plural(runs.current, 'night')} label="Current streak" />
            <Tile value={plural(runs.best, 'night')} label="Best streak" />
            <Tile value={formatDuration(summary.shieldedMinutes) || '0m'} label="Phone off, total" />
            <Tile value={String(summary.sessions)} label={summary.sessions === 1 ? 'Reset finished' : 'Resets finished'} />
          </View>

          <Panel label={range === 'week' ? 'Last 7 nights' : 'Last 14 nights'} style={{ marginTop: space.xl }}>
            <NightBars days={range === 'week' ? summary.days : summary.days.slice(-14)} routine={r} />
            <View style={styles.legend}>
              <View style={[styles.swatch, { backgroundColor: color.amber }]} />
              <Caption tone="dim">Kept until morning</Caption>
              <View style={[styles.swatch, { backgroundColor: color.raised, marginLeft: space.lg }]} />
              <Caption tone="dim">Planned</Caption>
            </View>
          </Panel>

          {health.enabled ? (
            <Panel label="Recorded sleep" style={{ marginTop: space.xl }}>
              <Title style={{ color: color.sleep }}>{summary.averageSleepMinutes ? formatDuration(summary.averageSleepMinutes) : '—'}</Title>
              <Caption tone="dim">a night, from Apple Health. OffSwitch never estimates sleep.</Caption>
            </Panel>
          ) : health.available ? (
            <Group style={{ marginTop: space.xl }}>
              <Row icon="heart" label="Add recorded sleep" detail="Read-only, from Apple Health" onPress={() => void health.enable()} last />
            </Group>
          ) : null}
          {health.error && <View style={{ marginTop: space.md }}><Notice tone="danger" title="Apple Health" body={health.error} /></View>}
        </>
      )}

      <View style={styles.sectionHead}>
        <Label tone="dim">Milestones</Label>
        <Caption tone="faint">{earned} of {awards.length}</Caption>
      </View>
      <Group>
        {awards.map((a, i) => (
          <Row
            key={a.id}
            label={a.title}
            detail={a.detail}
            last={i === awards.length - 1}
            leading={
              <View style={[styles.badge, a.earned && styles.badgeOn]}>
                <Icon name={a.earned ? 'check' : 'moon'} size={14} color={a.earned ? color.amberInk : color.textFaint} weight={2.4} />
              </View>
            }
          />
        ))}
      </Group>
    </Screen>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}`}>
      <Heading style={{ fontFamily: font.bold, fontSize: 22, lineHeight: 28 }}>{value}</Heading>
      <Caption tone="dim" style={{ marginTop: 2 }}>{label}</Caption>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.lg },
  segment: { flexDirection: 'row', padding: 3, borderRadius: radius.pill, backgroundColor: color.surface },
  segmentItem: { paddingHorizontal: space.lg, height: 34, justifyContent: 'center', borderRadius: radius.pill },
  segmentOn: { backgroundColor: color.raised },
  hero: { marginTop: space.xl, height: 260, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: color.surface, justifyContent: 'flex-end' },
  art: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  heroText: { padding: space.xl },
  big: { fontFamily: font.bold, fontSize: 56, lineHeight: 60, letterSpacing: -1 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
  tile: { flexGrow: 1, flexBasis: '45%', padding: space.lg, borderRadius: radius.lg, backgroundColor: color.surface },
  legend: { flexDirection: 'row', alignItems: 'center', marginTop: space.md, gap: space.sm },
  swatch: { width: 14, height: 6, borderRadius: 3 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: space.xxl, marginBottom: space.sm, marginHorizontal: space.lg },
  badge: { width: 28, height: 28, borderRadius: 14, marginRight: space.md, alignItems: 'center', justifyContent: 'center', backgroundColor: color.raised },
  badgeOn: { backgroundColor: color.amber },
});
