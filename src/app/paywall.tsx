import { router } from 'expo-router';
import { View } from 'react-native';
import { IconButton, Screen } from '../design/components';
import { Paywall } from '../features/subscription/Paywall';

export default function PaywallRoute() {
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen>
      <View style={{ alignItems: 'flex-end' }}>
        <IconButton icon="close" label="Close" onPress={close} />
      </View>
      <Paywall onDone={close} />
    </Screen>
  );
}
