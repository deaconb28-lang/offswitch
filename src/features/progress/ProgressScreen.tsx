import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { achievements, streaks, summarize } from '../../domain/history';
import { formatDuration, spokenDuration, WEEKDAY_SHORT } from '../../domain/time';
import { Button, Notice, Screen } from '../../design/components';
import { Icon } from '../../design/Icon';
import { BarRow, Card, IconTile, PageHeader, SectionLabel, StatRow } from '../../design/kit';
import { SleepBars, WindowChart } from '../../design/skia/WindowChart';
import { color, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Body, Caption, Heading } from '../../design/Type';
import { useApp } from '../../state/app';
import { useHealth } from '../../state/health';
import { useNight } from '../../state/night';
import { usePurchases } from '../../state/purchases';

type Range = 'week' | 'month';
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function ProgressScreen() {
  const { saved } = useApp();
  const { now } = useNight();
  const health = useHealth();
  const { premium } = usePurchases();
  const { width } = useWindowDimensions();
  const [range, setRange] = useState<Range>('week');
  const r = saved.routine;
  const span = range === 'week' ? 7 : 30;
  const locked = range === 'month' && !premium;

  const summary = useMemo(() => summarize(now, span, saved.nights, saved.sessions, health.sleep, r), [now, span, saved.nights, saved.sessions, health.sleep, r]);
  const runs = useMemo(() => streaks(now, saved.nights, r), [now, saved.nights, r]);
  const awards = achievements(runs.best, saved.nights, saved.sessions, now.getTime());
  const chartW = width - SCREEN_PADDING * 2 - space.lg * 2;
  const empty = saved.nights.length === 0 && saved.sessions.length === 0;
  const recent = [...summary.days].reverse().filter((d) => d.shieldedMinutes > 0 || d.scheduled).slice(0, range === 'week' ? 7 : 30);
  const maxMinutes = Math.max(600, ...recent.map((d) => d.shieldedMinutes));

  return (
    <Screen tabbed>
      <PageHeader title="Progress" subtitle={range === 'week' ? 'Last 7 nights' : 'Last 30 nights'} />

      <View style={styles.segment} accessibilityRole="tablist">
        {(['week', 'month'] as const).map((k) => (
          <Pressable key={k} onPress={() => setRange(k)} accessibilityRole="tab" accessibilityState={{ selected: range === k }} style={[styles.segmentItem, range === k && styles.segmentOn]}>
            <Text style={[styles.segmentText, range === k && { color: color.text }]}>{k === 'week' ? 'Week' : '30 days'}</Text>
          </Pressable>
        ))}
      </View>

      {empty ? (
        <Card style={{ marginTop: space.xl, alignItems: 'center', paddingVertical: space.xxl }}>
          <IconTile icon="moon" size={52} />
          <Heading align="center" style={{ marginTop: space.lg }}>Your first night starts the story</Heading>
          <Body tone="dim" align="center" style={{ marginTop: space.sm, maxWidth: 290 }}>When Night Lock runs, you'll see exactly when your apps were quiet. Finished resets show up here too.</Body>
        </Card>
      ) : locked ? (
        <View style={{ marginTop: space.xl }}>
          <Notice title="30-day trends are part of Plus" body="Your last 7 nights are always free. Plus shows longer trends and your full history." action={{ label: 'See OffSwitch Plus', onPress: () => router.push('/paywall') }} />
        </View>
      ) : (
        <>
          <Card style={{ marginTop: space.xl }}>
            <StatRow
              stats={[
                { label: 'Nights kept', value: `${summary.keptNights}/${summary.scheduledNights}`, accent: summary.keptNights > 0, spoken: `${summary.keptNights} of ${summary.scheduledNights} nights kept` },
                { label: 'Avg. shielded', value: summary.averageShieldedMinutes ? formatDuration(summary.averageShieldedMinutes) : '—', spoken: `Average shielded ${spokenDuration(summary.averageShieldedMinutes)}` },
                { label: 'Resets', value: String(summary.sessions) },
              ]}
            />
            <View style={{ marginTop: space.lg }} accessible accessibilityLabel={`Shielded windows for the last ${span} nights`}>
              <WindowChart days={summary.days} routine={r} width={chartW} height={150} />
            </View>
            <Caption tone="faint" style={{ marginTop: space.md }}>Amber nights started on time and lasted until wake. The band is your planned window.</Caption>
          </Card>

          <SectionLabel title="Your nights" action={<Caption tone="faint">Shielded time</Caption>} />
          <Card style={{ paddingVertical: space.sm }}>
            {recent.map((d) => {
              const date = new Date(`${d.key}T12:00:00`);
              const label = `${WEEKDAY_SHORT[date.getDay()]}, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
              const detail = d.shieldedMinutes === 0 ? 'Night Lock did not run' : d.kept ? 'Kept from bedtime to wake' : 'Started late or ended early';
              return <BarRow key={d.key} label={label} detail={detail} value={d.shieldedMinutes ? formatDuration(d.shieldedMinutes) : '—'} fraction={d.shieldedMinutes / maxMinutes} tone={d.kept ? 'amber' : 'dim'} />;
            })}
          </Card>

          {health.enabled ? (
            <>
              <SectionLabel title="Recorded sleep" action={<Caption tone="faint">Apple Health</Caption>} />
              <Card>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <Text style={[styles.big, { color: color.sleep }]}>{summary.averageSleepMinutes ? formatDuration(summary.averageSleepMinutes) : '—'}</Text>
                  <Caption tone="faint">average per night</Caption>
                </View>
                <View style={{ marginTop: space.md }}><SleepBars days={summary.days} width={chartW} height={64} /></View>
                <Caption tone="faint" style={{ marginTop: space.md }}>Recorded by Apple Health. OffSwitch never estimates sleep from shielded time.</Caption>
              </Card>
            </>
          ) : health.available ? (
            <Card style={{ marginTop: space.xl }}>
              <Heading>See recorded sleep</Heading>
              <Body tone="dim" style={{ marginTop: space.xs }}>Read sleep from Apple Health to see it beside your nights. Read-only, on this iPhone.</Body>
              <View style={{ marginTop: space.md, alignSelf: 'flex-start' }}><Button variant="quiet" label="Connect Apple Health" onPress={() => void health.enable()} /></View>
            </Card>
          ) : null}
          {health.error && <View style={{ marginTop: space.md }}><Notice tone="danger" title="Apple Health" body={health.error} /></View>}
        </>
      )}

      <SectionLabel title="Milestones" action={<Caption tone="faint">{`Best streak ${runs.best}`}</Caption>} />
      <Card style={{ paddingVertical: space.xs }}>
        {awards.map((a, i) => (
          <View key={a.id} style={[styles.award, i < awards.length - 1 && styles.divider]} accessible accessibilityLabel={`${a.title}. ${a.earned ? 'Earned' : 'Not yet'}. ${a.detail}`}>
            <View style={[styles.badge, a.earned && styles.badgeOn]}>
              <Icon name={a.earned ? 'check' : 'lock'} size={14} color={a.earned ? color.amberInk : color.textFaint} weight={2.2} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.awardTitle, !a.earned && { color: color.textDim }]}>{a.title}</Text>
              <Caption tone="faint" style={{ marginTop: 2 }}>{a.detail}</Caption>
            </View>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairline, alignSelf: 'flex-start' },
  segmentItem: { paddingHorizontal: space.lg, height: 34, justifyContent: 'center', borderRadius: radius.pill },
  segmentOn: { backgroundColor: 'rgba(60,72,104,0.9)' },
  segmentText: { color: color.textDim, fontSize: 14, fontWeight: '700' },
  big: { fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'] },
  award: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.md, gap: space.md },
  awardTitle: { color: color.text, fontSize: 16, fontWeight: '700' },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hairline },
  badge: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: color.raised },
  badgeOn: { backgroundColor: color.amber },
});
