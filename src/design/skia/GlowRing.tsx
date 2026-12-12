import { BlurMask, Canvas, Circle, Group, Path, RadialGradient, Skia, SweepGradient, vec } from '@shopify/react-native-skia';
import { useEffect, useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { color } from '../tokens';

type Props = {
  size: number;
  /** Breath level 0…1: ring swells, ripples spread and the glow brightens. */
  level: SharedValue<number>;
  /** Optional progress arc 0…1 drawn brighter on the track. */
  progress?: SharedValue<number>;
  intensity?: number;
  children?: ReactNode;
};

/** OffSwitch's signature glowing ring. Content renders centered inside it. */
export function GlowRing({ size, level, progress, intensity = 1, children }: Props) {
  const c = size / 2;
  const r = size * 0.33;
  const center = vec(c, c);
  const ring = useMemo(() => Skia.Path.Circle(c, c, r), [c, r]);

  const scale = useDerivedValue(() => [{ scale: 0.9 + 0.1 * level.value }]);
  const glowOpacity = useDerivedValue(() => (0.45 + 0.45 * level.value) * intensity);
  const arcEnd = useDerivedValue(() => (progress ? progress.value : 1));

  return (
    <View style={{ width: size, height: size }}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Circle cx={c} cy={c} r={r * 1.9} opacity={glowOpacity}>
          <RadialGradient c={center} r={r * 1.9} colors={['rgba(246,168,82,0.30)', 'rgba(224,123,54,0.10)', 'rgba(224,123,54,0)']} positions={[0, 0.5, 1]} />
        </Circle>
        {[0, 1, 2, 3].map((i) => (
          <Ripple key={i} index={i} c={c} r={r} level={level} intensity={intensity} />
        ))}
        <Group transform={scale} origin={center}>
          <Circle cx={c} cy={c} r={r * 0.94}>
            <RadialGradient c={vec(c, c - r * 0.3)} r={r} colors={['#2A3350', '#161D31', '#0E1322']} positions={[0, 0.7, 1]} />
          </Circle>
          <Group transform={[{ rotate: -Math.PI / 2 }]} origin={center}>
            <Path path={ring} style="stroke" strokeWidth={size * 0.035} color="rgba(246,168,82,0.18)" />
            <Path path={ring} style="stroke" strokeWidth={size * 0.05} strokeCap="round" start={0} end={arcEnd} opacity={glowOpacity}>
              <SweepGradient c={center} colors={[color.amberDeep, color.amberLight, color.amber, color.amberDeep]} />
              <BlurMask blur={size * 0.03} style="normal" />
            </Path>
            <Path path={ring} style="stroke" strokeWidth={size * 0.028} strokeCap="round" start={0} end={arcEnd}>
              <SweepGradient c={center} colors={[color.amberDeep, color.amberLight, color.amber, color.amberDeep]} />
            </Path>
          </Group>
        </Group>
      </Canvas>
      <View style={styles.center} pointerEvents="box-none">{children}</View>
    </View>
  );
}

function Ripple({ index, c, r, level, intensity }: { index: number; c: number; r: number; level: SharedValue<number>; intensity: number }) {
  const radius = useDerivedValue(() => r * (1.12 + index * 0.12 + level.value * (0.06 + index * 0.04)));
  const opacity = useDerivedValue(() => (0.34 - index * 0.07) * (0.5 + 0.5 * level.value) * intensity);
  return <Circle cx={c} cy={c} r={radius} style="stroke" strokeWidth={1.2} color={color.amber} opacity={opacity} />;
}

/** Slow idle breathing for decorative rings. Stops when inactive and holds still under Reduce Motion. */
export function useAmbientLevel(active: boolean, periodMs = 4800) {
  const level = useSharedValue(0.6);
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (!active || reduceMotion) {
      cancelAnimation(level);
      level.value = withTiming(0.6, { duration: 400 });
      return;
    }
    level.value = withRepeat(withTiming(1, { duration: periodMs, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(level);
  }, [active, reduceMotion, periodMs, level]);
  return level;
}

const styles = StyleSheet.create({
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
