import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, type ReactNode } from 'react';
import { ImageBackground, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { color, gradients } from './tokens';

const GRAIN = require('../../assets/art/grain.png');

function stars(count: number, w: number, h: number) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: count }, () => ({ x: rnd() * w, y: rnd() * h * 0.7, s: 1 + rnd() * 1.6, o: 0.3 + rnd() * 0.6 }));
}

/**
 * The OffSwitch ground: midnight navy, a dusk glow, fine grain.
 * `depth` (0 to 1) moves evening into night: the glow fades and stars come out.
 */
export function Night({ children, style, depth = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; depth?: number }) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const d = useSharedValue(depth);
  useEffect(() => {
    d.value = reduceMotion ? depth : withTiming(depth, { duration: 900 });
  }, [depth, d, reduceMotion]);
  const dusk = useAnimatedStyle(() => ({ opacity: 1 - d.value * 0.75 }));
  const sky = useAnimatedStyle(() => ({ opacity: d.value }));
  const field = useMemo(() => stars(46, width, height), [width, height]);

  return (
    <View style={[styles.root, style]}>
      <Animated.View style={[styles.dusk, dusk]} pointerEvents="none">
        <LinearGradient colors={[...gradients.dusk]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, sky]} pointerEvents="none">
        {field.map((s, i) => (
          <View key={i} style={{ position: 'absolute', left: s.x, top: s.y, width: s.s, height: s.s, borderRadius: s.s, backgroundColor: color.text, opacity: s.o }} />
        ))}
      </Animated.View>
      <ImageBackground source={GRAIN} resizeMode="repeat" style={StyleSheet.absoluteFill} imageStyle={{ opacity: 0.6 }} pointerEvents="none" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  dusk: { position: 'absolute', top: 0, left: 0, right: 0, height: 360 },
});
