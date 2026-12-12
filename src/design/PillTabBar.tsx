import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { color, radius, space } from './tokens';

const ICONS: Record<string, IconName> = { index: 'moon', reset: 'breath', progress: 'chart', settings: 'settings' };
export const TAB_BAR_HEIGHT = 66;

/** Floating capsule tab bar; the active tab sits on a raised pill. */
export function PillTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, space.md) }]} pointerEvents="box-none">
      <View style={styles.bar} accessibilityRole="tablist">
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const title = descriptors[route.key]?.options.title ?? route.name;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={title}
              onPress={() => !focused && navigateToTab(route.key)}
              style={[styles.item, focused && styles.itemOn]}
            >
              <Icon name={ICONS[route.name] ?? 'moon'} size={21} color={focused ? color.amber : color.textDim} weight={focused ? 2.1 : 1.7} />
              <Text style={[styles.label, { color: focused ? color.text : color.textDim }]}>{title}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.lg, right: space.lg },
  bar: { height: TAB_BAR_HEIGHT, flexDirection: 'row', padding: 5, borderRadius: radius.pill, backgroundColor: '#1A2134', borderWidth: 1, borderColor: color.hairlineStrong },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, gap: 2 },
  itemOn: { backgroundColor: 'rgba(60, 72, 104, 0.9)' },
  label: { fontSize: 11, fontWeight: '700' },
});
