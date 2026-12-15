import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SLEEP_TIMER_MINUTES, type Soundscape } from '../../domain/sounds';
import { SOUND_ART } from '../../design/art';
import { Button, IconButton } from '../../design/components';
import { color, font, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Body, Caption, Clock, Label, Mono, Title } from '../../design/Type';
import { describeError } from '../../services/native';
import { startLoop, type Loop } from '../../services/audio';

type Playback = { kind: 'stopped' } | { kind: 'starting' } | { kind: 'playing'; endsAt: number | null } | { kind: 'failed'; message: string };

const FADE_OUT_MS = 30_000;
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function SoundScreen({ sound }: { sound: Soundscape }) {
  const insets = useSafeAreaInsets();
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

  const playing = playback.kind === 'playing' || playback.kind === 'starting';
  const { height } = useWindowDimensions();
  const artH = Math.round(height * 0.7);
  const left = playback.kind === 'playing' && playback.endsAt ? playback.endsAt - now : timer ? timer * 60_000 : null;

  return (
    <View style={styles.screen}>
      <View style={[styles.art, { height: artH }]}>
        <Image source={SOUND_ART[sound.id]} style={styles.img} resizeMode="cover" accessibilityIgnoresInvertColors />
        <LinearGradient colors={['rgba(11,19,40,0)', 'rgba(11,19,40,0.55)', color.bgDeep]} locations={[0.35, 0.7, 1]} style={StyleSheet.absoluteFill} />
      </View>
      <View style={[styles.top, { top: insets.top + space.sm }]}>
        <IconButton icon="close" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/reset'))} />
      </View>
      <View style={[styles.root, { paddingBottom: insets.bottom + space.xl }]}>
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingBottom: space.xxl }}>
        <Label tone="dim">Sound for sleep</Label>
        <Title style={{ marginTop: space.sm }}>{sound.title}</Title>
        <Body tone="dim" style={{ marginTop: space.xs }}>{sound.detail}</Body>
        <Clock style={{ marginTop: space.xl }} accessibilityLabel={left ? `Stops in ${Math.ceil(left / 60_000)} minutes` : 'No timer'}>
          {left !== null ? mmss(left) : '--:--'}
        </Clock>
        <Caption tone="faint">{left !== null ? 'Fades out, then stops. Keeps playing with the screen locked.' : 'Plays until you stop it.'}</Caption>

        <View style={styles.timerRow} accessibilityRole="radiogroup" accessibilityLabel="Sleep timer">
          {[...SLEEP_TIMER_MINUTES, null].map((m) => {
            const on = timer === m;
            return (
              <Pressable key={String(m)} onPress={() => chooseTimer(m)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={m ? `Stop after ${m} minutes` : 'No timer'} style={[styles.timer, on && styles.timerOn]}>
                <Mono style={{ fontSize: 14, fontFamily: font.semibold, color: on ? color.bg : color.textDim }}>{m ? `${m} min` : 'Off'}</Mono>
              </Pressable>
            );
          })}
        </View>
      </View>

      {playback.kind === 'failed' && <Caption tone="danger" style={{ marginBottom: space.md }}>Couldn't play the sound: {playback.message}</Caption>}
      <Button label={playing ? 'Stop' : 'Play'} onPress={() => void (playing ? stop() : play())} busy={playback.kind === 'starting'} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bgDeep },
  art: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  img: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  root: { flex: 1, paddingHorizontal: SCREEN_PADDING },
  top: { position: 'absolute', right: SCREEN_PADDING, flexDirection: 'row', justifyContent: 'flex-end' },
  timerRow: { flexDirection: 'row', gap: space.sm, marginTop: space.xl },
  timer: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, backgroundColor: color.surface },
  timerOn: { backgroundColor: color.text },
});
