import { Canvas, Group, Line, RoundedRect, vec } from '@shopify/react-native-skia';
import { StyleSheet, Text, View } from 'react-native';
import { CHART_SPAN_MINUTES, type DaySummary } from '../../domain/history';
import { windowMinutes, type Routine } from '../../domain/routine';
import { color, space } from '../tokens';

const AXIS = [
  { m: 120, label: '8p' },
  { m: 360, label: '12a' },
  { m: 600, label: '4a' },
  { m: 840, label: '8a' },
];
const AXIS_W = 30;

/** Floating bars: when apps were actually shielded each evening, against the target window. */
export function WindowChart({ days, routine, width, height }: { days: DaySummary[]; routine: Routine; width: number; height: number }) {
  const plot = width - AXIS_W;
  const slot = plot / days.length;
  const barW = Math.max(3, Math.min(16, slot * 0.46));
  const y = (m: number) => (Math.min(CHART_SPAN_MINUTES, Math.max(0, m)) / CHART_SPAN_MINUTES) * height;
  const bed = (routine.bedtime - 18 * 60 + 1440) % 1440;
  const wake = bed + windowMinutes(routine);

  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        <View style={{ width: AXIS_W, height }}>
          {AXIS.map((a) => (
            <Text key={a.label} style={[styles.axis, { top: y(a.m) - 7 }]}>{a.label}</Text>
          ))}
        </View>
        <Canvas style={{ width: plot, height }}>
          <RoundedRect x={0} y={y(bed)} width={plot} height={y(wake) - y(bed)} r={6} color={color.amberWash} />
          {AXIS.map((a) => (
            <Line key={a.m} p1={vec(0, y(a.m))} p2={vec(plot, y(a.m))} color={color.hairline} strokeWidth={1} />
          ))}
          <Group>
            {days.map((d, i) =>
              d.span && d.span.to > d.span.from ? (
                <RoundedRect
                  key={d.key}
                  x={i * slot + (slot - barW) / 2}
                  y={y(d.span.from)}
                  width={barW}
                  height={Math.max(barW, y(d.span.to) - y(d.span.from))}
                  r={barW / 2}
                  color={d.kept ? color.amber : 'rgba(243, 239, 231, 0.26)'}
                />
              ) : null,
            )}
          </Group>
        </Canvas>
      </View>
      {days.length <= 7 && (
        <View style={{ flexDirection: 'row', marginLeft: AXIS_W, marginTop: space.sm }}>
          {days.map((d) => (
            <Text key={d.key} style={[styles.day, { width: slot }, !d.scheduled && { color: color.textFaint }]}>{d.letter}</Text>
          ))}
        </View>
      )}
    </View>
  );
}

/** Recorded sleep per evening from Apple Health, drawn in a separate cool tone. */
export function SleepBars({ days, width, height }: { days: DaySummary[]; width: number; height: number }) {
  const max = Math.max(9 * 60, ...days.map((d) => d.sleepMinutes ?? 0));
  const slot = width / days.length;
  const barW = Math.max(3, Math.min(16, slot * 0.46));
  return (
    <Canvas style={{ width, height }}>
      {days.map((d, i) => {
        if (!d.sleepMinutes) return null;
        const h = (d.sleepMinutes / max) * height;
        return <RoundedRect key={d.key} x={i * slot + (slot - barW) / 2} y={height - h} width={barW} height={h} r={barW / 2} color={color.sleep} />;
      })}
    </Canvas>
  );
}

const styles = StyleSheet.create({
  axis: { position: 'absolute', left: 0, fontSize: 11, color: color.textFaint, fontVariant: ['tabular-nums'] },
  day: { textAlign: 'center', fontSize: 12, color: color.textDim, fontWeight: '500' },
});
