import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { color, font, radius } from './tokens';

const HOLD_MS = 1400;

/** A pledge: press and hold until the bar fills. Screen readers activate it with a single action. */
export function HoldButton({ label, doneLabel, onDone, testID }: { label: string; doneLabel: string; onDone: () => void; testID?: string }) {
  const progress = useSharedValue(0);
  const [done, setDone] = useState(false);
  const complete = () => {
    setDone(true);
    if (Platform.OS === 'ios') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(onDone, 500);
  };
  const fill = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Press and hold to commit"
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => !done && complete()}
      onPressIn={() => {
        if (done) return;
        if (Platform.OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        progress.value = withTiming(1, { duration: HOLD_MS * (1 - progress.value), easing: Easing.linear }, (finished) => {
          if (finished) runOnJS(complete)();
        });
      }}
      onPressOut={() => {
        if (done) return;
        cancelAnimation(progress);
        progress.value = withTiming(0, { duration: 250 });
      }}
      style={styles.button}
    >
      <Animated.View style={[styles.fill, fill]} />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Text style={styles.label}>{done ? doneLabel : label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { height: 58, borderRadius: radius.pill, backgroundColor: color.surface, overflow: 'hidden', borderWidth: 1, borderColor: color.hairlineStrong },
  fill: { position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: color.accentStrong },
  label: { fontFamily: font.semibold, fontSize: 18, color: color.text, textAlign: 'center', lineHeight: 55 },
});
