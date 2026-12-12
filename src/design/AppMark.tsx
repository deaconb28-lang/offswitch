import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { color, glow } from './tokens';

/** The OffSwitch mark: a rocker switch, warm half on, cool half off. */
export function AppMark({ size = 96 }: { size?: number }) {
  const inner = size * 0.62;
  const gap = size * 0.03;
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.24 }, glow(size * 0.3, 0.55)]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ width: inner, height: inner, borderRadius: size * 0.1, overflow: 'hidden', gap }}>
        <LinearGradient colors={[color.amberLight, color.amber, color.amberDeep]} style={{ flex: 1.05, borderRadius: size * 0.06 }} />
        <View style={{ flex: 1, flexDirection: 'row', gap }}>
          <View style={[styles.off, { borderRadius: size * 0.05 }]} />
          <View style={[styles.off, { borderRadius: size * 0.05, opacity: 0.8 }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: '#1A2133', borderWidth: 1, borderColor: 'rgba(255,214,170,0.14)', alignItems: 'center', justifyContent: 'center' },
  off: { flex: 1, backgroundColor: '#55627E' },
});
