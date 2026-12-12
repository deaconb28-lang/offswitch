import { Redirect, Tabs } from 'expo-router';
import { PillTabBar } from '../../design/PillTabBar';
import { color } from '../../design/tokens';
import { useApp } from '../../state/app';

export default function TabsLayout() {
  const { saved } = useApp();
  if (saved.onboarding.status !== 'complete') return <Redirect href="/onboarding" />;
  return (
    <Tabs tabBar={(props) => <PillTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.bgDeep } }}>
      <Tabs.Screen name="index" options={{ title: 'Tonight' }} />
      <Tabs.Screen name="reset" options={{ title: 'Reset' }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
