import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { ImageBackground, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { color, gradients } from './tokens';

const GRAIN = require('../../assets/art/grain.png');

/** The OffSwitch ground: midnight navy, a dusk glow at the top, and a fine paper grain. */
export function Night({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.root, style]}>
      <LinearGradient colors={[...gradients.dusk]} locations={[0, 1]} style={styles.dusk} pointerEvents="none" />
      <ImageBackground source={GRAIN} resizeMode="repeat" style={StyleSheet.absoluteFill} imageStyle={{ opacity: 0.6 }} pointerEvents="none" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  dusk: { position: 'absolute', top: 0, left: 0, right: 0, height: 360 },
});
