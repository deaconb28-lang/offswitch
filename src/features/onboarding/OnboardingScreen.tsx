import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { selectionCount } from '../../domain/nightLock';
import { buildRoutine, canContinue, GOALS, INITIAL_DRAFT, nextStep, prevStep, SCROLL_HABITS, STEPS, stepIndex, yearlyHoursBack, type Draft, type Step } from '../../domain/onboarding';
import { programById } from '../../domain/programs';
import { ROUTINE_ISSUE_TEXT, routineIssue } from '../../domain/routine';
import { formatClock, wrapMinutes, WEEKDAY_LETTER, WEEKDAY_SHORT, WEEKDAYS, type Weekday } from '../../domain/time';
import { Button, Choice, Notice } from '../../design/components';
import { Icon, type IconName } from '../../design/Icon';
import { AppMark } from '../../design/AppMark';
import { Backdrop } from '../../design/skia/Backdrop';
import { Hills } from '../../design/skia/Hills';
import { TimePicker } from '../../design/TimePicker';
import { color, glow, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Accent, Body, Caption, Display, Heading, Numeral, Title } from '../../design/Type';
import { useApp } from '../../state/app';
import { useNight } from '../../state/night';
import { useReminders } from '../../state/reminders';
import { Paywall } from '../subscription/Paywall';

const GOAL_ICON: Record<string, IconName> = { lessScrolling: 'lock', sleepSooner: 'moon', wakeRested: 'sun', calmerEvenings: 'breath' };
const SCROLL_ICON: Record<string, IconName> = { under15: 'check', '15to30': 'play', '30to60': 'chart', over60: 'bell' };

const PRESETS: { label: string; nights: Weekday[] }[] = [
  { label: 'Every night', nights: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'School nights', nights: [0, 1, 2, 3, 4] },
  { label: 'Weekends', nights: [5, 6] },
];

export function OnboardingScreen() {
  const { dispatch } = useApp();
  const night = useNight();
  const reminders = useReminders();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [step, setStep] = useState<Step>('welcome');
  const [draft, setDraft] = useState<Draft>(INITIAL_DRAFT);
  const [remindersOn, setRemindersOn] = useState(false);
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
        return { label: 'Get started', onPress: advance };
      case 'screenTime':
        if (lock.kind === 'unauthorized' && lock.canAsk) return { label: 'Allow Screen Time', onPress: () => void night.requestAuthorization() };
        if (lock.kind === 'unauthorized') return { label: 'Open Settings', onPress: () => void Linking.openSettings() };
        return { label: 'Continue', onPress: advance };
      case 'apps':
        if (lock.kind === 'unconfigured') return { label: 'Choose apps', onPress: () => void night.chooseApps() };
        return { label: 'Continue', onPress: advance };
      case 'reminders':
        return {
          label: 'Turn on reminders',
          onPress: () =>
            void reminders.request().then((p) => {
              setRemindersOn(p === 'granted');
              advance();
            }),
        };
      case 'plan':
        return { label: 'Looks right', onPress: advance };
      case 'paywall':
        return null;
      default:
        return { label: 'Continue', onPress: advance, disabled: !canContinue(step, draft) };
    }
  })();

  const secondary: { label: string; onPress: () => void } | null =
    step === 'screenTime' && lock.kind === 'unauthorized'
      ? { label: 'Set up later', onPress: advance }
      : step === 'apps' && lock.kind === 'unconfigured'
        ? { label: 'Choose later', onPress: advance }
        : step === 'reminders'
          ? { label: 'Not now', onPress: advance }
          : null;

  const progress = stepIndex(step) / (STEPS.length - 1);

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.sm }]}>
      <Backdrop />
      {step !== 'welcome' && (
        <View style={styles.top}>
          <View style={styles.rail} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
            <View style={[styles.railFill, { width: `${progress * 100}%` }]} />
          </View>
          <Pressable onPress={() => back && setStep(back)} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}>
            <Icon name="back" size={18} color={color.text} weight={2.2} />
          </Pressable>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Animated.View key={step} entering={FadeIn.duration(450)}>
          {step === 'welcome' && (
            <View style={{ alignItems: 'center', paddingTop: space.xxxl }}>
              <AppMark size={104} />
              <Display align="center" style={{ marginTop: space.xl, color: color.amber, fontSize: 40, lineHeight: 46 }}>OffSwitch</Display>
              <View style={{ marginTop: space.xl, marginHorizontal: -SCREEN_PADDING }}>
                <Hills width={width} height={200} seed={0.9} />
              </View>
              <Body align="center" style={styles.tagline}>
                Unwire your brain.{'\n'}Wind down, lock the feeds,{'\n'}and fall asleep sooner.
              </Body>
            </View>
          )}

          {step === 'goals' && (
            <Prompt title="What would make your nights better?" caption="Choose all that apply.">
              {GOALS.map((g) => (
                <Choice key={g.id} multi label={g.title} detail={g.detail} icon={GOAL_ICON[g.id]} selected={draft.goals.includes(g.id)} onPress={() => set({ goals: draft.goals.includes(g.id) ? draft.goals.filter((x) => x !== g.id) : [...draft.goals, g.id] })} />
              ))}
            </Prompt>
          )}

          {step === 'scroll' && (
            <Prompt title="How long do you usually scroll in bed?" caption="Be honest. This stays on your phone.">
              {SCROLL_HABITS.map((h) => (
                <Choice key={h.id} label={h.title} detail={h.detail} icon={SCROLL_ICON[h.id]} selected={draft.scroll === h.id} onPress={() => set({ scroll: h.id })} />
              ))}
            </Prompt>
          )}

          {step === 'bedtime' && (
            <Prompt title="When should your phone switch off?" caption="Night Lock begins at this time." center>
              <TimePills values={[22 * 60, 22 * 60 + 30, 23 * 60, 23 * 60 + 30, 0]} current={draft.bedtime} onPick={(bedtime) => set({ bedtime })} />
              <OtherTime label="Bedtime" value={draft.bedtime} onChange={(bedtime) => set({ bedtime })} />
            </Prompt>
          )}

          {step === 'wake' && (
            <Prompt title="And when do you wake up?" caption="Your apps come back on their own." center>
              <TimePills values={[6 * 60, 6 * 60 + 30, 7 * 60, 7 * 60 + 30, 8 * 60]} current={draft.wake} onPick={(wake) => set({ wake })} />
              <OtherTime label="Wake up" value={draft.wake} onChange={(wake) => set({ wake })} />
              {routineIssue(draft) && <Caption tone="danger" align="center" style={{ marginTop: space.md }}>{ROUTINE_ISSUE_TEXT[routineIssue(draft)!]}</Caption>}
            </Prompt>
          )}

          {step === 'nights' && (
            <Prompt title="Which nights?" caption="Friday means Friday night, even past midnight.">
              <View style={styles.days}>
                {WEEKDAYS.map((d) => {
                  const on = draft.nights.includes(d);
                  return (
                    <Pressable
                      key={d}
                      onPress={() => set({ nights: on ? draft.nights.filter((x) => x !== d) : [...draft.nights, d].sort() })}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={`${WEEKDAY_SHORT[d]} night`}
                      style={[styles.day, on && styles.dayOn]}
                    >
                      <Body style={{ color: on ? color.amberInk : color.textDim, fontWeight: '600' }}>{WEEKDAY_LETTER[d]}</Body>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ marginTop: space.xl }}>
                {PRESETS.map((p) => (
                  <Choice key={p.label} label={p.label} selected={p.nights.length === draft.nights.length && p.nights.every((d) => draft.nights.includes(d))} onPress={() => set({ nights: p.nights })} />
                ))}
              </View>
            </Prompt>
          )}

          {step === 'screenTime' && (
            <Prompt title="Smart bedtime lockouts that stop the scroll" caption="Night Lock uses Apple's Screen Time." center>
              <View style={styles.lockCard}>
                <Caption tone="dim" align="center">Night Lock</Caption>
                <View style={styles.lockPill}>
                  <Icon name="lock" size={16} color={color.amber} />
                  <Body style={{ color: color.amber, fontSize: 22, fontWeight: '500', fontVariant: ['tabular-nums'] }}>{formatClock(draft.bedtime)}</Body>
                </View>
                {['Chosen apps go quiet at bedtime', 'They come back by themselves at wake', 'Short breaks if you truly need one'].map((t) => (
                  <View key={t} style={styles.lockRow}>
                    <Body style={{ flex: 1 }}>{t}</Body>
                    <View style={styles.tickOn}><Icon name="check" size={13} color={color.amberInk} weight={2.6} /></View>
                  </View>
                ))}
              </View>
              <Caption tone="faint" align="center" style={{ marginTop: space.lg }}>Your app choices stay private. OffSwitch never sees which apps you use.</Caption>
              {lock.kind === 'unavailable' && <View style={{ marginTop: space.lg }}><Notice title="Not available here" body={`${lock.reason} You can finish setting up and turn it on later.`} /></View>}
              {lock.kind === 'unauthorized' && !lock.canAsk && (
                <View style={{ marginTop: space.lg }}><Notice tone="danger" title="Screen Time access is off" body="Turn on OffSwitch in Settings › Screen Time › Apps with Screen Time Access." /></View>
              )}
              {lock.kind !== 'unauthorized' && lock.kind !== 'unavailable' && <Caption tone="amber" align="center" style={{ marginTop: space.md }}>✓ Screen Time is allowed</Caption>}
            </Prompt>
          )}

          {step === 'apps' && (
            <Prompt title="Choose what to quiet at night" caption="Social, video, games, anything that keeps you up.">
              {lock.kind === 'unavailable' || lock.kind === 'unauthorized' ? (
                <Notice title="Set this up later" body="Once Screen Time is allowed, choose apps in Settings › Night Lock." />
              ) : (
                <View style={styles.chosen}>
                  <Numeral style={{ color: chosen ? color.amber : color.textDim }}>{chosen}</Numeral>
                  <Body tone="dim" style={{ marginLeft: space.md, flex: 1 }}>
                    {chosen ? 'apps and categories will be quiet at bedtime.' : 'Nothing chosen yet. Apple\'s picker opens next.'}
                  </Body>
                </View>
              )}
              {chosen > 0 && <View style={{ marginTop: space.md, alignSelf: 'flex-start' }}><Button variant="quiet" label="Change selection" onPress={() => void night.chooseApps()} /></View>}
            </Prompt>
          )}

          {step === 'reminders' && (
            <Prompt title="A nudge when it's time" caption={`${routine.windDownMinutes} minutes before ${formatClock(draft.bedtime)}, a quiet notification invites you to start winding down.`}>
              <View style={styles.preview} accessible accessibilityLabel="Notification preview: Time to wind down.">
                <Caption tone="faint">OFFSWITCH · {formatClock(wrapMinutes(draft.bedtime - routine.windDownMinutes))}</Caption>
                <Heading style={{ marginTop: space.xs }}>Time to wind down</Heading>
                <Caption tone="dim" style={{ marginTop: 2 }}>Put the phone down soon. {programById(routine.sessionId).title} is ready when you are.</Caption>
              </View>
            </Prompt>
          )}

          {step === 'plan' && <Plan draft={draft} />}

          {step === 'paywall' && <Paywall onDone={finish} dismissLabel="Not now" />}
        </Animated.View>
      </ScrollView>

      {(primary || secondary) && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space.lg }]}>
          {primary && <Button testID="onboarding-primary" label={primary.label} onPress={primary.onPress} disabled={primary.disabled} busy={lock.kind === 'activating'} />}
          {secondary && <Button variant="subtle" label={secondary.label} onPress={secondary.onPress} />}
          {step === 'welcome' && <Caption tone="faint" align="center" style={{ marginTop: space.sm }}>Takes about a minute.</Caption>}
        </View>
      )}
    </View>
  );
}

function Prompt({ title, caption, children, center = true }: { title: string; caption?: string; children: ReactNode; center?: boolean }) {
  return (
    <View style={{ paddingTop: space.xl }}>
      <Title align={center ? 'center' : undefined}>{title}</Title>
      {caption && <Body tone="dim" align={center ? 'center' : undefined} style={{ marginTop: space.sm, marginBottom: space.xl }}>{caption}</Body>}
      {children}
    </View>
  );
}

function TimePills({ values, current, onPick }: { values: number[]; current: number; onPick: (m: number) => void }) {
  return (
    <View style={{ alignItems: 'center', gap: space.md }} accessibilityRole="radiogroup">
      {values.map((v) => {
        const on = current === v;
        return (
          <Pressable key={v} onPress={() => onPick(v)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={formatClock(v)} style={[styles.timePill, on && styles.timePillOn]}>
            <Body style={{ fontSize: 22, lineHeight: 28, color: on ? color.amber : color.text, fontVariant: ['tabular-nums'] }}>{formatClock(v)}</Body>
          </Pressable>
        );
      })}
    </View>
  );
}

function OtherTime({ label, value, onChange }: { label: string; value: number; onChange: (m: number) => void }) {
  return (
    <View style={styles.other}>
      <Caption tone="dim">Other time</Caption>
      <TimePicker label={label} value={value} onChange={onChange} />
    </View>
  );
}

function Plan({ draft }: { draft: Draft }) {
  const r = buildRoutine(draft);
  const hours = yearlyHoursBack(draft);
  const program = programById(r.sessionId);
  const rows = [
    { time: formatClock(wrapMinutes(r.bedtime - r.windDownMinutes)), title: `Wind down with ${program.title}`, detail: `${program.minutes} minutes · ${program.pattern}` },
    { time: formatClock(r.bedtime), title: 'Night Lock begins', detail: 'Your chosen apps go quiet' },
    { time: formatClock(r.wake), title: 'Good morning', detail: 'Everything comes back on its own' },
  ];
  return (
    <View style={{ paddingTop: space.xl }}>
      <Title>Your night, planned</Title>
      <Body tone="dim" style={{ marginTop: space.sm }}>Built from your answers. Change anything later in Settings.</Body>
      <View style={styles.planCard}>
        {rows.map((row, i) => (
          <View key={row.title} style={[styles.planRow, i < rows.length - 1 && styles.divider]}>
            <Body tone="amber" style={{ width: 92, fontVariant: ['tabular-nums'] }}>{row.time}</Body>
            <View style={{ flex: 1 }}>
              <Body>{row.title}</Body>
              <Caption tone="faint" style={{ marginTop: 2 }}>{row.detail}</Caption>
            </View>
          </View>
        ))}
      </View>
      {hours !== null && (
        <View style={{ marginTop: space.xl }}>
          <Display><Accent>{hours} hours</Accent></Display>
          <Body tone="dim" style={{ marginTop: space.xs }}>back each year if those bedtime scrolls stop. An estimate from what you told us.</Body>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bgDeep },
  top: { paddingHorizontal: SCREEN_PADDING, gap: space.lg },
  rail: { height: 6, borderRadius: 3, backgroundColor: 'rgba(248,235,220,0.12)', overflow: 'hidden' },
  railFill: { height: 6, borderRadius: 3, backgroundColor: color.amberLight },
  back: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: color.raised, borderWidth: 1, borderColor: color.hairlineStrong },
  scroll: { paddingHorizontal: SCREEN_PADDING, paddingBottom: space.xxxl },
  footer: { paddingHorizontal: SCREEN_PADDING, paddingTop: space.md, gap: space.xs },
  tagline: { marginTop: space.xl, color: color.amberLight, fontSize: 19, lineHeight: 28 },
  timePill: { width: '72%', height: 56, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.hairlineStrong, backgroundColor: 'rgba(28,36,56,0.6)' },
  timePillOn: { borderColor: color.amber, borderWidth: 1.5, backgroundColor: color.amberWash, ...glow(16, 0.45) },
  other: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xl, paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairline },
  lockCard: { padding: space.xl, borderRadius: radius.lg, backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairlineStrong, ...glow(24, 0.18) },
  lockPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, alignSelf: 'center', marginTop: space.sm, marginBottom: space.lg, paddingHorizontal: space.xl, height: 52, borderRadius: radius.pill, backgroundColor: 'rgba(14,19,34,0.8)', borderWidth: 1, borderColor: color.glowBorder },
  lockRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  tickOn: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: color.amber },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  dayOn: { backgroundColor: color.amber },
  chosen: { flexDirection: 'row', alignItems: 'center', padding: space.lg, borderRadius: radius.md, backgroundColor: color.surface },
  preview: { padding: space.lg, borderRadius: radius.lg, backgroundColor: color.raised },
  planCard: { marginTop: space.xl, borderRadius: radius.md, backgroundColor: color.surface },
  planRow: { flexDirection: 'row', padding: space.lg },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hairline },
});
