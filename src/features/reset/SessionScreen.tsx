import { router } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SessionRecord } from '../../domain/history';
import { totalSeconds, type Program } from '../../domain/programs';
import type { SessionState } from '../../domain/session';
import { formatClock, spokenDuration } from '../../domain/time';
import { Button, IconButton } from '../../design/components';
import { Smoke } from '../../design/Smoke';
import { Lamp } from '../../design/skia/Lamp';
import { font, space } from '../../design/tokens';
import { Body, Heading, Mono, Title } from '../../design/Type';
import { useApp } from '../../state/app';
import { useNight } from '../../state/night';
import { useSession } from './useSession';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

export function SessionScreen({ program }: { program: Program }) {
  const { saved, dispatch } = useApp();
  const night = useNight();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const onFinish = useCallback(
    (s: SessionState, startedAt: number) => {
      if (s.status !== 'completed' && s.status !== 'interrupted') return;
      if (s.status === 'interrupted' && s.elapsedMs < 30_000) return;
      const record: SessionRecord = { id: `${program.id}-${startedAt}`, programId: program.id, startedAt, elapsedMs: s.elapsedMs, completed: s.status === 'completed' };
      dispatch({ type: 'recordSession', session: record });
    },
    [dispatch, program.id],
  );

  const session = useSession(program, saved.prefs, onFinish);
  const { state, cue } = session;
  useEffect(() => session.begin(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const lampSize = Math.min(width, height * 0.5, 420);
  const live = state.status === 'running' || state.status === 'paused';
  const done = state.status === 'completed' || state.status === 'interrupted';
  const canLockAfter = done && (night.lock.kind === 'scheduled' || night.lock.kind === 'off');
  const chest = saved.prefs.haptics && Platform.OS === 'ios';
  const remaining = live ? clock(session.secondsLeft) : clock(totalSeconds(program));
  const rescue = program.guide.kind === 'rescue';

  // Rescue: the last minute fades the screen toward black.
  const veil = useSharedValue(0);
  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.value }));
  useEffect(() => {
    const target = rescue && state.status === 'running' && session.secondsLeft <= 60 ? ((60 - session.secondsLeft) / 60) * 0.85 : rescue && state.status === 'completing' ? 0.85 : 0;
    veil.value = withTiming(target, { duration: 1000 });
  }, [rescue, state.status, session.secondsLeft, veil]);

  // Rescue: when it finishes, the apps go quiet until morning. The user asked for this by starting it.
  const rescued = useRef(false);
  useEffect(() => {
    if (!rescue || state.status !== 'completed' || rescued.current || !canLockAfter) return;
    rescued.current = true;
    void night.lockNow();
  }, [rescue, state.status, canLockAfter, night]);

  return (
    <Smoke depth={1}>
    <View style={[styles.root, { paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.lg }]}>
      <View style={styles.top}>
        <IconButton icon="close" label={done ? 'Close' : 'End session'} onPress={() => (live || state.status === 'preparing' ? session.end() : close())} />
        <Heading>{program.title}</Heading>
        <Mono tone="dim" style={styles.remaining} accessibilityLabel={`${spokenDuration(session.secondsLeft / 60)} left`}>{remaining}</Mono>
      </View>

      <View style={styles.center}>
        <Lamp size={lampSize} level={session.level} dim={state.status === 'paused' ? 0.45 : 1} />
      </View>

      <View style={styles.copy} accessibilityLiveRegion="polite">
        {state.status === 'preparing' && (
          <Animated.View entering={FadeIn.duration(600)} exiting={FadeOut.duration(400)} style={styles.centered}>
            <Title align="center">{rescue ? 'We\u2019ve got you' : 'Settle in'}</Title>
            <Body tone="dim" align="center" style={{ marginTop: space.sm, maxWidth: 300 }}>
              {rescue ? 'Three minutes to slow down. Then lights out, and your apps stay off until morning.' : chest ? 'Lie back and rest the phone on your chest.' : `${program.pattern}. Follow the light.`}
            </Body>
          </Animated.View>
        )}
        {state.status === 'running' && (
          <Animated.View key={cue.key} entering={FadeIn.duration(500)} exiting={FadeOut.duration(300)} style={styles.centered}>
            {program.guide.kind === 'scan' ? (
              <>
                <Title align="center" style={{ maxWidth: 330 }}>{cue.label}</Title>
                <Mono tone="faint" align="center" style={{ marginTop: space.md }}>{cue.detail?.toLowerCase()} · {cue.secondsLeft}</Mono>
              </>
            ) : (
              <>
                <Title align="center" style={styles.cue}>{cue.label}</Title>
                <Mono tone="faint" align="center" style={{ marginTop: space.xs, fontSize: 16 }}>{cue.detail ?? (cue.key.startsWith('drop') ? '' : cue.secondsLeft)}</Mono>
              </>
            )}
          </Animated.View>
        )}
        {state.status === 'paused' && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.centered}>
            <Title align="center">Paused</Title>
            <Body tone="dim" align="center" style={{ marginTop: space.sm }}>
              {state.reason === 'interruption' ? 'Another app took the sound. Resume when you are ready.' : 'Take your time.'}
            </Body>
          </Animated.View>
        )}
        {state.status === 'completing' && (
          <Animated.View entering={FadeIn.duration(800)} style={styles.centered}>
            <Title align="center">Let it go</Title>
          </Animated.View>
        )}
        {done && (
          <Animated.View entering={FadeIn.duration(900)} style={styles.centered}>
            <Title align="center">{state.status !== 'completed' ? 'Stopped early' : rescue ? 'Rescued.' : 'That\u2019s it for tonight'}</Title>
            <Body tone="dim" align="center" style={{ marginTop: space.sm, maxWidth: 300 }}>
              {state.status !== 'completed'
                ? `You breathed for ${spokenDuration(state.elapsedMs / 60_000)}.`
                : rescue
                  ? rescued.current || night.lock.kind === 'active'
                    ? `Your apps are off until ${formatClock(saved.routine.wake)}. Sleep well.`
                    : 'Put the phone down. You\u2019re done for tonight.'
                  : canLockAfter
                    ? 'Start your rescue now and keep the quiet going.'
                    : 'Put the phone down. You\u2019re done.'}
            </Body>
          </Animated.View>
        )}
      </View>

      <View style={styles.controls}>
        {live && (
          <View style={{ alignSelf: 'stretch', gap: space.xs }}>
            <Button variant="secondary" label={state.status === 'running' ? 'Pause' : 'Resume'} onPress={state.status === 'running' ? session.pause : session.resume} />
            {state.status === 'paused' && <Button variant="subtle" label="End session" onPress={session.end} />}
          </View>
        )}
        {done && (
          <View style={{ alignSelf: 'stretch', gap: space.xs }}>
            {canLockAfter && !rescue ? (
              <>
                <Button label="Rescue me now" onPress={() => void night.lockNow().then(close)} />
                <Button variant="subtle" label="Not yet" onPress={close} />
              </>
            ) : (
              <Button label="Done" onPress={close} />
            )}
          </View>
        )}
      </View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, veilStyle]} />
    </View>
    </Smoke>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: space.xl },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  remaining: { width: 52, textAlign: 'right', fontFamily: font.medium, fontSize: 15, fontVariant: ['tabular-nums'] },
  center: { alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: 220 },
  cue: { fontSize: 34, lineHeight: 38, fontFamily: font.display, letterSpacing: -0.8 },
  copy: { minHeight: 120 },
  centered: { alignItems: 'center' },
  controls: { alignItems: 'center', minHeight: 110, justifyContent: 'flex-end' },
});
