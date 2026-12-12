import { Redirect, Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';
import { Icon, type IconName } from '../../design/Icon';
import { color } from '../../design/tokens';
import { useApp } from '../../state/app';

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color: c }: { color: unknown }) => <Icon name={icon} size={23} color={typeof c === 'string' ? c : color.textFaint} />,
});

export default function TabsLayout() {
  const { saved } = useApp();
  if (saved.onboarding.status !== 'complete') return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.text,
        tabBarInactiveTintColor: color.textFaint,
        tabBarStyle: { backgroundColor: color.bg, borderTopColor: color.hairline, borderTopWidth: StyleSheet.hairlineWidth },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      <Tabs.Screen name="index" options={tab('Tonight', 'moon')} />
      <Tabs.Screen name="reset" options={tab('Reset', 'breath')} />
      <Tabs.Screen name="progress" options={tab('Nights', 'chart')} />
      <Tabs.Screen name="settings" options={tab('Settings', 'settings')} />
    </Tabs>
  );
}
