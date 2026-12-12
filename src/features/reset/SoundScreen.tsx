import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SLEEP_TIMER_MINUTES, type Soundscape } from '../../domain/sounds';
import { IconButton } from '../../design/components';
import { Icon } from '../../design/Icon';
import { Backdrop } from '../../design/skia/Backdrop';
import { Waveform } from '../../design/skia/Hills';
import { color, glow, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Body, Caption, Heading, Title } from '../../design/Type';
import { describeError } from '../../services/native';
import { startLoop, type Loop } from '../../services/audio';

type Playback = { kind: 'stopped' } | { kind: 'starting' } | { kind: 'playing'; endsAt: number | null } | { kind: 'failed'; message: string };

const FADE_OUT_MS = 30_000;

export function SoundScreen({ sound }: { sound: Soundscape }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [playback, setPlayback] = useState<Playback>({ kind: 'stopped' });
  const [timer, setTimer] = useState<number | null>(30);
  const [now, setNow] = useState(Date.now());
  const loop = useRef<Loop | null>(null);

  const stop = async (fadeMs = 1200) => {
    const l = loop.current;
    loop.current = null;
    setPlayback({ kind: 'stopped' });
    await l?.stop(fadeMs);
  };

  const play = async () => {
    setPlayback({ kind: 'starting' });
    try {
      loop.current = await startLoop(sound.id, 0.85);
      setPlayback({ kind: 'playing', endsAt: timer ? Date.now() + timer * 60_000 : null });
    } catch (e) {
      setPlayback({ kind: 'failed', message: describeError(e) });
    }
  };

  // Sleep timer: a slow fade, then stop and release audio.
  useEffect(() => {
    if (playback.kind !== 'playing') return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (playback.endsAt && t >= playback.endsAt - FADE_OUT_MS && loop.current) void stop(Math.max(0, playback.endsAt - t));
    }, 1000);
    return () => clearInterval(id);
  }, [playback]);

  useEffect(() => () => void loop.current?.stop(300), []);

  const chooseTimer = (m: number | null) => {
    setTimer(m);
    if (playback.kind === 'playing') setPlayback({ kind: 'playing', endsAt: m ? Date.now() + m * 60_000 : null });
  };

  const remaining = playback.kind === 'playing' && playback.endsAt ? Math.max(0, Math.ceil((playback.endsAt - now) / 60_000)) : null;
  const cardW = width - SCREEN_PADDING * 2;
  const playing = playback.kind === 'playing' || playback.kind === 'starting';

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.xl }]}>
      <Backdrop />
      <View style={styles.top}>
        <View style={{ width: 40 }} />
        <Heading>Audio Session</Heading>
        <IconButton icon="close" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/reset'))} />
      </View>

      <View style={[styles.card, { height: Math.min(height * 0.34, 300) }]}>
        <Waveform width={cardW - 2} height={Math.min(height * 0.34, 300) - 2} seed={sound.id.length} />
      </View>

      <Title align="center" style={{ marginTop: space.xl }}>{sound.title}</Title>
      <Body tone="dim" align="center" style={{ marginTop: space.xs }}>{sound.detail}</Body>

      <View style={styles.controls}>
        <Pressable
          onPress={() => void (playing ? stop() : play())}
          accessibilityRole="button"
          accessibilityLabel={playing ? `Stop ${sound.title}` : `Play ${sound.title}`}
          style={({ pressed }) => [styles.play, glow(22, 0.55), pressed && { opacity: 0.85 }]}
        >
          <Icon name={playing ? 'pause' : 'play'} size={30} color={color.amberInk} weight={2.4} />
        </Pressable>
      </View>

      <View style={styles.timerRow} accessibilityRole="radiogroup" accessibilityLabel="Sleep timer">
        {[...SLEEP_TIMER_MINUTES, null].map((m) => {
          const on = timer === m;
          return (
            <Pressable
              key={String(m)}
              onPress={() => chooseTimer(m)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={m ? `Fade out after ${m} minutes` : 'Play until stopped'}
              style={[styles.timer, on && styles.timerOn]}
            >
              <Caption style={{ color: on ? color.amber : color.textDim, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{m ? `${m}m` : 'Off'}</Caption>
            </Pressable>
          );
        })}
      </View>
      <Caption tone="faint" align="center" style={{ marginTop: space.md }}>
        {playback.kind === 'failed'
          ? `Couldn't play: ${playback.message}`
          : remaining !== null
            ? `Fading out in ${remaining} min · keeps playing with the screen locked`
            : playing
              ? 'Plays until you stop it, even with the screen locked'
              : 'Fade-out timer'}
      </Caption>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bgDeep, paddingHorizontal: SCREEN_PADDING },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: { marginTop: space.xl, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairlineStrong },
  controls: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 120 },
  play: { width: 84, height: 84, borderRadius: 42, backgroundColor: color.amber, alignItems: 'center', justifyContent: 'center' },
  timerRow: { flexDirection: 'row', gap: space.sm, alignSelf: 'center' },
  timer: { width: 64, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairlineStrong, backgroundColor: 'rgba(28,36,56,0.6)' },
  timerOn: { borderColor: color.amber, borderWidth: 1.5, backgroundColor: color.amberWash },
});
