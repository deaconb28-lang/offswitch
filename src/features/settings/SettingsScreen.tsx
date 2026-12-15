import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Linking, View } from 'react-native';
import { selectionCount } from '../../domain/nightLock';
import { SOUNDSCAPES, soundById } from '../../domain/sounds';
import { formatClock, formatDate } from '../../domain/time';
import { Notice, Row, Screen, Section, ToggleRow } from '../../design/components';
import { confirm, inform } from '../../design/confirm';
import { space } from '../../design/tokens';
import { Caption, LargeTitle } from '../../design/Type';
import { MANAGE_SUBSCRIPTIONS_URL, PRIVACY_URL, SUPPORT_EMAIL } from '../../config';
import { describeError, nativeApi } from '../../services/native';
import { cancelReminders } from '../../services/notifications';
import { useApp } from '../../state/app';
import { useHealth } from '../../state/health';
import { useNight } from '../../state/night';
import { usePurchases } from '../../state/purchases';

export function SettingsScreen() {
  const { saved, dispatch, resetLocal, storageIssue } = useApp();
  const night = useNight();
  const health = useHealth();
  const purchases = usePurchases();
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
      'This removes your routine, history and app choices from this iPhone, stops every rescue and turns every app back on. Subscriptions are not affected.',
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

  const lockProblem =
    lock.kind === 'unauthorized'
      ? { label: lock.canAsk ? 'Allow Screen Time' : 'Turn on Screen Time access', onPress: () => void (lock.canAsk ? night.requestAuthorization() : Linking.openSettings()) }
      : lock.kind === 'failed'
        ? { label: 'Rescue not set · Try again', onPress: () => void night.retrySchedule() }
        : null;

  return (
    <Screen>
      <LargeTitle style={{ marginTop: space.lg }}>Settings</LargeTitle>
      {storageIssue && <View style={{ marginTop: space.lg }}><Notice tone="danger" title="Storage problem" body={storageIssue} /></View>}

      <Section>
        <Row label="Rescue window" value={`${formatClock(r.bedtime)} – ${formatClock(r.wake)}`} onPress={() => router.push('/schedule')} />
        {lockProblem ? (
          <Row label={lockProblem.label} tone="accent" onPress={lockProblem.onPress} last />
        ) : (
          <Row label="Apps a rescue turns off" value={lock.kind === 'unavailable' ? 'iPhone only' : count ? String(count) : 'None'} onPress={lock.kind === 'unavailable' ? undefined : () => void night.chooseApps()} last />
        )}
      </Section>

      <Section>
        <Row label="Session sound" value={prefs.soundscape ? soundById(prefs.soundscape).title : 'Silence'} onPress={cycleSound} />
        <ToggleRow label="Breath haptics" value={prefs.haptics} onChange={(haptics) => dispatch({ type: 'setPrefs', prefs: { haptics } })} />
        <ToggleRow label="Voice guidance" value={prefs.voice} onChange={(voice) => dispatch({ type: 'setPrefs', prefs: { voice } })} />
        <ToggleRow label="Dim screen in sessions" value={prefs.dimScreen} onChange={(dimScreen) => dispatch({ type: 'setPrefs', prefs: { dimScreen } })} last={!health.available} />
        {health.available && <ToggleRow label="Sleep from Apple Health" value={health.enabled} onChange={(on) => void (on ? health.enable() : health.disable())} last />}
      </Section>

      <Section>
        <Row label="OffSwitch Plus" value={planValue} detail={planDetail} onPress={ent.kind === 'none' ? () => router.push('/paywall') : ent.kind === 'active' ? () => void Linking.openURL(MANAGE_SUBSCRIPTIONS_URL) : undefined} />
        <Row label="Restore purchases" onPress={() => void restore()} />
        <Row label="How OffSwitch works" onPress={() => router.push('/help')} />
        <Row label="Privacy policy" onPress={() => void Linking.openURL(PRIVACY_URL)} />
        <Row label="Contact support" onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} last />
      </Section>

      <Section>
        <Row label="Delete all data" tone="danger" onPress={() => void deleteAll()} last />
      </Section>

      <Caption tone="faint" align="center" style={{ marginTop: space.xl }}>
        OffSwitch {Constants.expoConfig?.version ?? ''} · Everything stays on this iPhone
      </Caption>
    </Screen>
  );
}
