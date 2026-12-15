import { StyleSheet, View } from 'react-native';
import { CHART_SPAN_MINUTES, type DaySummary } from '../domain/history';
import { windowMinutes, type Routine } from '../domain/routine';
import { formatDuration, WEEKDAY_SHORT } from '../domain/time';
import { color, space } from './tokens';
import { Mono } from './Type';

const TICKS = [
  { m: 120, t: '8p' },
  { m: 360, t: '12a' },
  { m: 600, t: '4a' },
  { m: 840, t: '8a' },
];
const pct = (m: number) => `${(Math.min(CHART_SPAN_MINUTES, Math.max(0, m)) / CHART_SPAN_MINUTES) * 100}%` as const;

/** One row per night on a 6 PM → 10 AM axis: when apps were actually quiet, against the planned window. */
export function NightBars({ days, routine }: { days: DaySummary[]; routine: Routine }) {
  const bed = (routine.bedtime - 18 * 60 + 1440) % 1440;
  const span = windowMinutes(routine);
  return (
    <View>
      <View style={styles.axis}>
        <View style={styles.dayCol} />
        <View style={styles.track}>
          {TICKS.map((t) => (
            <Mono key={t.t} tone="faint" style={[styles.tick, { left: pct(t.m) }]}>{t.t}</Mono>
          ))}
        </View>
        <View style={styles.valueCol} />
      </View>
      {days.map((d) => {
        const date = new Date(`${d.key}T12:00:00`);
        return (
          <View key={d.key} style={styles.row} accessible accessibilityLabel={`${WEEKDAY_SHORT[date.getDay()]} ${date.getDate()}: ${d.shieldedMinutes ? formatDuration(d.shieldedMinutes) : 'no rescue'}${d.kept ? ', rescued' : ''}`}>
            <Mono tone={d.scheduled ? 'dim' : 'faint'} style={styles.dayCol}>{WEEKDAY_SHORT[date.getDay()]} {String(date.getDate()).padStart(2, ' ')}</Mono>
            <View style={styles.track}>
              <View style={[styles.band, { left: pct(bed), width: pct(span) }]} />
              {TICKS.map((t) => <View key={t.t} style={[styles.gridline, { left: pct(t.m) }]} />)}
              {d.span && d.span.to > d.span.from && (
                <View style={[styles.bar, { left: pct(d.span.from), width: pct(d.span.to - d.span.from), backgroundColor: d.kept ? color.accent : color.textFaint }]} />
              )}
            </View>
            <Mono tone={d.shieldedMinutes ? 'default' : 'faint'} style={styles.valueCol}>{d.shieldedMinutes ? formatDuration(d.shieldedMinutes) : '—'}</Mono>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  axis: { flexDirection: 'row', height: 18, marginBottom: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', height: 30 },
  dayCol: { width: 58, fontSize: 13 },
  valueCol: { width: 66, textAlign: 'right', fontSize: 13 },
  track: { flex: 1, height: '100%', justifyContent: 'center' },
  tick: { position: 'absolute', fontSize: 11, marginLeft: -9 },
  gridline: { position: 'absolute', top: 6, bottom: 6, width: StyleSheet.hairlineWidth, backgroundColor: color.hairline },
  band: { position: 'absolute', top: 7, bottom: 7, backgroundColor: color.raised, borderRadius: 3 },
  bar: { position: 'absolute', height: 6, borderRadius: 3 },
});
