import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { color } from './tokens';

/** The rescue light: a signal-blue core with slow rings rising off it. Still under Reduce Motion. */
export function Beacon({ size = 120, active = false }: { size?: number; active?: boolean }) {
  const reduceMotion = useReducedMotion();
  const a = useSharedValue(0);
  const b = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    const period = active ? 2600 : 3600;
    a.value = withRepeat(withTiming(1, { duration: period, easing: Easing.out(Easing.cubic) }), -1, false);
    b.value = withDelay(period / 2, withRepeat(withTiming(1, { duration: period, easing: Easing.out(Easing.cubic) }), -1, false));
  }, [reduceMotion, active, a, b]);
  const core = size * 0.26;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Ring v={a} size={size} />
      <Ring v={b} size={size} />
      <View style={[styles.halo, { width: core * 2.2, height: core * 2.2, borderRadius: core * 1.1 }]} />
      <View style={[styles.core, { width: core, height: core, borderRadius: core / 2 }]} />
    </View>
  );
}

function Ring({ v, size }: { v: SharedValue<number>; size: number }) {
  const style = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - v.value), transform: [{ scale: 0.3 + v.value * 0.7 }] }));
  return <Animated.View style={[styles.ring, { width: size, height: size, borderRadius: size / 2 }, style]} />;
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 1.5, borderColor: color.accent },
  halo: { position: 'absolute', backgroundColor: 'rgba(59,130,246,0.22)' },
  core: { backgroundColor: color.accent, shadowColor: color.accent, shadowOpacity: 0.9, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } },
});
