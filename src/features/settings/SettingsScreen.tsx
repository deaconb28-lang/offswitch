import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Linking, View } from 'react-native';
import { selectionCount } from '../../domain/nightLock';
import { programById } from '../../domain/programs';
import { SOUNDSCAPES, soundById } from '../../domain/sounds';
import { formatClock, formatDate } from '../../domain/time';
import { Notice, Row, Screen, Section, ToggleRow } from '../../design/components';
import { confirm, inform } from '../../design/confirm';
import { space } from '../../design/tokens';
import { Caption, Title } from '../../design/Type';
import { MANAGE_SUBSCRIPTIONS_URL, PRIVACY_URL, SUPPORT_EMAIL } from '../../config';
import { describeError, nativeApi } from '../../services/native';
import { cancelReminders } from '../../services/notifications';
import { useApp } from '../../state/app';
import { useHealth } from '../../state/health';
import { useNight } from '../../state/night';
import { usePurchases } from '../../state/purchases';
import { useReminders } from '../../state/reminders';
import { lockLabel, nightsLabel } from './labels';

export function SettingsScreen() {
  const { saved, dispatch, resetLocal, storageIssue } = useApp();
  const night = useNight();
  const health = useHealth();
  const purchases = usePurchases();
  const reminders = useReminders();
  const r = saved.routine;
  const prefs = saved.prefs;
  const count = night.status ? selectionCount(night.status.selection) : 0;
  const lock = night.lock;

  const cycleSound = () => {
    const ids = [null, ...SOUNDSCAPES.filter((s) => !s.premium || purchases.premium).map((s) => s.id)];
    const next = ids[(ids.indexOf(prefs.soundscape) + 1) % ids.length];
    dispatch({ type: 'setPrefs', prefs: { soundscape: next } });
  };

  const restore = async () => {
    const result = await purchases.restore();
    if (result === 'restored') inform('Purchases restored', 'OffSwitch Plus is active on this iPhone.');
    else if (result === 'nothing') inform('Nothing to restore', 'No active OffSwitch Plus subscription was found for this Apple Account.');
    else inform('Restore failed', result.error);
  };

  const deleteAll = async () => {
    const ok = await confirm(
      'Delete all OffSwitch data?',
      'This removes your routine, history and app choices from this iPhone, stops Night Lock and unlocks every app. Subscriptions are not affected.',
      'Delete everything',
      true,
    );
    if (!ok) return;
    try {
      await nativeApi()?.resetAll();
      await cancelReminders();
      await resetLocal();
      router.replace('/onboarding');
    } catch (e) {
      inform('Could not delete everything', describeError(e));
    }
  };

  const ent = purchases.entitlement;
  const planValue = ent.kind === 'active' ? 'Plus' : ent.kind === 'loading' ? '…' : ent.kind === 'none' ? 'Free' : 'Unavailable';
  const planDetail =
    ent.kind === 'active'
      ? ent.expiresAt
        ? `${ent.willRenew === false ? 'Ends' : 'Renews'} ${formatDate(new Date(ent.expiresAt))}`
        : undefined
      : ent.kind === 'unavailable'
        ? ent.reason
        : undefined;

  return (
    <Screen>
      <Title>Settings</Title>
      {storageIssue && <View style={{ marginTop: space.lg }}><Notice tone="danger" title="Storage problem" body={storageIssue} /></View>}

      <Section title="Routine">
        <Row label="Bedtime" value={formatClock(r.bedtime)} onPress={() => router.push('/schedule')} />
        <Row label="Wake up" value={formatClock(r.wake)} onPress={() => router.push('/schedule')} />
        <Row label="Nights" value={nightsLabel(r.nights)} onPress={() => router.push('/schedule')} />
        <Row label="Wind-down" value={`${r.windDownMinutes} min · ${programById(r.sessionId).title}`} onPress={() => router.push('/schedule')} last />
      </Section>

      <Section title="Night Lock" footer="Apple's Screen Time keeps your app choices private. OffSwitch never learns which apps you picked.">
        <Row label="Status" value={lockLabel(lock)} detail={lock.kind === 'failed' ? lock.message : lock.kind === 'unavailable' ? lock.reason : undefined} />
        {lock.kind === 'unauthorized' ? (
          <Row
            label={lock.canAsk ? 'Allow Screen Time' : 'Turn on Screen Time access'}
            tone="amber"
            onPress={() => void (lock.canAsk ? night.requestAuthorization() : Linking.openSettings())}
            last
          />
        ) : lock.kind === 'unavailable' ? null : (
          <>
            <Row label="Apps to quiet" value={count ? String(count) : 'None'} onPress={() => void night.chooseApps()} last={lock.kind !== 'failed'} />
            {lock.kind === 'failed' && <Row label="Try scheduling again" tone="amber" onPress={() => void night.retrySchedule()} last />}
          </>
        )}
      </Section>

      <Section title="Reminders" footer={reminders.error ?? undefined}>
        <ToggleRow
          label="Wind-down reminder"
          detail={
            reminders.permission === 'denied'
              ? 'Notifications are off for OffSwitch. Turn them on in iOS Settings.'
              : r.reminderMinutes !== null
                ? `${r.reminderMinutes} minutes before bedtime`
                : 'Off'
          }
          value={r.reminderMinutes !== null && reminders.permission !== 'denied'}
          onChange={async (on) => {
            if (!on) return dispatch({ type: 'setRoutine', routine: { ...r, reminderMinutes: null } });
            const p = reminders.permission === 'granted' ? 'granted' : await reminders.request();
            if (p === 'denied') return void Linking.openSettings();
            dispatch({ type: 'setRoutine', routine: { ...r, reminderMinutes: r.windDownMinutes } });
          }}
          last
        />
      </Section>

      <Section title="Sessions">
        <Row label="Soundscape" value={prefs.soundscape ? soundById(prefs.soundscape).title : 'Silence'} onPress={cycleSound} detail="Plays softly under breathing sessions" />
        <ToggleRow label="Breath haptics" detail="Gentle vibration that rises and falls with each breath" value={prefs.haptics} onChange={(haptics) => dispatch({ type: 'setPrefs', prefs: { haptics } })} />
        <ToggleRow label="Voice guidance" detail="Reads body scan prompts aloud" value={prefs.voice} onChange={(voice) => dispatch({ type: 'setPrefs', prefs: { voice } })} />
        <ToggleRow label="Dim the screen" detail="Lowers brightness during sessions and restores it after" value={prefs.dimScreen} onChange={(dimScreen) => dispatch({ type: 'setPrefs', prefs: { dimScreen } })} last />
      </Section>

      <Section title="Apple Health" footer={health.available ? 'Read-only. OffSwitch shows recorded sleep next to shielded time and never writes to Health.' : 'Apple Health is not available on this device.'}>
        <ToggleRow
          label="Show recorded sleep"
          value={health.enabled}
          disabled={!health.available}
          onChange={(on) => void (on ? health.enable() : health.disable())}
          last
        />
      </Section>

      <Section title="OffSwitch Plus">
        <Row label="Plan" value={planValue} detail={planDetail} onPress={ent.kind === 'none' ? () => router.push('/paywall') : undefined} />
        <Row label="Restore purchases" onPress={() => void restore()} />
        <Row label="Manage subscription" onPress={() => void Linking.openURL(MANAGE_SUBSCRIPTIONS_URL)} last />
      </Section>

      <Section title="Help and privacy">
        <Row label="How OffSwitch works" onPress={() => router.push('/help')} />
        <Row label="Privacy policy" onPress={() => void Linking.openURL(PRIVACY_URL)} />
        <Row label="Contact support" value={SUPPORT_EMAIL} onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} last />
      </Section>

      <Section>
        <Row label="Delete all data" tone="danger" onPress={() => void deleteAll()} detail="Removes everything OffSwitch stores on this iPhone" last />
      </Section>

      <Caption tone="faint" align="center" style={{ marginTop: space.xl }}>
        OffSwitch {Constants.expoConfig?.version ?? ''} · Everything stays on this iPhone
      </Caption>
    </Screen>
  );
}
