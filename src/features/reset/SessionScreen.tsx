import { router } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SessionRecord } from '../../domain/history';
import { totalSeconds, type Program } from '../../domain/programs';
import { PREPARE_MS, type SessionState } from '../../domain/session';
import { spokenDuration } from '../../domain/time';
import { soundById } from '../../domain/sounds';
import { Backdrop } from '../../design/skia/Backdrop';
import { Button, IconButton } from '../../design/components';
import { Icon } from '../../design/Icon';
import { GlowRing } from '../../design/skia/GlowRing';
import { color, space } from '../../design/tokens';
import { Accent, Body, Caption, Display, Heading, Title } from '../../design/Type';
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
  const ringSize = Math.min(width - space.xl, height * 0.48, 380);
  const live = state.status === 'running' || state.status === 'paused';
  const done = state.status === 'completed' || state.status === 'interrupted';
  const canLockAfter = done && (night.lock.kind === 'scheduled' || night.lock.kind === 'off');
  const chest = saved.prefs.haptics && Platform.OS === 'ios';
  const ringClock = live ? clock(session.secondsLeft) : clock(totalSeconds(program));

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.lg }]}>
      <Backdrop />
      <View style={styles.top}>
        <IconButton icon="close" label={done ? 'Close' : 'End session'} onPress={() => (live || state.status === 'preparing' ? session.end() : close())} />
        <Heading>{done ? program.title : 'Active Reset'}</Heading>
        <View style={{ width: 40 }} />
      </View>
      <View style={styles.hint}>
        {chest && !done && <Icon name="breath" size={16} color={color.amber} />}
        <Caption tone="dim" align="center">
          {done ? ' ' : chest ? 'Rest your phone on your chest and follow the pulse' : program.pattern}
        </Caption>
      </View>

      <View style={styles.center}>
        <GlowRing size={ringSize} level={session.level} intensity={state.status === 'paused' ? 0.55 : 1}>
          {done ? (
            <Icon name="check" size={ringSize * 0.16} color={color.amber} weight={2} />
          ) : (
            <>
              <Text style={[styles.clock, { fontSize: ringSize * 0.17 }]} accessibilityLabel={`${spokenDuration(session.secondsLeft / 60)} left`}>{ringClock}</Text>
              <Caption tone="dim">{program.guide.kind === 'scan' ? 'Body scan' : program.pattern}</Caption>
            </>
          )}
        </GlowRing>
      </View>

      <View style={styles.copy} accessibilityLiveRegion="polite">
        {state.status === 'preparing' && (
          <Animated.View entering={FadeIn.duration(600)} exiting={FadeOut.duration(400)} style={styles.centered}>
            <Display align="center">Settle in</Display>
            <Body tone="dim" align="center" style={{ marginTop: space.sm }}>Starting in {Math.ceil(PREPARE_MS / 1000)} seconds</Body>
          </Animated.View>
        )}
        {state.status === 'running' && (
          <Animated.View key={cue.key} entering={FadeIn.duration(500)} exiting={FadeOut.duration(300)} style={styles.centered}>
            {program.guide.kind === 'scan' ? (
              <>
                <Title align="center" style={{ maxWidth: 340 }}>{cue.label}</Title>
                <Caption tone="amber" align="center" style={{ marginTop: space.md }}>{cue.detail} · {cue.secondsLeft}</Caption>
              </>
            ) : (
              <>
                <Display align="center"><Accent>{cue.label}</Accent></Display>
                <Body tone="faint" align="center" style={{ marginTop: space.xs, fontVariant: ['tabular-nums'] }}>{cue.secondsLeft}</Body>
              </>
            )}
          </Animated.View>
        )}
        {state.status === 'paused' && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.centered}>
            <Display align="center">Paused</Display>
            <Body tone="dim" align="center" style={{ marginTop: space.sm }}>
              {state.reason === 'interruption' ? 'Something else needed your sound. Resume when you are ready.' : 'Take your time.'}
            </Body>
          </Animated.View>
        )}
        {state.status === 'completing' && (
          <Animated.View entering={FadeIn.duration(800)} style={styles.centered}>
            <Display align="center">Let it go</Display>
          </Animated.View>
        )}
        {done && (
          <Animated.View entering={FadeIn.duration(900)} style={styles.centered}>
            <Display align="center">
              {state.status === 'completed' ? <>Rest time.{'\n'}<Accent>You did it.</Accent></> : 'Stopped early'}
            </Display>
            <Body tone="dim" align="center" style={{ marginTop: space.md, maxWidth: 320 }}>
              {state.status === 'completed'
                ? canLockAfter
                  ? `${Math.round(totalSeconds(program) / 60)} calm minutes. Lock your feeds and sleep.`
                  : `${Math.round(totalSeconds(program) / 60)} calm minutes. Let the phone rest too.`
                : `You breathed for ${spokenDuration(state.elapsedMs / 60_000)}. Every minute counts.`}
            </Body>
          </Animated.View>
        )}
      </View>

      <View style={styles.controls}>
        {live && (
          <View style={{ alignSelf: 'stretch', gap: space.xs }}>
            <Button variant="secondary" label={state.status === 'running' ? 'Pause session' : 'Resume session'} onPress={state.status === 'running' ? session.pause : session.resume} />
            {state.status === 'paused' ? (
              <Button variant="subtle" label="End session" onPress={session.end} />
            ) : (
              <Caption tone="faint" align="center" style={{ marginTop: space.sm }}>
                {saved.prefs.soundscape ? soundById(saved.prefs.soundscape).title : 'Silence'} · Screen dims while you breathe
              </Caption>
            )}
          </View>
        )}
        {done && (
          <View style={{ alignSelf: 'stretch', gap: space.xs }}>
            {canLockAfter ? (
              <>
                <Button label="Close & sleep" onPress={() => void night.lockNow().then(close)} />
                <Button variant="quiet" label="Not yet" onPress={close} />
              </>
            ) : (
              <Button label="Done" onPress={close} />
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bgDeep, paddingHorizontal: space.xl },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, marginTop: space.sm, minHeight: 20 },
  center: { alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: 220 },
  clock: { color: color.text, fontWeight: '300', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  copy: { minHeight: 130, justifyContent: 'flex-start' },
  centered: { alignItems: 'center' },
  controls: { alignItems: 'center', minHeight: 110, justifyContent: 'flex-end' },
});
