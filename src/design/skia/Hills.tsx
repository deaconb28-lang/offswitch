import { BlurMask, Canvas, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { Platform } from 'react-native';
import { color } from '../tokens';

const WEB_STATIC = Platform.OS === 'web' ? { __destroyWebGLContextAfterRender: true } : {};

/** Glowing amber waveform hills: a calm signal settling down. */
export function Hills({ width, height, seed = 0, descending = false }: { width: number; height: number; seed?: number; descending?: boolean }) {
  const { line, fill } = useMemo(() => {
    const y = (x: number) => {
      const t = x / width;
      const settle = descending ? 0.25 + 0.6 * t : 0.5;
      const amp = descending ? 0.32 * (1 - t) + 0.06 : 0.3;
      return height * (settle + amp * Math.sin(t * Math.PI * 2.2 + seed) * (0.75 + 0.25 * Math.sin(t * 5 + seed)));
    };
    const l = Skia.PathBuilder.Make();
    l.moveTo(0, y(0));
    for (let x = 4; x <= width; x += 4) l.lineTo(x, y(x));
    const f = Skia.PathBuilder.Make();
    f.moveTo(0, height).lineTo(0, y(0));
    for (let x = 4; x <= width; x += 4) f.lineTo(x, y(x));
    f.lineTo(width, height).close();
    return { line: l.build(), fill: f.build() };
  }, [width, height, seed, descending]);

  return (
    <Canvas style={{ width, height }} {...WEB_STATIC}>
      <Path path={fill}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={['rgba(232,140,70,0.75)', 'rgba(150,85,45,0.4)', 'rgba(17,23,40,0)']} />
      </Path>
      <Path path={line} style="stroke" strokeWidth={6} color={color.amber} opacity={0.5}>
        <BlurMask blur={6} style="normal" />
      </Path>
      <Path path={line} style="stroke" strokeWidth={2.5} color={color.amberLight} strokeCap="round" />
    </Canvas>
  );
}

/** Smooth audio-style waveform for soundscapes. */
export function Waveform({ width, height, seed = 1 }: { width: number; height: number; seed?: number }) {
  const { line, fill } = useMemo(() => {
    const mid = height * 0.55;
    const y = (x: number) => {
      const t = x / width;
      const env = Math.sin(Math.PI * t);
      return mid - env * height * 0.32 * (Math.sin(t * 9 + seed) * 0.6 + Math.sin(t * 23 + seed * 2) * 0.4);
    };
    const l = Skia.PathBuilder.Make();
    l.moveTo(0, y(0));
    for (let x = 3; x <= width; x += 3) l.lineTo(x, y(x));
    const f = Skia.PathBuilder.Make();
    f.moveTo(0, height).lineTo(0, y(0));
    for (let x = 3; x <= width; x += 3) f.lineTo(x, y(x));
    f.lineTo(width, height).close();
    return { line: l.build(), fill: f.build() };
  }, [width, height, seed]);
  return (
    <Canvas style={{ width, height }} {...WEB_STATIC}>
      <Path path={fill}>
        <LinearGradient start={vec(0, height * 0.2)} end={vec(0, height)} colors={['rgba(246,168,82,0.5)', 'rgba(224,123,54,0.12)', 'rgba(224,123,54,0)']} />
      </Path>
      <Path path={line} style="stroke" strokeWidth={8} color={color.amber} opacity={0.45}>
        <BlurMask blur={8} style="normal" />
      </Path>
      <Path path={line} style="stroke" strokeWidth={3} color={color.amberLight} strokeCap="round" />
    </Canvas>
  );
}
