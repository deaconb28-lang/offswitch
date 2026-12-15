import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PROGRAMS } from '../../domain/programs';
import { ROUTINE_ISSUE_TEXT, routineIssue, type Routine } from '../../domain/routine';
import { WEEKDAY_LETTER, WEEKDAY_SHORT, WEEKDAYS, type Weekday } from '../../domain/time';
import { Choice, Section, ToggleRow } from '../../design/components';
import { BedtimeDial } from '../../design/skia/BedtimeDial';
import { TimePicker } from '../../design/TimePicker';
import { color, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Body, Caption, Heading } from '../../design/Type';
import { ScrollView } from 'react-native';
import { useApp } from '../../state/app';
import { usePurchases } from '../../state/purchases';
import { useReminders } from '../../state/reminders';
import { nightsLabel } from './labels';

const WIND_DOWN = [15, 20, 30, 45, 60] as const;

export function ScheduleScreen() {
  const { saved, dispatch } = useApp();
  const { premium } = usePurchases();
  const reminders = useReminders();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<Routine>(saved.routine);
  const issue = routineIssue(draft);
  const set = (p: Partial<Routine>) => setDraft((d) => ({ ...d, ...p }));
  const toggleNight = (d: Weekday) => set({ nights: draft.nights.includes(d) ? draft.nights.filter((x) => x !== d) : [...draft.nights, d].sort() });
  const close = () => (router.canGoBack() ? router.back() : router.replace('/settings'));
  const save = () => {
    if (issue) return;
    dispatch({ type: 'setRoutine', routine: draft });
    close();
  };
  const setReminder = async (on: boolean) => {
    if (!on) return set({ reminderMinutes: null });
    const p = reminders.permission === 'granted' ? 'granted' : await reminders.request();
    set({ reminderMinutes: p === 'granted' || p === 'unsupported' ? draft.windDownMinutes : null });
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top > 20 ? space.md : insets.top + space.md }]}>
        <Pressable onPress={close} accessibilityRole="button" hitSlop={12}><Body tone="dim">Cancel</Body></Pressable>
        <Heading>Routine</Heading>
        <Pressable onPress={save} disabled={!!issue} accessibilityRole="button" accessibilityState={{ disabled: !!issue }} hitSlop={12}>
          <Body style={{ color: issue ? color.textFaint : color.amber, fontWeight: '600' }}>Save</Body>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: SCREEN_PADDING, paddingBottom: insets.bottom + space.xxxl }}>
        <View style={{ alignItems: 'center', marginTop: space.md }}>
          <BedtimeDial bedtime={draft.bedtime} wake={draft.wake} size={260} />
        </View>

        <Section>
          <View style={[styles.timeRow, styles.divider]}>
            <Body>Bedtime</Body>
            <TimePicker label="Bedtime" value={draft.bedtime} onChange={(bedtime) => set({ bedtime })} />
          </View>
          <View style={styles.timeRow}>
            <Body>Wake up</Body>
            <TimePicker label="Wake up" value={draft.wake} onChange={(wake) => set({ wake })} />
          </View>
        </Section>
        {issue && <Caption tone="danger" style={{ marginTop: space.sm, marginHorizontal: space.xs }}>{ROUTINE_ISSUE_TEXT[issue]}</Caption>}

        <Section title="Nights" footer={`${nightsLabel(draft.nights)}. Friday means Friday night, even if bedtime is after midnight.`}>
          <View style={styles.days}>
            {WEEKDAYS.map((d) => {
              const on = draft.nights.includes(d);
              return (
                <Pressable
                  key={d}
                  onPress={() => toggleNight(d)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${WEEKDAY_SHORT[d]} night`}
                  hitSlop={4}
                  style={({ pressed }) => [styles.day, on && styles.dayOn, pressed && { transform: [{ scale: 0.94 }] }]}
                >
                  <Body style={{ color: on ? color.bg : color.textDim, fontWeight: '600' }}>{WEEKDAY_LETTER[d]}</Body>
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title="Wind-down" footer="How long before bedtime OffSwitch invites you to start slowing down.">
          <View style={styles.segments} accessibilityRole="radiogroup">
            {WIND_DOWN.map((m) => {
              const on = draft.windDownMinutes === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => set({ windDownMinutes: m, reminderMinutes: draft.reminderMinutes === null ? null : m })}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${m} minutes`}
                  style={[styles.segment, on && styles.segmentOn]}
                >
                  <Caption style={{ color: on ? color.text : color.textDim, fontWeight: '600' }}>{m}m</Caption>
                </Pressable>
              );
            })}
          </View>
          <ToggleRow
            label="Remind me to wind down"
            detail={reminders.permission === 'denied' ? 'Notifications are off for OffSwitch in iOS Settings.' : 'A quiet notification when wind-down begins.'}
            value={draft.reminderMinutes !== null}
            onChange={(v) => void setReminder(v)}
            last
          />
        </Section>

        <View style={{ marginTop: space.xxl }}>
          <Caption tone="faint" style={{ marginBottom: space.md, marginLeft: space.xs, letterSpacing: 1.6, fontWeight: '600' }}>WIND-DOWN PRACTICE</Caption>
          {PROGRAMS.map((p) => {
            const locked = p.premium && !premium;
            return (
              <Choice
                key={p.id}
                label={`${p.title} · ${p.minutes} min${locked ? ' · Plus' : ''}`}
                selected={draft.sessionId === p.id}
                onPress={() => (locked ? router.push('/paywall') : set({ sessionId: p.id }))}
              />
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SCREEN_PADDING, paddingBottom: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hairline },
  timeRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingVertical: space.sm },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hairline },
  days: { flexDirection: 'row', justifyContent: 'space-between', padding: space.lg },
  day: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: color.raised },
  dayOn: { backgroundColor: color.text },
  segments: { flexDirection: 'row', gap: space.sm, padding: space.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hairline },
  segment: { flex: 1, height: 38, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.hairline },
  segmentOn: { borderColor: color.amber, backgroundColor: color.amberWash },
});
