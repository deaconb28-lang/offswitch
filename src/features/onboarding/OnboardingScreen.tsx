import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { selectionCount } from '../../domain/nightLock';
import { buildRoutine, canContinue, GOALS, INITIAL_DRAFT, nextStep, prevStep, SCROLL_HABITS, STEPS, stepIndex, yearlyHoursBack, type Draft, type Step } from '../../domain/onboarding';
import { programById } from '../../domain/programs';
import { ROUTINE_ISSUE_TEXT, routineIssue } from '../../domain/routine';
import { formatClock, wrapMinutes, WEEKDAY_LETTER, WEEKDAY_SHORT, WEEKDAYS, type Weekday } from '../../domain/time';
import { Button, Choice, Group, Notice, Row } from '../../design/components';
import { Icon, type IconName } from '../../design/Icon';
import { RockerSwitch } from '../../design/RockerSwitch';
import { TimePicker } from '../../design/TimePicker';
import { color, font, SCREEN_PADDING, space } from '../../design/tokens';
import { Body, Caption, Clock, Label, Mono, Title } from '../../design/Type';
import { useApp } from '../../state/app';
import { useNight } from '../../state/night';
import { useReminders } from '../../state/reminders';
import { Paywall } from '../subscription/Paywall';

const PRESETS: { label: string; nights: Weekday[] }[] = [
  { label: 'Every night', nights: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'School nights, Sunday to Thursday', nights: [0, 1, 2, 3, 4] },
  { label: 'Weekends only', nights: [5, 6] },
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
  const [flipped, setFlipped] = useState(false);
  const set = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const routine = { ...buildRoutine(draft), ...(remindersOn ? {} : { reminderMinutes: null }) };

  const finish = () => {
    dispatch({ type: 'completeOnboarding', at: Date.now(), profile: { goals: draft.goals, scroll: draft.scroll }, routine });
    router.replace('/');
  };
  const advance = () => {
    const n = nextStep(step);
    if (n) setStep(n);
    else finish();
  };
  const back = prevStep(step);
  const lock = night.lock;
  const chosen = night.status ? selectionCount(night.status.selection) : 0;

  const primary: { label: string; onPress: () => void; disabled?: boolean } | null = (() => {
    switch (step) {
      case 'welcome':
      case 'paywall':
        return null;
      case 'screenTime':
        if (lock.kind === 'unauthorized' && lock.canAsk) return { label: 'Allow Screen Time', onPress: () => void night.requestAuthorization() };
        if (lock.kind === 'unauthorized') return { label: 'Open Settings', onPress: () => void Linking.openSettings() };
        return { label: 'Continue', onPress: advance };
      case 'apps':
        if (lock.kind === 'unconfigured') return { label: 'Choose apps', onPress: () => void night.chooseApps() };
        return { label: 'Continue', onPress: advance };
      case 'reminders':
        return { label: 'Turn on reminders', onPress: () => void reminders.request().then((p) => (setRemindersOn(p === 'granted'), advance())) };
      case 'plan':
        return { label: 'Looks right', onPress: advance };
      default:
        return { label: 'Continue', onPress: advance, disabled: !canContinue(step, draft) };
    }
  })();

  const secondary =
    step === 'screenTime' && lock.kind === 'unauthorized'
      ? { label: 'Set up later', onPress: advance }
      : step === 'apps' && lock.kind === 'unconfigured'
        ? { label: 'Choose later', onPress: advance }
        : step === 'reminders'
          ? { label: 'Not now', onPress: advance }
          : null;

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.sm }]}>
      {step !== 'welcome' && (
        <View style={styles.top}>
          <Pressable onPress={() => back && setStep(back)} accessibilityRole="button" accessibilityLabel="Back" hitSlop={12} style={styles.back}>
            <Icon name="back" size={20} color={color.text} weight={2} />
          </Pressable>
          <Mono tone="faint" style={{ fontSize: 13 }} accessibilityLabel={`Step ${stepIndex(step)} of ${STEPS.length - 1}`}>
            {String(stepIndex(step)).padStart(2, '0')} / {String(STEPS.length - 1).padStart(2, '0')}
          </Mono>
          <View style={{ width: 36 }} />
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View key={step} entering={FadeIn.duration(350)}>
          {step === 'welcome' && (
            <View style={{ paddingTop: space.xxxl }}>
              <Label tone="amber">OffSwitch</Label>
              <Title style={styles.welcome}>Your phone, off at bedtime.</Title>
              <Body tone="dim" style={{ marginTop: space.md, maxWidth: 320 }}>
                OffSwitch turns off the apps that keep you up, then turns them back on in the morning.
              </Body>
              <View style={{ alignItems: 'center', marginTop: space.xxxl }}>
                <RockerSwitch
                  testID="onboarding-primary"
                  off={flipped}
                  label="Set up OffSwitch"
                  hint="Flip to start setting up your night"
                  onFlip={() => {
                    setFlipped(true);
                    setTimeout(advance, 450);
                  }}
                />
                <Caption tone="faint" style={{ marginTop: space.lg }}>Flip the switch to set up your night</Caption>
              </View>
            </View>
          )}

          {step === 'goals' && (
            <Prompt title="What should change at night?" caption="Pick any that apply.">
              <Group>
                {GOALS.map((g, i) => (
                  <Choice key={g.id} multi label={g.title} detail={g.detail} last={i === GOALS.length - 1} selected={draft.goals.includes(g.id)} onPress={() => set({ goals: draft.goals.includes(g.id) ? draft.goals.filter((x) => x !== g.id) : [...draft.goals, g.id] })} />
                ))}
              </Group>
            </Prompt>
          )}

          {step === 'scroll' && (
            <Prompt title="How long do you scroll in bed?" caption="On a usual night. This stays on your phone.">
              <Group>
                {SCROLL_HABITS.map((h, i) => (
                  <Choice key={h.id} label={h.title} detail={h.detail} last={i === SCROLL_HABITS.length - 1} selected={draft.scroll === h.id} onPress={() => set({ scroll: h.id })} />
                ))}
              </Group>
            </Prompt>
          )}

          {step === 'bedtime' && (
            <Prompt title="When should your phone switch off?" caption="Your chosen apps go quiet at this time.">
              <TimeChoices values={BEDTIMES} value={draft.bedtime} label="Bedtime" onChange={(bedtime) => set({ bedtime })} />
            </Prompt>
          )}

          {step === 'wake' && (
            <Prompt title="When should it switch back on?" caption="Everything comes back on its own.">
              <TimeChoices values={WAKES} value={draft.wake} label="Wake up" onChange={(wake) => set({ wake })} />
              {routineIssue(draft) && <Caption tone="danger" style={{ marginTop: space.md }}>{ROUTINE_ISSUE_TEXT[routineIssue(draft)!]}</Caption>}
            </Prompt>
          )}

          {step === 'nights' && (
            <Prompt title="Which nights?" caption="Friday means Friday night, even after midnight.">
              <View style={styles.days}>
                {WEEKDAYS.map((d) => {
                  const on = draft.nights.includes(d);
                  return (
                    <Pressable key={d} onPress={() => set({ nights: on ? draft.nights.filter((x) => x !== d) : [...draft.nights, d].sort() })} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${WEEKDAY_SHORT[d]} night`} style={[styles.day, on && styles.dayOn]}>
                      <Mono style={{ color: on ? color.amberInk : color.textDim, fontFamily: font.monoMedium }}>{WEEKDAY_LETTER[d]}</Mono>
                    </Pressable>
                  );
                })}
              </View>
              <Group style={{ marginTop: space.xl }}>
                {PRESETS.map((p, i) => (
                  <Choice key={p.label} label={p.label} last={i === PRESETS.length - 1} selected={p.nights.length === draft.nights.length && p.nights.every((d) => draft.nights.includes(d))} onPress={() => set({ nights: p.nights })} />
                ))}
              </Group>
            </Prompt>
          )}

          {step === 'screenTime' && (
            <Prompt title="Let OffSwitch use Screen Time" caption="Apple's Screen Time does the switching, so it works even when OffSwitch is closed.">
              <Group>
                <Fact icon="lock" text="Your app choices stay private. OffSwitch never sees which apps you use." />
                <Fact icon="sun" text="Apps come back on their own at wake time." />
                <Fact icon="sparkle" text="Need something at night? Take a five-minute break, or turn the switch back on." last />
              </Group>
              {lock.kind === 'unavailable' && <View style={{ marginTop: space.lg }}><Notice title="Not available here" body={`${lock.reason} You can finish setting up and turn it on later.`} /></View>}
              {lock.kind === 'unauthorized' && !lock.canAsk && <View style={{ marginTop: space.lg }}><Notice tone="danger" title="Screen Time access is off" body="Turn on OffSwitch in Settings › Screen Time › Apps with Screen Time Access." /></View>}
              {lock.kind !== 'unauthorized' && lock.kind !== 'unavailable' && <Caption tone="amber" style={{ marginTop: space.md, marginLeft: space.lg }}>Screen Time is allowed.</Caption>}
            </Prompt>
          )}

          {step === 'apps' && (
            <Prompt title="Choose what switches off" caption="Social, video, games: anything that keeps you up.">
              {lock.kind === 'unavailable' || lock.kind === 'unauthorized' ? (
                <Notice title="Choose apps later" body="Once Screen Time is allowed, pick apps in Settings › Night Lock." />
              ) : (
                <View>
                  <Clock tone={chosen ? 'amber' : 'faint'}>{String(chosen).padStart(2, '0')}</Clock>
                  <Body tone="dim">{chosen ? 'apps and categories will switch off at bedtime.' : "nothing chosen yet. Apple's picker opens next."}</Body>
                  {chosen > 0 && <View style={{ marginTop: space.md, alignSelf: 'flex-start' }}><Button variant="quiet" label="Change apps" onPress={() => void night.chooseApps()} /></View>}
                </View>
              )}
            </Prompt>
          )}

          {step === 'reminders' && (
            <Prompt title="A nudge before bedtime?" caption={`${routine.windDownMinutes} minutes before ${formatClock(draft.bedtime)}, OffSwitch sends one quiet notification.`}>
              <Group>
                <Row
                  label="Time to wind down"
                  detail={`Put the phone down soon. ${programById(routine.sessionId).title} is ready when you are.`}
                  leading={<Mono tone="dim" style={{ width: 86, fontSize: 14 }}>{formatClock(wrapMinutes(draft.bedtime - routine.windDownMinutes))}</Mono>}
                  last
                />
              </Group>
            </Prompt>
          )}

          {step === 'plan' && <Plan draft={draft} />}

          {step === 'paywall' && <Paywall onDone={finish} dismissLabel="Not now" />}
        </Animated.View>
      </ScrollView>

      {(primary || secondary) && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space.lg }]}>
          {primary && <Button testID="onboarding-continue" label={primary.label} onPress={primary.onPress} disabled={primary.disabled} busy={lock.kind === 'activating'} />}
          {secondary && <Button variant="subtle" label={secondary.label} onPress={secondary.onPress} />}
        </View>
      )}
    </View>
  );
}

function Prompt({ title, caption, children }: { title: string; caption?: string; children: ReactNode }) {
  return (
    <View style={{ paddingTop: space.xl }}>
      <Title>{title}</Title>
      {caption && <Body tone="dim" style={{ marginTop: space.sm, marginBottom: space.xl }}>{caption}</Body>}
      {children}
    </View>
  );
}

function Fact({ icon, text, last }: { icon: IconName; text: string; last?: boolean }) {
  return <Row label={text} last={last} leading={<View style={{ width: 30 }}><Icon name={icon} size={18} color={color.textDim} /></View>} />;
}

function TimeChoices({ values, value, label, onChange }: { values: number[]; value: number; label: string; onChange: (m: number) => void }) {
  return (
    <>
      <Group>
        {values.map((v, i) => (
          <Choice key={v} mono label={formatClock(v)} selected={value === v} onPress={() => onChange(v)} last={i === values.length - 1} />
        ))}
      </Group>
      <View style={styles.other}>
        <Body tone="dim">Another time</Body>
        <TimePicker label={label} value={value} onChange={onChange} />
      </View>
    </>
  );
}

function Plan({ draft }: { draft: Draft }) {
  const r = buildRoutine(draft);
  const hours = yearlyHoursBack(draft);
  const program = programById(r.sessionId);
  const rows = [
    { time: formatClock(wrapMinutes(r.bedtime - r.windDownMinutes)), title: 'Wind down', detail: `${program.title}, ${program.minutes} min` },
    { time: formatClock(r.bedtime), title: 'Phone off', detail: 'Your chosen apps go quiet' },
    { time: formatClock(r.wake), title: 'Phone on', detail: 'Everything comes back on its own' },
  ];
  return (
    <View style={{ paddingTop: space.xl }}>
      <Title>Here's your night</Title>
      <Body tone="dim" style={{ marginTop: space.sm, marginBottom: space.xl }}>Built from your answers. You can change any of it in Settings.</Body>
      <Group>
        {rows.map((row, i) => (
          <Row key={row.title} label={row.title} detail={row.detail} last={i === rows.length - 1} leading={<Mono tone="amber" style={{ width: 86, fontSize: 14 }}>{row.time}</Mono>} />
        ))}
      </Group>
      {hours !== null && (
        <Body tone="dim" style={{ marginTop: space.xl }}>
          If those bedtime scrolls stop, that's about <Body>{hours} hours</Body> back in a year.
        </Body>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SCREEN_PADDING },
  back: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingHorizontal: SCREEN_PADDING, paddingBottom: space.xxxl },
  welcome: { fontSize: 34, lineHeight: 40, marginTop: space.md, maxWidth: 320 },
  footer: { paddingHorizontal: SCREEN_PADDING, paddingTop: space.md, gap: space.xs },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  dayOn: { backgroundColor: color.amber },
  other: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.lg, paddingHorizontal: space.lg },
});
