import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { color } from './tokens';

type Props = {
  /** True when the phone is switched off for the night. */
  off: boolean;
  onFlip: () => void;
  label: string;
  hint?: string;
  disabled?: boolean;
  height?: number;
  testID?: string;
};

/**
 * OffSwitch's signature control: an illuminated wall rocker on a plaster plate.
 * Like a real locator switch, its little neon light glows when it is off, so you can find it in the dark.
 */
export function RockerSwitch({ off, onFlip, label, hint, disabled, height = 260, testID }: Props) {
  const reduceMotion = useReducedMotion();
  const p = useSharedValue(off ? 1 : 0);
  useEffect(() => {
    p.value = reduceMotion ? withTiming(off ? 1 : 0, { duration: 120 }) : withSpring(off ? 1 : 0, { damping: 14, stiffness: 260, mass: 0.6 });
  }, [off, p, reduceMotion]);

  const w = height * 0.62;
  const rockerW = w * 0.5;
  const rockerH = height * 0.56;

  const rocker = useAnimatedStyle(() => ({ transform: [{ perspective: 600 }, { rotateX: `${interpolate(p.value, [0, 1], [-11, 11])}deg` }] }));
  // Up (on): the top half is pressed in and falls into shadow. Down (off): the reverse.
  const offFace = useAnimatedStyle(() => ({ opacity: p.value }));
  const lamp = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0, 1], [0.25, 1]) }));

  return (
    <Pressable
      testID={testID}
      onPress={() => {
        if (Platform.OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
        onFlip();
      }}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: !off, disabled: !!disabled }}
      style={({ pressed }) => [{ opacity: disabled ? 0.55 : pressed ? 0.94 : 1 }]}
    >
      <View style={[styles.plate, { width: w, height, borderRadius: w * 0.16 }]}>
        <LinearGradient colors={[color.plate, color.plateShade]} style={StyleSheet.absoluteFill} />
        <Screw top />
        <View style={[styles.well, { width: rockerW + 10, height: rockerH + 10, borderRadius: 14 }]}>
          <Animated.View style={[styles.rocker, { width: rockerW, height: rockerH, borderRadius: 11 }, rocker]}>
            <LinearGradient colors={FACE_ON} locations={[0, 0.48, 0.52, 1]} style={StyleSheet.absoluteFill} />
            <Animated.View style={[StyleSheet.absoluteFill, offFace]}>
              <LinearGradient colors={FACE_OFF} locations={[0, 0.48, 0.52, 1]} style={StyleSheet.absoluteFill} />
            </Animated.View>
            <View style={[styles.pivot, { top: rockerH / 2 }]} />
            <Animated.View style={[styles.lamp, off && styles.lampLit, lamp]} />
          </Animated.View>
        </View>
        <Screw />
      </View>
    </Pressable>
  );
}

const FACE_ON = ['#BDB19C', '#DCD3C4', '#F1EBE0', '#FAF6EF'] as const;
const FACE_OFF = ['#FAF6EF', '#F1EBE0', '#DCD3C4', '#BDB19C'] as const;

function Screw({ top }: { top?: boolean }) {
  return (
    <View style={[styles.screw, top ? { top: '7%' } : { bottom: '7%' }]}>
      <View style={styles.slot} />
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  well: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#B9AE99' },
  rocker: { backgroundColor: '#F2ECE1', alignItems: 'center', overflow: 'hidden' },
  pivot: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(60, 50, 35, 0.25)' },
  lamp: { position: 'absolute', top: '18%', width: 16, height: 5, borderRadius: 3, backgroundColor: '#8D8170' },
  lampLit: { backgroundColor: color.amber, shadowColor: color.amber, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  screw: { position: 'absolute', width: 11, height: 11, borderRadius: 6, backgroundColor: '#BDB29E', alignItems: 'center', justifyContent: 'center' },
  slot: { width: 7, height: 1.5, backgroundColor: '#8A7F6C', transform: [{ rotate: '-30deg' }] },
});
