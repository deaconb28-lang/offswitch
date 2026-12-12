import { Canvas, Circle, Group, Line, Path, Skia, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { windowMinutes } from '../../domain/routine';
import { formatDuration, spokenDuration, type Minutes } from '../../domain/time';
import { color } from '../tokens';

const deg = (m: Minutes) => (m / 1440) * 360 - 90;
const LABELS = [
  { m: 0, t: '12a' },
  { m: 360, t: '6a' },
  { m: 720, t: '12p' },
  { m: 1080, t: '6p' },
];

/** 24-hour dial with midnight at the top; the amber arc is the Night Lock window. */
export function BedtimeDial({ bedtime, wake, size }: { bedtime: Minutes; wake: Minutes; size: number }) {
  const c = size / 2;
  const r = size * 0.34;
  const len = windowMinutes({ bedtime, wake });
  const arc = useMemo(() => Skia.PathBuilder.Make().addArc(Skia.XYWHRect(c - r, c - r, r * 2, r * 2), deg(bedtime), (len / 1440) * 360).build(), [c, r, bedtime, len]);
  const point = (m: Minutes, rr = r) => {
    const a = (deg(m) * Math.PI) / 180;
    return { x: c + rr * Math.cos(a), y: c + rr * Math.sin(a) };
  };
  const bed = point(bedtime);
  const wk = point(wake);

  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={`Night Lock window ${spokenDuration(len)}`}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Circle cx={c} cy={c} r={r} style="stroke" strokeWidth={14} color="rgba(246,168,82,0.12)" />
        <Group>
          {Array.from({ length: 24 }, (_, h) => {
            const o = point(h * 60, r - 16);
            const i = point(h * 60, r - (h % 6 === 0 ? 24 : 20));
            return <Line key={h} p1={vec(i.x, i.y)} p2={vec(o.x, o.y)} color={h % 6 === 0 ? color.hairlineStrong : color.hairline} strokeWidth={1} />;
          })}
        </Group>
        <Path path={arc} style="stroke" strokeWidth={14} strokeCap="round" color={color.amber} />
        <Circle cx={bed.x} cy={bed.y} r={9} color={color.bg} />
        <Circle cx={bed.x} cy={bed.y} r={5} color={color.amber} />
        <Circle cx={wk.x} cy={wk.y} r={9} color={color.bg} />
        <Circle cx={wk.x} cy={wk.y} r={5} color={color.text} />
      </Canvas>
      {LABELS.map((l) => {
        const p = point(l.m, r + 22);
        return <Text key={l.t} style={[styles.label, { left: p.x - 18, top: p.y - 8 }]}>{l.t}</Text>;
      })}
      <View style={styles.center} pointerEvents="none">
        <Text style={styles.duration}>{formatDuration(len)}</Text>
        <Text style={styles.caption}>of quiet</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { position: 'absolute', width: 36, textAlign: 'center', fontSize: 11, color: color.textFaint },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  duration: { fontSize: 34, fontWeight: '600', color: color.amber, fontVariant: ['tabular-nums'] },
  caption: { fontSize: 13, color: color.textDim, marginTop: 2 },
});
