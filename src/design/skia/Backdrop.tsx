import { Canvas, Circle, LinearGradient, Path, RadialGradient, Rect, Skia, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { color, gradient } from '../tokens';

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;
const WEB_STATIC = Platform.OS === 'web' ? { __destroyWebGLContextAfterRender: true } : {};

function dune(w: number, h: number, base: number, amp: number, phase: number, flip = false) {
  const p = Skia.PathBuilder.Make();
  const y = (x: number) => base + Math.sin(x / (w * 0.32) + phase) * amp + Math.sin(x / (w * 0.11) + phase * 2) * amp * 0.25;
  if (flip) {
    p.moveTo(0, 0).lineTo(0, y(0));
    for (let x = 0; x <= w; x += 6) p.lineTo(x, y(x));
    p.lineTo(w, 0).close();
  } else {
    p.moveTo(0, h).lineTo(0, y(0));
    for (let x = 0; x <= w; x += 6) p.lineTo(x, y(x));
    p.lineTo(w, h).close();
  }
  return p.build();
}

/** Midnight gradient with layered dunes and a faint warm flare. Static: drawn once per size. */
export function Backdrop() {
  const { width: w, height: h } = useWindowDimensions();
  const paths = useMemo(
    () => ({
      top1: dune(w, h, h * 0.1, h * 0.035, 0.6, true),
      top2: dune(w, h, h * 0.05, h * 0.03, 2.1, true),
      low1: dune(w, h, h * 0.72, h * 0.04, 1.3),
      low2: dune(w, h, h * 0.84, h * 0.03, 3.4),
    }),
    [w, h],
  );
  return (
    <Canvas style={FILL} pointerEvents="none" {...WEB_STATIC}>
      <Rect x={0} y={0} width={w} height={h}>
        <LinearGradient start={vec(0, 0)} end={vec(0, h)} colors={[...gradient.backdrop]} />
      </Rect>
      <Path path={paths.top1} color="rgba(40, 52, 82, 0.35)" />
      <Path path={paths.top2} color="rgba(46, 58, 92, 0.3)" />
      <Path path={paths.low1} color="rgba(30, 40, 66, 0.45)" />
      <Path path={paths.low2} color="rgba(22, 30, 52, 0.6)" />
      <Circle cx={w * 0.95} cy={h * 0.04} r={w * 0.55}>
        <RadialGradient c={vec(w * 0.95, h * 0.04)} r={w * 0.55} colors={['rgba(246,168,82,0.10)', 'rgba(246,168,82,0)']} />
      </Circle>
      <Rect x={0} y={h * 0.9} width={w} height={h * 0.1} color={color.bgDeep} opacity={0.4} />
    </Canvas>
  );
}
