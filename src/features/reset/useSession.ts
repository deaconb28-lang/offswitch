import * as Brightness from 'expo-brightness';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';
import { useFrameCallback, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { cueAt, orbLevel, orbPlan, pulseIntervalMs, rescuePhaseAt, totalSeconds, type Cue, type Program } from '../../domain/programs';
import { elapsedMs, isLive, reduceSession, type SessionEvent, type SessionState } from '../../domain/session';
import { playChime, startLoop, type Loop } from '../../services/audio';
import { nativeApi } from '../../services/native';
import type { Prefs } from '../../services/persistence';

const DIM_LEVEL = 0.2;

/**
 * Runs one session on a single clock. React state changes only on transitions, cue changes and whole seconds;
 * the orb is evaluated per frame on the UI thread from the same timestamps.
 */
export function useSession(program: Program, prefs: Prefs, onFinish: (s: SessionState, startedAt: number) => void) {
  const totalMs = totalSeconds(program) * 1000;
  const plan = useMemo(() => orbPlan(program.guide), [program]);
  const reduceMotion = useReducedMotion();
  const [state, setState] = useState<SessionState>({ status: 'idle' });
  const stateRef = useRef(state);
  stateRef.current = state;
  const [secondsLeft, setSecondsLeft] = useState(Math.round(totalMs / 1000));
  const [cue, setCue] = useState<Cue>(() => cueAt(program, 0));

  const dispatch = useCallback((e: SessionEvent) => setState((s) => reduceSession(s, e, totalMs)), [totalMs]);

  // UI-thread mirror of the clock.
  const startedAt = useSharedValue(0);
  const pausedMs = useSharedValue(0);
  const pausedAt = useSharedValue(0);
  const running = useSharedValue(false);
  const level = useSharedValue(0.15);

  useEffect(() => {
    const s = state;
    running.value = s.status === 'running' || s.status === 'paused';
    if (s.status === 'running') {
      startedAt.value = s.startedAt;
      pausedMs.value = s.pausedMs;
      pausedAt.value = 0;
    } else if (s.status === 'paused') {
      pausedAt.value = s.pausedAt;
    } else if (s.status === 'preparing') {
      level.value = withTiming(0.15, { duration: 1200 });
    } else if (s.status === 'completing' || s.status === 'completed' || s.status === 'interrupted') {
      level.value = withTiming(0, { duration: 2200 });
    }
  }, [state, running, startedAt, pausedMs, pausedAt, level]);

  useFrameCallback(() => {
    if (!running.value || reduceMotion) return;
    const now = pausedAt.value || Date.now();
    level.value = orbLevel(plan, Math.max(0, now - startedAt.value - pausedMs.value) / 1000);
  });

  // JS ticker: drives transitions and once-per-second text. Never per-frame.
  useEffect(() => {
    if (!isLive(state) && state.status !== 'paused') return;
    const id = setInterval(() => {
      const now = Date.now();
      dispatch({ type: 'tick', now });
      const s = stateRef.current;
      if (s.status === 'running' || s.status === 'paused') {
        const el = elapsedMs(s, now, totalMs);
        setSecondsLeft(Math.ceil((totalMs - el) / 1000));
        const next = cueAt(program, el / 1000);
        setCue((c) => (c.key === next.key && c.secondsLeft === next.secondsLeft ? c : next));
      }
    }, 200);
    return () => clearInterval(id);
  }, [state, dispatch, program, totalMs]);

  // Cue side effects: haptics, voice, screen reader.
  const lastCue = useRef<string | null>(null);
  useEffect(() => {
    if (state.status !== 'running' || lastCue.current === cue.key) return;
    lastCue.current = cue.key;
    if (reduceMotion) level.value = withTiming(cue.kind === 'in' || cue.kind === 'holdFull' ? 0.85 : 0.2, { duration: 500 });
    if (prefs.haptics && Platform.OS === 'ios') {
      const api = nativeApi();
      if (api) api.playBreathHaptic(cue.kind === 'in' ? 'in' : cue.kind === 'out' ? 'out' : 'hold', cue.secondsLeft);
      else void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    }
    if ((program.guide.kind === 'scan' && cue.key.startsWith('scan')) || cue.key.startsWith('drop')) {
      if (prefs.voice) Speech.speak(cue.label, { rate: 0.82, pitch: 0.95 });
      AccessibilityInfo.announceForAccessibility(cue.label);
    } else if (program.guide.kind !== 'scan') {
      AccessibilityInfo.announceForAccessibility(cue.label);
    }
  }, [cue, state.status, prefs.haptics, prefs.voice, program.guide.kind, reduceMotion, level]);

  // Rescue, first phase: a heartbeat-like pulse that slows from 90 to 60 a minute. Haptics only; nothing is measured.
  useEffect(() => {
    const g = program.guide;
    if (g.kind !== 'rescue' || state.status !== 'running' || !prefs.haptics || Platform.OS !== 'ios' || reduceMotion) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const beat = () => {
      const s = stateRef.current;
      if (s.status !== 'running') return;
      const { phase, at } = rescuePhaseAt(g.phases, elapsedMs(s, Date.now(), totalMs) / 1000);
      if (phase.id !== 'slow') return;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setTimeout(() => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 140);
      timer = setTimeout(beat, pulseIntervalMs(at, phase.seconds));
    };
    beat();
    return () => clearTimeout(timer);
  }, [program.guide, state.status, prefs.haptics, reduceMotion, totalMs]);

  // Soundscape bed follows the session state.
  const loop = useRef<Loop | null>(null);
  const loopStarting = useRef(false);
  useEffect(() => {
    const id = prefs.soundscape;
    if (!id) return;
    if (state.status === 'running' && !loop.current && !loopStarting.current) {
      loopStarting.current = true;
      startLoop(id, 0.55).then(
        (l) => {
          loopStarting.current = false;
          if (stateRef.current.status !== 'running') void l.stop(300);
          else loop.current = l;
        },
        () => (loopStarting.current = false),
      );
    } else if (state.status === 'paused') loop.current?.player.pause();
    else if (state.status === 'running') loop.current?.player.play();
    else if (state.status === 'completing' || state.status === 'completed' || state.status === 'interrupted') {
      void loop.current?.stop(2500);
      loop.current = null;
    }
  }, [state.status, prefs.soundscape]);

  // An audio interruption (call, Siri, another app) pauses the session rather than letting it drift.
  useEffect(() => {
    const l = loop.current;
    if (!l) return;
    let wasPlaying = false;
    const sub = l.player.addListener('playbackStatusUpdate', (st) => {
      if (st.playing) wasPlaying = true;
      else if (wasPlaying && stateRef.current.status === 'running') {
        wasPlaying = false;
        dispatch({ type: 'pause', now: Date.now(), reason: 'interruption' });
      }
    });
    return () => sub.remove();
  }, [state.status, dispatch]);

  // Dim the screen while the session is open and always restore the user's brightness.
  const original = useRef<number | null>(null);
  useEffect(() => {
    if (!prefs.dimScreen || Platform.OS !== 'ios') return;
    let cancelled = false;
    const dim = async () => {
      original.current ??= await Brightness.getBrightnessAsync();
      if (!cancelled) await Brightness.setBrightnessAsync(Math.min(original.current, DIM_LEVEL));
    };
    const restore = () => original.current !== null && Brightness.setBrightnessAsync(original.current).catch(() => undefined);
    void dim().catch(() => undefined);
    const sub = AppState.addEventListener('change', (s) => (s === 'active' ? void dim().catch(() => undefined) : void restore()));
    return () => {
      cancelled = true;
      sub.remove();
      void restore();
    };
  }, [prefs.dimScreen]);

  // Leaving the app pauses; the session never keeps counting in the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active' && stateRef.current.status === 'running') dispatch({ type: 'pause', now: Date.now(), reason: 'background' });
    });
    return () => sub.remove();
  }, [dispatch]);

  // Completion and early exit are recorded exactly once.
  const sessionStart = useRef(0);
  if (state.status === 'running' && !sessionStart.current) sessionStart.current = state.startedAt;
  const finished = useRef(false);
  useEffect(() => {
    if (finished.current || (state.status !== 'completed' && state.status !== 'interrupted')) return;
    finished.current = true;
    if (state.status === 'completed') void playChime().catch(() => undefined);
    onFinish(state, sessionStart.current);
  }, [state, onFinish]);

  useEffect(
    () => () => {
      Speech.stop();
      nativeApi()?.stopHaptics();
      void loop.current?.stop(400);
    },
    [],
  );

  return {
    state,
    cue,
    level,
    secondsLeft,
    totalMs,
    begin: () => dispatch({ type: 'prepare', now: Date.now() }),
    pause: () => dispatch({ type: 'pause', now: Date.now(), reason: 'user' }),
    resume: () => dispatch({ type: 'resume', now: Date.now() }),
    end: () => dispatch({ type: 'end', now: Date.now() }),
  };
}
