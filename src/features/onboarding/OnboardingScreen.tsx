import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, FadeInDown, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BREAK_MINUTES, selectionCount } from '../../domain/nightLock';
import { buildRoutine, canContinue, INITIAL_DRAFT, nextStep, prevStep, SCROLL_HABITS, scrollMinutes, STEPS, stepIndex, TRAPS, weeklyHoursBack, withTrap, yearlyHoursBack, type Draft, type Step } from '../../domain/onboarding';
import { ROUTINE_ISSUE_TEXT, routineIssue } from '../../domain/routine';
import { formatClock } from '../../domain/time';
import { Beacon } from '../../design/Beacon';
import { Button, Choice, Notice } from '../../design/components';
import { Glass } from '../../design/Glass';
import { HoldButton } from '../../design/HoldButton';
import { Icon, type IconName } from '../../design/Icon';
import { Smoke } from '../../design/Smoke';
import { TimePicker } from '../../design/TimePicker';
import { color, font, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Body, Caption, Label, Title } from '../../design/Type';
import { useApp } from '../../state/app';
import { useNight } from '../../state/night';
import { Paywall } from '../subscription/Paywall';

const DEMO_MS = 4000;

export function OnboardingScreen() {
  const { dispatch } = useApp();
  const night = useNight();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('welcome');
  const [draft, setDraft] = useState<Draft>(INITIAL_DRAFT);
  const [felt, setFelt] = useState(false);
  const set = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const routine = buildRoutine(draft);
  const lock = night.lock;
  const chosen = night.status ? selectionCount(night.status.selection) : 0;
  const weekly = weeklyHoursBack(draft);
  const yearly = yearlyHoursBack(draft);
  const rescueAt = formatClock(draft.bedtime);

  const finish = () => {
    dispatch({ type: 'completeOnboarding', at: Date.now(), profile: { goals: [], scroll: draft.scroll }, routine });
    router.replace('/');
  };
  const advance = () => {
    const n = nextStep(step);
    if (n) setStep(n);
    else finish();
  };
  const back = prevStep(step);

  const primary: { label: string; onPress: () => void; disabled?: boolean } | null = (() => {
    switch (step) {
      case 'welcome':
        return { label: 'Set up my rescue', onPress: advance };
      case 'reframe':
        return { label: 'Fix this', onPress: advance };
      case 'tax':
        return { label: 'Show me the rescue', onPress: advance, disabled: !canContinue(step, draft) };
      case 'demo':
        return { label: felt ? 'That felt good' : 'Hold the switch', onPress: advance, disabled: !felt };
      case 'screenTime':
        if (lock.kind === 'unauthorized' && lock.canAsk) return { label: 'Allow Screen Time', onPress: () => void night.requestAuthorization() };
        if (lock.kind === 'unauthorized') return { label: 'Open Settings', onPress: () => void Linking.openSettings() };
        return { label: 'Continue', onPress: advance };
      case 'apps':
        if (lock.kind === 'unconfigured') return { label: 'Choose apps', onPress: () => void night.chooseApps() };
        return { label: 'Continue', onPress: advance };
      case 'plan':
      case 'paywall':
        return null;
      default:
        return { label: 'Continue', onPress: advance, disabled: !canContinue(step, draft) };
    }
  })();

  const secondary =
    step === 'demo' && !felt
      ? { label: 'Skip', onPress: advance }
      : step === 'screenTime' && lock.kind === 'unauthorized'
        ? { label: 'Not now', onPress: advance }
        : step === 'apps' && lock.kind === 'unconfigured'
          ? { label: 'Choose later', onPress: advance }
          : null;

  const progressSteps = STEPS.length - 1;
  const at = stepIndex(step);

  return (
    <Smoke depth={step === 'welcome' || step === 'demo' ? 1 : 0.5}>
      {step !== 'welcome' && (
        <View style={[styles.top, { paddingTop: insets.top + space.sm }]}>
          <Pressable onPress={() => back && setStep(back)} accessibilityRole="button" accessibilityLabel="Back" hitSlop={12} style={styles.back}>
            <Icon name="back" size={22} color={color.text} weight={2} />
          </Pressable>
          <View style={styles.segments} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: progressSteps, now: at }}>
            {Array.from({ length: progressSteps }, (_, i) => (
              <View key={i} style={[styles.segment, i < at && styles.segmentOn]} />
            ))}
          </View>
          <View style={{ width: 32 }} />
        </View>
      )}

      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: space.xl, paddingTop: step === 'welcome' ? insets.top : 0 }} showsVerticalScrollIndicator={false}>
        <Animated.View key={step} entering={FadeIn.duration(450)} style={{ flexGrow: 1 }}>
          {step === 'welcome' && (
            <View style={[styles.pad, { flexGrow: 1, justifyContent: 'flex-end' }]}>
              <View style={{ alignItems: 'center', marginBottom: space.xxxl }}>
                <Beacon size={170} />
              </View>
              <Label tone="accent">OffSwitch · sleep rescue</Label>
              <Title style={styles.hero}>Your sleep doesn{'’'}t need more willpower. It needs a rescue.</Title>
              <Body tone="dim" style={{ marginTop: space.md }}>OffSwitch pulls you out of the late-night scroll and gets you to sleep.</Body>
            </View>
          )}

          {step === 'reframe' && (
            <View style={[styles.pad, { paddingTop: space.xxl }]}>
              <Rise i={0}><Title style={styles.statement}>Screen time apps act like strict parents.</Title></Rise>
              <Rise i={1}><IgnoreLoop /></Rise>
              <Rise i={2}>
                <Body tone="dim" style={{ marginTop: space.xl }}>At 1:30 AM, with nothing left in the tank, you don{'’'}t want a lecture. So you tap Ignore and keep going.</Body>
              </Rise>
              <Rise i={3}>
                <Body style={{ marginTop: space.lg, fontFamily: font.semibold }}>You{'’'}re not undisciplined. You{'’'}re up against a feed built to keep you there.</Body>
              </Rise>
            </View>
          )}

          {step === 'trap' && (
            <Prompt title="When does the scroll catch you?" body="We'll come get you just before.">
              {TRAPS.map((t, i) => (
                <Rise key={t.id} i={i}><Choice label={t.title} detail={t.detail} selected={draft.trap === t.id} onPress={() => setDraft((d) => withTrap(d, t.id))} /></Rise>
              ))}
            </Prompt>
          )}

          {step === 'window' && (
            <Prompt title="Your rescue window" body="Change it anytime.">
              <Glass radius={24}>
                <View style={[styles.timeRow, styles.divider]}>
                  <View>
                    <Body>Rescue starts</Body>
                    <Caption tone="faint">Your chosen apps go quiet</Caption>
                  </View>
                  <TimePicker label="Rescue starts" value={draft.bedtime} onChange={(bedtime) => set({ bedtime })} />
                </View>
                <View style={styles.timeRow}>
                  <View>
                    <Body>Phone back</Body>
                    <Caption tone="faint">Everything returns on its own</Caption>
                  </View>
                  <TimePicker label="Phone back" value={draft.wake} onChange={(wake) => set({ wake })} />
                </View>
              </Glass>
              {routineIssue(draft) && <Caption tone="danger" align="center" style={{ marginTop: space.md }}>{ROUTINE_ISSUE_TEXT[routineIssue(draft)!]}</Caption>}
            </Prompt>
          )}

          {step === 'tax' && (
            <Prompt title="How long does your phone keep you up?">
              {SCROLL_HABITS.map((h, i) => (
                <Rise key={h.id} i={i}><Choice label={h.title} selected={draft.scroll === h.id} onPress={() => set({ scroll: h.id })} /></Rise>
              ))}
              {weekly !== null && yearly !== null && (
                <Animated.View key={draft.scroll} entering={FadeInDown.duration(400)}>
                  <Glass radius={24} tint="#7F1D1D" style={styles.receipt}>
                    <Label tone="red">The morning tax</Label>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: space.sm }}>
                      <Title style={styles.receiptValue}>~{weekly}</Title>
                      <Body tone="dim" style={{ marginLeft: space.sm }}>hours a week</Body>
                    </View>
                    <Caption tone="dim">About {yearly} hours a year that could have been sleep.</Caption>
                  </Glass>
                </Animated.View>
              )}
            </Prompt>
          )}

          {step === 'demo' && (
            <View style={[styles.pad, { paddingTop: space.xl }]}>
              <Title align="center" style={styles.statement}>Don{'’'}t just lock the phone. Slow down first.</Title>
              <Body tone="dim" align="center" style={{ marginTop: space.md }}>
                Going straight from a fast feed to a black screen rarely sticks. A rescue slows you down, then turns the lights out.
              </Body>
              <HoldDemo onDone={() => setFelt(true)} done={felt} />
            </View>
          )}

          {step === 'screenTime' && (
            <Prompt title={`Let OffSwitch step in at ${rescueAt}`}>
              <PermissionCard icon="shield" title="Screen Time" body={`Turns off the apps you choose when a rescue starts. A ${BREAK_MINUTES}-minute break is always there if you truly need it.`} on={lock.kind !== 'unauthorized' && lock.kind !== 'unavailable'} />
              <PermissionCard icon="breath" title="Haptics and sound" body="Powers the slowing pulse and the lights-out cues. No permission needed." on />
              {lock.kind === 'unavailable' && <View style={{ marginTop: space.md }}><Notice title="Not available here" body={`${lock.reason} You can finish setting up and turn it on later.`} /></View>}
              {lock.kind === 'unauthorized' && !lock.canAsk && <View style={{ marginTop: space.md }}><Notice tone="danger" title="Screen Time access is off" body="Turn on OffSwitch in Settings › Screen Time › Apps with Screen Time Access." /></View>}
            </Prompt>
          )}

          {step === 'apps' && (
            <Prompt title="What pulls you in?" body="Pick the apps a rescue should switch off.">
              {lock.kind === 'unavailable' || lock.kind === 'unauthorized' ? (
                <Notice title="Choose apps later" body="Once Screen Time is on, pick apps in Settings." />
              ) : (
                <Glass radius={28} style={styles.count}>
                  <Title align="center" style={{ fontSize: 56, lineHeight: 62, fontFamily: font.extrabold, color: chosen ? color.accent : color.textFaint }}>{chosen}</Title>
                  <Body tone="dim" align="center">{chosen ? 'apps and categories, off during every rescue' : "Apple's app picker opens next"}</Body>
                  {chosen > 0 && <View style={{ marginTop: space.md }}><Button variant="quiet" label="Change apps" onPress={() => void night.chooseApps()} /></View>}
                </Glass>
              )}
            </Prompt>
          )}

          {step === 'plan' && (
            <Prompt title="Your rescue plan is ready">
              <Glass radius={28} style={{ padding: space.xl }}>
                <PlanLine label="Rescue window" value={`${rescueAt} to ${formatClock(draft.wake)}, every night`} />
                <PlanLine label="How it works" value="3 minutes: slow down, breathe, lights out" />
                <PlanLine label="Anytime" value="Rescue me now, one tap in OffSwitch" last={weekly === null} />
                {weekly !== null && <PlanLine label="What you get back" value={`Up to ${weekly} hours a week from the scroll`} accent last />}
              </Glass>
            </Prompt>
          )}

          {step === 'paywall' && <View style={styles.pad}><Paywall onDone={finish} dismissLabel="Not now" personal={{ scrollMinutes: scrollMinutes(draft), bedtime: draft.bedtime, weeklyHours: weekly }} /></View>}
        </Animated.View>
      </ScrollView>

      {step === 'plan' && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>
          <HoldButton testID="hold-commit" label="Hold to start tonight" doneLabel={`See you at ${rescueAt}`} onDone={advance} />
        </View>
      )}
      {(primary || secondary) && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>
          {primary && <Button testID="onboarding-continue" label={primary.label} onPress={primary.onPress} disabled={primary.disabled} busy={lock.kind === 'activating'} />}
          {secondary && <Button variant="subtle" label={secondary.label} onPress={secondary.onPress} />}
        </View>
      )}
    </Smoke>
  );
}

function Prompt({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <View style={[styles.pad, { paddingTop: space.xxl }]}>
      <Animated.View entering={FadeInDown.duration(450)} style={{ marginBottom: space.xxl }}>
        <Title style={styles.statement}>{title}</Title>
        {body && <Body tone="dim" style={{ marginTop: space.sm }}>{body}</Body>}
      </Animated.View>
      {children}
    </View>
  );
}

/** Answers arrive one after another under the question. */
function Rise({ i, children }: { i: number; children: ReactNode }) {
  return <Animated.View entering={FadeInDown.delay(160 + i * 90).duration(420)}>{children}</Animated.View>;
}

/** "Ignore limit", tapped again and again while the night disappears. Red rises as it goes. */
function IgnoreLoop() {
  const taps = ['12:15 AM', '12:40 AM', '1:20 AM', '2:30 AM'];
  return (
    <Glass radius={24} style={{ marginTop: space.xl, padding: space.lg, gap: space.sm }}>
      {taps.map((t, i) => {
        const hot = i === taps.length - 1;
        return (
          <Animated.View key={t} entering={FadeInDown.delay(500 + i * 420).duration(380)} style={styles.ignoreRow}>
            <View style={[styles.ignorePill, { opacity: 0.55 + i * 0.15 }, hot && { borderColor: color.red, backgroundColor: color.redWash }]}>
              <Caption style={{ fontFamily: font.semibold, color: hot ? color.red : color.textDim }}>Ignore limit · 15 min</Caption>
            </View>
            <Caption style={{ fontFamily: font.mono, color: hot ? color.red : color.textFaint }}>{t}</Caption>
          </Animated.View>
        );
      })}
    </Glass>
  );
}

const DEMO_STEPS = [
  { at: 0, time: '0:00', text: 'A pulse that slows down' },
  { at: 1 / 3, time: '0:48', text: 'Breathe with the light' },
  { at: 2 / 3, time: '2:00', text: 'Lights out, apps off until morning' },
];

/** A four-second taste of a rescue: hold the switch, feel the pulse slow, watch the screen dim. */
function HoldDemo({ onDone, done }: { onDone: () => void; done: boolean }) {
  const progress = useSharedValue(done ? 1 : 0);
  const veil = useSharedValue(0);
  const [p, setP] = useState(done ? 1 : 0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const started = useRef(0);
  const stopPulse = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const pulse = () => {
    const t = Math.min(1, (Date.now() - started.current) / DEMO_MS);
    setP(t);
    if (t >= 1) return;
    if (Platform.OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    timer.current = setTimeout(pulse, 380 + t * 520);
  };
  useEffect(() => stopPulse, []);
  const finish = () => {
    stopPulse();
    setP(1);
    veil.value = withTiming(0, { duration: 900 });
    if (Platform.OS === 'ios') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onDone();
  };
  const press = () => {
    if (done) return;
    started.current = Date.now();
    veil.value = withTiming(0.5, { duration: DEMO_MS, easing: Easing.linear });
    progress.value = withTiming(1, { duration: DEMO_MS, easing: Easing.linear }, (ok) => {
      if (ok) runOnJS(finish)();
    });
    pulse();
  };
  const release = () => {
    if (done || progress.value >= 1) return;
    stopPulse();
    cancelAnimation(progress);
    progress.value = withTiming(0, { duration: 500 });
    veil.value = withTiming(0, { duration: 500 });
    setP(0);
  };
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: 1 + progress.value * 0.12 }], opacity: 0.35 + progress.value * 0.65 }));
  const dim = useAnimatedStyle(() => ({ opacity: veil.value }));

  return (
    <View style={{ alignItems: 'center', marginTop: space.xxl }}>
      <Animated.View pointerEvents="none" style={[styles.dim, dim]} />
      <Pressable
        testID="hold-demo"
        onPressIn={press}
        onPressOut={release}
        accessibilityRole="button"
        accessibilityLabel="Hold to feel a rescue"
        accessibilityActions={[{ name: 'activate', label: 'Feel a rescue' }]}
        onAccessibilityAction={finish}
        style={styles.switch}
      >
        <Animated.View style={[styles.switchRing, ring]} />
        <Beacon size={150} active={p > 0 && p < 1} />
      </Pressable>
      <Caption tone="dim" style={{ marginTop: space.md }}>{done ? 'That’s a rescue, in four seconds.' : 'Press and hold'}</Caption>
      <View style={{ alignSelf: 'stretch', marginTop: space.xl, gap: space.md }}>
        {DEMO_STEPS.map((s) => {
          const on = p > s.at;
          return (
            <View key={s.time} style={styles.demoStep}>
              <Caption style={{ width: 44, fontFamily: font.mono, color: on ? color.accent : color.textFaint }}>{s.time}</Caption>
              <Body style={{ color: on ? color.text : color.textFaint }}>{s.text}</Body>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function PermissionCard({ icon, title, body, on }: { icon: IconName; title: string; body: string; on: boolean }) {
  return (
    <Glass radius={24} style={styles.permission}>
      <View style={styles.permissionIcon}><Icon name={icon} size={20} color={color.accent} /></View>
      <View style={{ flex: 1 }}>
        <Body style={{ fontFamily: font.semibold }}>{title}</Body>
        <Caption tone="dim" style={{ marginTop: 2 }}>{body}</Caption>
      </View>
      {on && <Icon name="check" size={18} color={color.accent} weight={2.4} />}
    </Glass>
  );
}

function PlanLine({ label, value, accent, last }: { label: string; value: string; accent?: boolean; last?: boolean }) {
  return (
    <View style={[{ paddingVertical: space.md }, !last && styles.divider]}>
      <Label tone="faint">{label}</Label>
      <Body style={{ marginTop: 4, fontFamily: font.semibold, color: accent ? color.accent : color.text }}>{value}</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: SCREEN_PADDING, paddingBottom: space.sm },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  segments: { flex: 1, flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.14)' },
  segmentOn: { backgroundColor: color.text },
  pad: { paddingHorizontal: SCREEN_PADDING },
  hero: { fontSize: 36, lineHeight: 42, marginTop: space.md, fontFamily: font.extrabold, letterSpacing: -1.2 },
  statement: { fontSize: 30, lineHeight: 34, fontFamily: font.display, letterSpacing: -0.9 },
  footer: { paddingHorizontal: SCREEN_PADDING, paddingTop: space.md, gap: space.xs },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingVertical: space.md, minHeight: 72 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hairline },
  receipt: { marginTop: space.md, padding: space.xl },
  receiptValue: { fontSize: 48, lineHeight: 54, fontFamily: font.extrabold, color: color.red, letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  ignoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ignorePill: { paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: color.hairlineStrong },
  switch: { width: 190, height: 190, alignItems: 'center', justifyContent: 'center' },
  switchRing: { position: 'absolute', width: 190, height: 190, borderRadius: 95, borderWidth: 2, borderColor: color.accent },
  demoStep: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  dim: { position: 'absolute', top: -600, bottom: -600, left: -SCREEN_PADDING, right: -SCREEN_PADDING, backgroundColor: '#000' },
  permission: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, marginBottom: space.sm },
  permissionIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accentWash },
  count: { alignItems: 'center', paddingVertical: space.xl },
});
