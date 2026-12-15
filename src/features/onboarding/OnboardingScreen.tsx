import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { selectionCount } from '../../domain/nightLock';
import { buildRoutine, canContinue, GOALS, INITIAL_DRAFT, nextStep, prevStep, SCROLL_HABITS, scrollMinutes, STEPS, stepIndex, yearlyHoursBack, type Draft, type Step } from '../../domain/onboarding';
import { MathRing } from '../../design/MathRing';
import { programById } from '../../domain/programs';
import { ROUTINE_ISSUE_TEXT, routineIssue } from '../../domain/routine';
import { formatClock, wrapMinutes, WEEKDAY_LETTER, WEEKDAY_SHORT, WEEKDAYS, type Weekday } from '../../domain/time';
import { Button, Choice, Notice } from '../../design/components';
import { HoldButton } from '../../design/HoldButton';
import { Icon } from '../../design/Icon';
import { Night } from '../../design/Night';
import { RoutineCapsule } from '../../design/RoutineCapsule';
import { TimePicker } from '../../design/TimePicker';
import { color, font, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Body, Caption, Label, Title } from '../../design/Type';
import { useApp } from '../../state/app';
import { useNight } from '../../state/night';
import { useReminders } from '../../state/reminders';
import { Paywall } from '../subscription/Paywall';

/** Generated illustrations are 688 × 1024. */
const ART_ASPECT = 688 / 1024;
const ART = {
  hills: require('../../../assets/art/hills.jpg') as ImageSourcePropType,
  bedroom: require('../../../assets/art/bedroom.jpg') as ImageSourcePropType,
};
const PRESETS: { label: string; nights: Weekday[] }[] = [
  { label: 'Every night', nights: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'School nights', nights: [0, 1, 2, 3, 4] },
  { label: 'Weekends', nights: [5, 6] },
];
const BEDTIMES = [22 * 60, 22 * 60 + 30, 23 * 60, 23 * 60 + 30, 0];
const WAKES = [6 * 60, 6 * 60 + 30, 7 * 60, 7 * 60 + 30, 8 * 60];

export function OnboardingScreen() {
  const { dispatch } = useApp();
  const night = useNight();
  const reminders = useReminders();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('welcome');
  const [draft, setDraft] = useState<Draft>(INITIAL_DRAFT);
  const [remindersOn, setRemindersOn] = useState(false);
  const set = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const routine = { ...buildRoutine(draft), ...(remindersOn ? {} : { reminderMinutes: null }) };
  const lock = night.lock;
  const chosen = night.status ? selectionCount(night.status.selection) : 0;
  const hours = yearlyHoursBack(draft);

  const finish = () => {
    dispatch({ type: 'completeOnboarding', at: Date.now(), profile: { goals: draft.goals, scroll: draft.scroll }, routine });
    router.replace('/');
  };
  const advance = () => {
    const n = nextStep(step);
    if (n) setStep(n);
    else finish();
  };
  const afterMath = useCallback(() => setStep('news'), []);
  const firstName = draft.name.trim();
  const back = prevStep(step);

  const primary: { label: string; onPress: () => void; disabled?: boolean } | null = (() => {
    switch (step) {
      case 'welcome':
        return { label: 'Get started', onPress: advance };
      case 'paywall':
        return null;
      case 'apps':
        if (lock.kind === 'unconfigured') return { label: 'Choose apps', onPress: () => void night.chooseApps() };
        return { label: 'Next', onPress: advance };
      case 'reminders':
        return { label: 'Turn on reminders', onPress: () => void reminders.request().then((p) => (setRemindersOn(p === 'granted'), advance())) };
      case 'plan':
        return null;
      case 'math':
        return null;
      case 'name':
        return { label: firstName ? 'Next' : 'Skip', onPress: advance };
      case 'news':
        return { label: 'Tell me', onPress: advance };
      case 'insight':
        return { label: 'And the good news?', onPress: advance };
      case 'goodNews':
        return { label: 'Show me how', onPress: advance };
      case 'screenTime':
        if (lock.kind === 'unauthorized' && lock.canAsk) return { label: "Let's do this", onPress: () => void night.requestAuthorization() };
        if (lock.kind === 'unauthorized') return { label: 'Open Settings', onPress: () => void Linking.openSettings() };
        return { label: 'Next', onPress: advance };
      default:
        return { label: 'Next', onPress: advance, disabled: !canContinue(step, draft) };
    }
  })();

  const secondary =
    step === 'screenTime' && lock.kind === 'unauthorized'
      ? { label: 'Not now', onPress: advance }
      : step === 'apps' && lock.kind === 'unconfigured'
        ? { label: 'Choose later', onPress: advance }
        : step === 'reminders'
          ? { label: 'Not now', onPress: advance }
          : null;

  const progressSteps = STEPS.length - 2;
  const at = stepIndex(step);

  return (
    <Night depth={Math.min(1, at / (STEPS.length - 3))}>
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

      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: space.xl }} showsVerticalScrollIndicator={false}>
        <Animated.View key={step} entering={FadeIn.duration(400)} style={{ flexGrow: 1 }}>
          {step === 'welcome' && (
            <View style={{ flexGrow: 1 }}>
              <Art source={ART.hills} height={0.64} />
              <View style={styles.pad}>
                <Label tone="amber" align="center">OffSwitch</Label>
                <Title align="center" style={styles.hero}>Get your sleep back.</Title>
                <Body tone="dim" align="center" style={{ marginTop: space.md }}>
                  OffSwitch puts your phone to bed at night, so you can finally rest.
                </Body>
              </View>
            </View>
          )}

          {step === 'name' && (
            <Prompt title="What should we call you?" body="So your plan feels like yours.">
              <TextInput
                value={draft.name}
                onChangeText={(name) => set({ name: name.slice(0, 30) })}
                placeholder="First name"
                placeholderTextColor={color.textFaint}
                autoCapitalize="words"
                autoComplete="given-name"
                returnKeyType="next"
                onSubmitEditing={advance}
                accessibilityLabel="First name"
                style={styles.input}
              />
            </Prompt>
          )}

          {step === 'math' && (
            <View style={[styles.pad, styles.centerFill]}>
              <MathRing label="Let's do the math" onDone={afterMath} />
            </View>
          )}

          {step === 'news' && (
            <View style={[styles.pad, styles.centerFill]}>
              <Title align="center" style={styles.statement}>{firstName ? `${firstName}, there's` : "There's"} some hard news, and some good news.</Title>
            </View>
          )}

          {step === 'goodNews' && (
            <View style={{ flexGrow: 1 }}>
              <Art source={ART.bedroom} height={0.5} />
              <View style={styles.pad}>
                <Label tone="amber" align="center">The good news</Label>
                <Title align="center" style={styles.hero}>You can have those nights back.</Title>
                <Body tone="dim" align="center" style={{ marginTop: space.md }}>
                  Starting tonight, OffSwitch puts your phone to bed at a time you choose, so you don't have to rely on willpower.
                </Body>
              </View>
            </View>
          )}

          {step === 'goals' && (
            <Prompt title="What's keeping you up?" body="Pick everything that sounds like you.">
              {GOALS.map((g, i) => (
                <Rise key={g.id} i={i}><Choice multi label={g.title} selected={draft.goals.includes(g.id)} onPress={() => set({ goals: draft.goals.includes(g.id) ? draft.goals.filter((x) => x !== g.id) : [...draft.goals, g.id] })} /></Rise>
              ))}
            </Prompt>
          )}

          {step === 'scroll' && (
            <Prompt title="How long do you scroll in bed?" body="On a usual night. This stays on your phone.">
              <ScrollDial value={draft.scroll} onChange={(scroll) => set({ scroll })} />
            </Prompt>
          )}

          {step === 'bedtime' && (
            <Prompt title="When should your phone go to bed?" body="Your chosen apps go quiet at this time.">
              <TimeChoices values={BEDTIMES} value={draft.bedtime} label="Bedtime" onChange={(bedtime) => set({ bedtime })} />
            </Prompt>
          )}

          {step === 'wake' && (
            <Prompt title="And wake up?" body="Everything comes back on its own.">
              <TimeChoices values={WAKES} value={draft.wake} label="Wake up" onChange={(wake) => set({ wake })} />
              {routineIssue(draft) && <Caption tone="danger" align="center" style={{ marginTop: space.md }}>{ROUTINE_ISSUE_TEXT[routineIssue(draft)!]}</Caption>}
            </Prompt>
          )}

          {step === 'nights' && (
            <Prompt title="Which nights?" body="Friday means Friday night, even after midnight.">
              <View style={styles.days}>
                {WEEKDAYS.map((d) => {
                  const on = draft.nights.includes(d);
                  return (
                    <Pressable key={d} onPress={() => set({ nights: on ? draft.nights.filter((x) => x !== d) : [...draft.nights, d].sort() })} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${WEEKDAY_SHORT[d]} night`} style={[styles.day, on && styles.dayOn]}>
                      <Body style={{ fontFamily: font.semibold, color: on ? color.bg : color.textDim }}>{WEEKDAY_LETTER[d]}</Body>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ marginTop: space.xl }}>
                {PRESETS.map((p, i) => (
                  <Rise key={p.label} i={i + 1}><Choice label={p.label} selected={p.nights.length === draft.nights.length && p.nights.every((d) => draft.nights.includes(d))} onPress={() => set({ nights: p.nights })} /></Rise>
                ))}
              </View>
            </Prompt>
          )}

          {step === 'insight' && hours !== null && (
            <View style={[styles.pad, { paddingTop: space.xxl }]}>
              <Label tone="faint" align="center">Every year</Label>
              <Title align="center" style={styles.bigNumber}>{hours} hours</Title>
              <Body align="center" style={{ fontFamily: font.medium, fontSize: 20, lineHeight: 28 }}>scrolling in bed</Body>
              <YearOfNights lit={Math.max(1, Math.round(hours / 24))} />
              <Body tone="dim" align="center" style={{ marginTop: space.xl }}>
                That's about {Math.round(hours / 24)} full days a year, awake in the dark with your phone.
              </Body>
              <Title align="center" style={{ marginTop: space.xl }}>It doesn't have to be.</Title>
            </View>
          )}

          {step === 'screenTime' && (
            <View style={[styles.pad, { paddingTop: space.xxxl }]}>
              <Label tone="faint">Your answers</Label>
              {[
                `${SCROLL_HABITS.find((h) => h.id === draft.scroll)?.title ?? 'Some time'} in bed, most nights.`,
                draft.goals.includes('sleepSooner') ? "A mind that won't switch off." : 'Nights that run later than you want.',
                `I can help with that${firstName ? `, ${firstName}` : ''}.`,
                'To switch your apps off at bedtime, OffSwitch needs Screen Time permission. Your app choices stay private to you.',
              ].map((line, i) => (
                <Animated.View key={line} entering={FadeInDown.delay(250 + i * 650).duration(500)}>
                  <Body style={[styles.note, i >= 2 && { color: color.text }]}>{line}</Body>
                </Animated.View>
              ))}
              {lock.kind === 'unavailable' && <View style={{ marginTop: space.xl }}><Notice title="Not available here" body={`${lock.reason} You can finish setting up and turn it on later.`} /></View>}
              {lock.kind === 'unauthorized' && !lock.canAsk && <View style={{ marginTop: space.xl }}><Notice tone="danger" title="Screen Time access is off" body="Turn on OffSwitch in Settings › Screen Time › Apps with Screen Time Access." /></View>}
              {lock.kind !== 'unauthorized' && lock.kind !== 'unavailable' && <Caption tone="amber" style={{ marginTop: space.lg }}>Screen Time is on</Caption>}
            </View>
          )}

          {step === 'apps' && (
            <Prompt title="What should go quiet?" body="Social, video, games: whatever keeps you up.">
              {lock.kind === 'unavailable' || lock.kind === 'unauthorized' ? (
                <Notice title="Choose apps later" body="Once Screen Time is on, pick apps in Settings." />
              ) : (
                <View style={styles.count}>
                  <Title align="center" style={{ fontSize: 56, lineHeight: 62, color: chosen ? color.amber : color.textFaint }}>{chosen}</Title>
                  <Body tone="dim" align="center">{chosen ? 'apps and categories go quiet at bedtime' : "Apple's app picker opens next"}</Body>
                  {chosen > 0 && <View style={{ marginTop: space.md }}><Button variant="quiet" label="Change apps" onPress={() => void night.chooseApps()} /></View>}
                </View>
              )}
            </Prompt>
          )}

          {step === 'reminders' && (
            <Prompt title="A nudge before bed?" body={`${routine.windDownMinutes} minutes before ${formatClock(draft.bedtime)}, one quiet notification.`}>
              <View style={styles.notification} accessible accessibilityLabel="Example notification: Time to wind down">
                <View style={styles.notificationIcon}><Icon name="moon" size={18} color={color.amber} /></View>
                <View style={{ flex: 1 }}>
                  <Caption tone="faint">OffSwitch · {formatClock(wrapMinutes(draft.bedtime - routine.windDownMinutes))}</Caption>
                  <Body style={{ fontFamily: font.semibold }}>Time to wind down</Body>
                  <Caption tone="dim">{programById(routine.sessionId).title} is ready when you are.</Caption>
                </View>
              </View>
            </Prompt>
          )}

          {step === 'plan' && (
            <Prompt title="Your new night starts tonight" body="Change anything later. For now, make it a promise.">
              <Plan draft={draft} />
            </Prompt>
          )}

          {step === 'paywall' && <View style={styles.pad}><Paywall onDone={finish} dismissLabel="Not now" personal={{ scrollMinutes: scrollMinutes(draft), bedtime: draft.bedtime }} /></View>}
        </Animated.View>
      </ScrollView>

      {step === 'plan' && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>
          <HoldButton testID="hold-commit" label="Hold to commit" doneLabel="See you tonight" onDone={advance} />
        </View>
      )}
      {(primary || secondary) && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>
          {primary && <Button testID="onboarding-continue" label={primary.label} onPress={primary.onPress} disabled={primary.disabled} busy={lock.kind === 'activating'} />}
          {secondary && <Button variant="subtle" label={secondary.label} onPress={secondary.onPress} />}
        </View>
      )}
    </Night>
  );
}

/** Full-width art, anchored to its bottom edge so the subject (hills, lamp, phone) stays in frame, fading into the night. */
function Art({ source, height }: { source: ImageSourcePropType; height: number }) {
  const { height: screen, width } = useWindowDimensions();
  const h = Math.round(screen * height);
  const drawnH = Math.max(h, width / ART_ASPECT);
  return (
    <View style={{ height: h, overflow: 'hidden' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={source} style={{ position: 'absolute', left: 0, bottom: 0, width: Math.max(width, drawnH * ART_ASPECT), height: drawnH }} resizeMode="cover" />
      <LinearGradient colors={['rgba(17,28,53,0)', color.bg]} locations={[0.55, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}

/** A year of days; the ones lost to bedtime scrolling glow amber. */
function YearOfNights({ lit }: { lit: number }) {
  return (
    <View style={styles.year} accessible accessibilityLabel={`${lit} of 365 days`}>
      {Array.from({ length: 365 }, (_, i) => {
        const k = i - (365 - lit);
        return k >= 0 ? (
          <Animated.View key={i} entering={FadeIn.delay(500 + k * 90).duration(300)} style={[styles.dot, styles.dotLit]} />
        ) : (
          <View key={i} style={styles.dot} />
        );
      })}
    </View>
  );
}

function Prompt({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <View style={[styles.pad, { paddingTop: space.xxl }]}>
      <Animated.View entering={FadeInDown.duration(450)}>
        <Title align="center">{title}</Title>
        {body && <Body tone="dim" align="center" style={{ marginTop: space.sm, marginBottom: space.xxl }}>{body}</Body>}
      </Animated.View>
      {children}
    </View>
  );
}

/** Answers arrive one after another under the question. */
function Rise({ i, children }: { i: number; children: ReactNode }) {
  return <Animated.View entering={FadeInDown.delay(180 + i * 80).duration(420)}>{children}</Animated.View>;
}

const DIAL_LABEL: Record<string, string> = { under15: '10 min', '15to30': '20 min', '30to60': '45 min', over60: '1 hr +' };

/** One big number and a four-stop track: set how long you scroll, the way you'd set a timer. */
function ScrollDial({ value, onChange }: { value: Draft['scroll']; onChange: (v: NonNullable<Draft['scroll']>) => void }) {
  const at = SCROLL_HABITS.findIndex((h) => h.id === value);
  const habit = at >= 0 ? SCROLL_HABITS[at] : null;
  return (
    <View style={{ alignItems: 'center' }}>
      <Animated.View key={value ?? 'none'} entering={FadeIn.duration(250)}>
        <Title align="center" style={[styles.bigNumber, !habit && { color: color.textFaint }]}>{habit ? DIAL_LABEL[habit.id] : '—'}</Title>
      </Animated.View>
      <Body tone="dim" align="center" style={{ minHeight: 26 }}>{habit ? habit.detail : 'Tap where you usually land'}</Body>
      <View style={styles.dial} accessibilityRole="radiogroup">
        <View style={styles.dialTrack} />
        {at >= 0 && <View style={[styles.dialFill, { width: `${(at / (SCROLL_HABITS.length - 1)) * 100}%` }]} />}
        {SCROLL_HABITS.map((h, i) => (
          <Pressable
            key={h.id}
            onPress={() => onChange(h.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected: h.id === value }}
            accessibilityLabel={h.title}
            hitSlop={14}
            style={[styles.stop, { left: `${(i / (SCROLL_HABITS.length - 1)) * 100}%` }, i <= at && styles.stopOn, h.id === value && styles.stopCurrent]}
          />
        ))}
      </View>
      <View style={styles.dialLabels}>
        <Caption tone="faint">A few minutes</Caption>
        <Caption tone="faint">Over an hour</Caption>
      </View>
    </View>
  );
}

function TimeChoices({ values, value, label, onChange }: { values: number[]; value: number; label: string; onChange: (m: number) => void }) {
  return (
    <>
      {values.map((v, i) => (
        <Rise key={v} i={i}><Choice label={formatClock(v)} selected={value === v} onPress={() => onChange(v)} /></Rise>
      ))}
      <View style={styles.other}>
        <Body tone="dim">Another time</Body>
        <TimePicker label={label} value={value} onChange={onChange} />
      </View>
    </>
  );
}

function Plan({ draft }: { draft: Draft }) {
  const r = buildRoutine(draft);
  const program = programById(r.sessionId);
  const sections = [
    { label: 'Wind down', capsule: <RoutineCapsule time={formatClock(wrapMinutes(r.bedtime - r.windDownMinutes))} label={program.title} detail={`${program.minutes} min · ${program.pattern}`} /> },
    { label: 'Phone off', capsule: <RoutineCapsule fill="dusk" time={formatClock(r.bedtime)} label="Apps go quiet" detail={draft.nights.length === 7 ? 'Every night' : `${draft.nights.length} nights a week`} /> },
    { label: 'Wake up', capsule: <RoutineCapsule fill="sunrise" time={formatClock(r.wake)} label="Apps come back" detail="Automatically" /> },
  ];
  return (
    <View>
      {sections.map((s, i) => (
        <View key={s.label}>
          {i > 0 && <View style={styles.spine} />}
          <View style={styles.panel}>
            <Label tone="dim" style={{ marginBottom: space.md }}>{s.label}</Label>
            {s.capsule}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: SCREEN_PADDING, paddingBottom: space.sm },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  segments: { flex: 1, flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(242,239,234,0.16)' },
  segmentOn: { backgroundColor: color.text },
  pad: { paddingHorizontal: SCREEN_PADDING },
  hero: { fontSize: 38, lineHeight: 44, marginTop: space.sm, fontFamily: font.bold },
  centerFill: { flexGrow: 1, justifyContent: 'center', minHeight: 520 },
  statement: { fontSize: 30, lineHeight: 38, fontFamily: font.medium },
  note: { fontSize: 20, lineHeight: 28, marginTop: space.lg, color: color.textDim, fontFamily: font.medium },
  input: { height: 60, borderRadius: radius.pill, backgroundColor: color.surface, paddingHorizontal: space.xl, color: color.text, fontFamily: font.medium, fontSize: 18, borderWidth: 1.5, borderColor: color.hairlineStrong },
  bigNumber: { fontSize: 64, lineHeight: 70, fontFamily: font.bold, color: color.amber, marginTop: space.sm },
  year: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, justifyContent: 'center', marginTop: space.xxl },
  dial: { alignSelf: 'stretch', height: 36, justifyContent: 'center', marginTop: space.xxl, marginHorizontal: space.lg },
  dialTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(242,239,234,0.14)' },
  dialFill: { position: 'absolute', left: 0, height: 6, borderRadius: 3, backgroundColor: color.amber },
  stop: { position: 'absolute', width: 22, height: 22, marginLeft: -11, borderRadius: 11, backgroundColor: color.raised, borderWidth: 2, borderColor: color.bg },
  stopOn: { backgroundColor: color.amber },
  stopCurrent: { width: 32, height: 32, marginLeft: -16, borderRadius: 16, backgroundColor: color.text, borderColor: color.amber, borderWidth: 3 },
  dialLabels: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', marginTop: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(242,239,234,0.14)' },
  dotLit: { backgroundColor: color.amber },
  footer: { paddingHorizontal: SCREEN_PADDING, paddingTop: space.md, gap: space.xs },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  dayOn: { backgroundColor: color.text },
  other: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.md, paddingHorizontal: space.xl },
  count: { alignItems: 'center', paddingVertical: space.xl, borderRadius: radius.lg, backgroundColor: color.surface },
  notification: { flexDirection: 'row', gap: space.md, alignItems: 'center', padding: space.lg, borderRadius: radius.lg, backgroundColor: 'rgba(37,55,96,0.85)' },
  notificationIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: color.chip, alignItems: 'center', justifyContent: 'center' },
  panel: { padding: space.lg, borderRadius: radius.lg, backgroundColor: color.surface },
  spine: { width: 2, height: 16, marginLeft: space.xxl, backgroundColor: color.surface },
});
