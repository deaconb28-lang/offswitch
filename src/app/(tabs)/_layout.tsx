import { Redirect, Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass } from '../../design/Glass';
import { Icon, type IconName } from '../../design/Icon';
import { color, font } from '../../design/tokens';
import { useApp } from '../../state/app';

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color: c }: { color: unknown }) => <Icon name={icon} size={22} color={typeof c === 'string' ? c : color.textFaint} />,
});

/** A floating liquid-glass tab bar over the smoke. */
export default function TabsLayout() {
  const { saved } = useApp();
  const insets = useSafeAreaInsets();
  if (saved.onboarding.status !== 'complete') return <Redirect href="/onboarding" />;
  return (
    <Tabs
      safeAreaInsets={{ bottom: 0 }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.text,
        tabBarInactiveTintColor: color.textFaint,
        tabBarStyle: {
          position: 'absolute',
          bottom: Math.max(insets.bottom, 12),
          marginHorizontal: 28,
          height: 64,
          borderRadius: 32,
          borderTopWidth: 0,
          backgroundColor: 'transparent',
          elevation: 0,
          paddingTop: 8,
        },
        tabBarBackground: () => <Glass radius={32} strong style={StyleSheet.absoluteFill} />,
        tabBarLabelStyle: { fontSize: 10, fontFamily: font.semibold },
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      <Tabs.Screen name="index" options={tab('Tonight', 'moon')} />
      <Tabs.Screen name="reset" options={tab('Unwind', 'breath')} />
      <Tabs.Screen name="progress" options={tab('Rescued', 'chart')} />
      <Tabs.Screen name="settings" options={tab('Settings', 'settings')} />
    </Tabs>
  );
}
