import { useEffect, type ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { color } from './tokens';

const DRIFT = require('../../assets/art/smoke-drift.jpg');
const PLUME = require('../../assets/art/smoke-plume.jpg');

/**
 * The OffSwitch ground: jet black with slow monochrome smoke, the late-night haze.
 * `depth` (0 to 1) thickens the haze. Smoke drifts on a long loop and holds still with Reduce Motion.
 */
export function Smoke({ children, style, depth = 0.5 }: { children: ReactNode; style?: StyleProp<ViewStyle>; depth?: number }) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    t.value = withRepeat(withTiming(1, { duration: 14_000, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduceMotion, t]);

  const drift = useAnimatedStyle(() => ({ transform: [{ translateX: -40 + t.value * 60 }, { translateY: t.value * -12 }], opacity: 0.25 + depth * 0.35 }));
  const plume = useAnimatedStyle(() => ({ transform: [{ translateY: 20 - t.value * 40 }, { scaleX: -1 }], opacity: 0.06 + depth * 0.34 }));
  const driftW = width * 1.6;
  // Rescue lights through the haze: a red wash above and a blue wash below trade places slowly. Never a flash.
  const red = useAnimatedStyle(() => ({ opacity: (0.45 + 0.55 * (1 - t.value)) * (0.5 + depth * 0.5) }));
  const blue = useAnimatedStyle(() => ({ opacity: (0.45 + 0.55 * t.value) * (0.5 + depth * 0.5) }));

  return (
    <View style={[styles.root, style]}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: height * 0.5 }, red]}>
        <LinearGradient colors={[color.redWash, 'rgba(242,85,90,0.08)', 'rgba(242,85,90,0)']} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: 0, left: 0, right: 0, height: height * 0.55 }, blue]}>
        <LinearGradient colors={['rgba(59,130,246,0)', 'rgba(59,130,246,0.08)', color.blueWash]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: height * 0.02, left: -width * 0.2, width: driftW, height: driftW * (688 / 1024) }, drift]}>
        <Image source={DRIFT} style={styles.fill} resizeMode="cover" />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: -width * 0.25, bottom: -height * 0.05, width: width * 0.95, height: width * 0.95 * (1024 / 688) }, plume]}>
        <Image source={PLUME} style={styles.fill} resizeMode="cover" />
      </Animated.View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
});
