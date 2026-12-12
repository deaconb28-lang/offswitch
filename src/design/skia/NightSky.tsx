import { BlurMask, Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { Platform } from 'react-native';

const WEB_STATIC = Platform.OS === 'web' ? { __destroyWebGLContextAfterRender: true } : {};

function rand(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Original hero sky: scattered stars, a soft amber moon-glow and haze. Drawn once. */
export function NightSky({ width, height, dim = false }: { width: number; height: number; dim?: boolean }) {
  const stars = useMemo(() => {
    const r = rand(42);
    return Array.from({ length: 70 }, () => ({ x: r() * width, y: r() * height * 0.95, s: 0.4 + r() * 1.2, a: 0.15 + r() * 0.55 }));
  }, [width, height]);
  return (
    <Canvas style={{ position: 'absolute', top: 0, left: 0, width, height }} pointerEvents="none" {...WEB_STATIC}>
      <Circle cx={width * 0.5} cy={height * 0.5} r={width * 0.62}>
        <RadialGradient c={vec(width * 0.5, height * 0.5)} r={width * 0.62} colors={[dim ? 'rgba(246,168,82,0.10)' : 'rgba(246,168,82,0.20)', 'rgba(224,123,54,0.06)', 'rgba(17,23,40,0)']} positions={[0, 0.5, 1]} />
      </Circle>
      {stars.map((s, i) => (
        <Circle key={i} cx={s.x} cy={s.y} r={s.s} color={`rgba(255, 236, 214, ${dim ? s.a * 0.6 : s.a})`} />
      ))}
      <Circle cx={width * 0.56} cy={height * 0.16} r={9} color="rgba(255, 220, 170, 0.9)">
        <BlurMask blur={6} style="solid" />
      </Circle>
      <Circle cx={width * 0.56 - 4.5} cy={height * 0.16 - 3} r={8} color="#18203A" />
    </Canvas>
  );
}
