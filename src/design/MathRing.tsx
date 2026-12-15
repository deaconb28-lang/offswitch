import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { color, font } from './tokens';
import { Body, Title } from './Type';

/** Counts to 100% around a ring, then calls onDone: a short pause before a personal result. */
export function MathRing({ label, onDone, size = 180, durationMs = 1800 }: { label: string; onDone: () => void; size?: number; durationMs?: number }) {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      const p = Math.min(100, Math.round(((Date.now() - start) / durationMs) * 100));
      setPct(p);
      if (p >= 100) {
        clearInterval(id);
        setTimeout(onDone, 500);
      }
    }, 40);
    return () => clearInterval(id);
  }, [durationMs, onDone]);
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ alignItems: 'center' }} accessible accessibilityLabel={`${label}, ${pct} percent`} accessibilityLiveRegion="polite">
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(242,239,234,0.14)" strokeWidth={6} fill="none" />
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color.amber} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={`${c} ${c}`} strokeDashoffset={c * (1 - pct / 100)} />
        </Svg>
        <Title style={{ fontFamily: font.bold, fontSize: 40, lineHeight: 46, fontVariant: ['tabular-nums'] }}>{pct}%</Title>
      </View>
      <Body style={{ fontFamily: font.semibold, fontSize: 20, marginTop: 24 }}>{label}</Body>
    </View>
  );
}
