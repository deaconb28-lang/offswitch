import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { color } from './tokens';

const liquid = Platform.OS === 'ios' && isLiquidGlassAvailable();

/**
 * A glass surface floating over the smoke. iOS 26 Liquid Glass where the system has it;
 * elsewhere a dark blur material with a hairline rim and a soft top sheen.
 */
export function Glass({ children, style, radius = 28, tint, interactive, strong }: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  /** Tints the glass, e.g. the accent for a selected surface. */
  tint?: string;
  interactive?: boolean;
  /** A denser material for bars and sheets. */
  strong?: boolean;
}) {
  if (liquid) {
    return (
      <GlassView glassEffectStyle="regular" colorScheme="dark" tintColor={tint} isInteractive={interactive} style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
        {children}
      </GlassView>
    );
  }
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth * 2, borderColor: tint ?? color.glassBorder }, style]}>
      <BlurView intensity={strong ? 60 : 36} tint="dark" style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: tint ? `${tint}29` : strong ? 'rgba(20,20,23,0.62)' : color.glassFill }]} pointerEvents="none" />
      <LinearGradient colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0)']} locations={[0, 0.55]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      {children}
    </View>
  );
}
