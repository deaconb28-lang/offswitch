import { BlurMask, Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Rect, Skia, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { Platform } from 'react-native';
import type { SoundId } from '../../domain/sounds';
import { color } from '../tokens';

const WEB_STATIC = Platform.OS === 'web' ? { __destroyWebGLContextAfterRender: true } : {};

function rand(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rainScene(w: number, h: number) {
  const rnd = rand(11);
  const p = Skia.PathBuilder.Make();
  for (let i = 0; i < 90; i++) {
    const x = rnd() * (w + h * 0.3);
    const y = rnd() * h;
    const len = 8 + rnd() * 22;
    p.moveTo(x, y).lineTo(x - len * 0.28, y + len);
  }
  return p.build();
}

function tideScene(w: number, h: number) {
  return [0, 1, 2, 3, 4].map((band) => {
    const p = Skia.PathBuilder.Make();
    const base = h * (0.48 + band * 0.11);
    p.moveTo(0, base);
    for (let x = 0; x <= w; x += 4) p.lineTo(x, base + Math.sin(x / (22 + band * 6) + band) * (5 + band * 2));
    p.lineTo(w, h).lineTo(0, h).close();
    return p.build();
  });
}

function windScene(w: number, h: number) {
  return [0, 1, 2].map((i) => {
    const p = Skia.PathBuilder.Make();
    const y = h * (0.55 + i * 0.12);
    p.moveTo(-10, y).cubicTo(w * 0.3, y - 18, w * 0.6, y + 16, w + 10, y - 6);
    return p.build();
  });
}

/** Original, procedurally drawn artwork for each soundscape. */
export function SoundArt({ id, width, height }: { id: SoundId; width: number; height: number }) {
  const scene = useMemo(() => {
    const rnd = rand(id.length * 97);
    const stars = Array.from({ length: 40 }, () => ({ x: rnd() * width, y: rnd() * height * 0.6, r: 0.4 + rnd() * 1.1, a: 0.25 + rnd() * 0.6 }));
    const embers = Array.from({ length: 26 }, () => ({ x: width * (0.25 + rnd() * 0.5), y: height * (0.25 + rnd() * 0.65), r: 0.8 + rnd() * 2.6, a: 0.3 + rnd() * 0.7 }));
    return { stars, embers, rain: rainScene(width, height), tide: tideScene(width, height), wind: windScene(width, height) };
  }, [id, width, height]);

  return (
    <Canvas style={{ width, height }} {...WEB_STATIC}>
      {id === 'rain' && (
        <Group>
          <Rect x={0} y={0} width={width} height={height}>
            <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={['#121821', '#07090D']} />
          </Rect>
          <Path path={scene.rain} style="stroke" strokeWidth={1} color="rgba(190, 210, 230, 0.28)" strokeCap="round" />
          <Circle cx={width * 0.78} cy={height * 0.2} r={height * 0.32}>
            <RadialGradient c={vec(width * 0.78, height * 0.2)} r={height * 0.32} colors={['rgba(242,180,90,0.16)', 'rgba(242,180,90,0)']} />
          </Circle>
        </Group>
      )}
      {id === 'tide' && (
        <Group>
          <Rect x={0} y={0} width={width} height={height}>
            <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={['#0B1220', '#05070B']} />
          </Rect>
          <Circle cx={width * 0.32} cy={height * 0.36} r={height * 0.12} color="rgba(255, 226, 180, 0.85)">
            <BlurMask blur={6} style="solid" />
          </Circle>
          {scene.tide.map((p, i) => (
            <Path key={i} path={p} color={`rgba(${18 + i * 6}, ${30 + i * 8}, ${52 + i * 6}, ${0.55 + i * 0.1})`} />
          ))}
        </Group>
      )}
      {id === 'embers' && (
        <Group>
          <Rect x={0} y={0} width={width} height={height}>
            <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={['#0A0706', '#1A0D06']} />
          </Rect>
          <Circle cx={width / 2} cy={height * 1.05} r={height * 0.7}>
            <RadialGradient c={vec(width / 2, height * 1.05)} r={height * 0.7} colors={['rgba(232,120,50,0.55)', 'rgba(232,120,50,0)']} />
          </Circle>
          {scene.embers.map((e, i) => (
            <Circle key={i} cx={e.x} cy={e.y} r={e.r} color={`rgba(255, ${150 + Math.round(e.a * 80)}, 80, ${e.a})`}>
              <BlurMask blur={e.r * 1.4} style="solid" />
            </Circle>
          ))}
        </Group>
      )}
      {id === 'night-air' && (
        <Group>
          <Rect x={0} y={0} width={width} height={height}>
            <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={['#0B0E18', '#07080B']} />
          </Rect>
          {scene.stars.map((s, i) => (
            <Circle key={i} cx={s.x} cy={s.y} r={s.r} color={`rgba(243, 239, 231, ${s.a})`} />
          ))}
          {scene.wind.map((p, i) => (
            <Path key={i} path={p} style="stroke" strokeWidth={1.2} color={`rgba(242, 180, 90, ${0.18 + i * 0.08})`} strokeCap="round" />
          ))}
          <Rect x={0} y={height * 0.82} width={width} height={height * 0.18} color={color.bg} />
        </Group>
      )}
    </Canvas>
  );
}
