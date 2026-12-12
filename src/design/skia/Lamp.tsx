import { Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

/** A single warm light, like a bedside lamp seen through its shade. It swells on the in-breath. */
export function Lamp({ size, level, dim = 1 }: { size: number; level: SharedValue<number>; dim?: number }) {
  const c = size / 2;
  const r = useDerivedValue(() => size * (0.2 + 0.26 * level.value));
  const opacity = useDerivedValue(() => (0.45 + 0.55 * level.value) * dim);
  return (
    <Canvas style={{ width: size, height: size }}>
      <Circle cx={c} cy={c} r={r} opacity={opacity}>
        <RadialGradient c={vec(c, c)} r={size * 0.46} colors={['#FFE2B3', '#FFC478', 'rgba(255,174,66,0.22)', 'rgba(255,174,66,0)']} positions={[0, 0.28, 0.62, 1]} />
      </Circle>
    </Canvas>
  );
}
