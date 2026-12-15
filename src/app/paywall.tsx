import { router } from 'expo-router';
import { View } from 'react-native';
import { IconButton, Screen } from '../design/components';
import { SCROLL_HABITS } from '../domain/onboarding';
import { Paywall } from '../features/subscription/Paywall';
import { useApp } from '../state/app';

export default function PaywallRoute() {
  const { saved } = useApp();
  const scrollMinutes = SCROLL_HABITS.find((h) => h.id === saved.profile.scroll)?.minutes ?? null;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen>
      <View style={{ alignItems: 'flex-end' }}>
        <IconButton icon="close" label="Close" onPress={close} />
      </View>
      <Paywall onDone={close} personal={{ scrollMinutes, bedtime: saved.routine.bedtime }} />
    </Screen>
  );
}
