import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PROGRAMS, type Program } from '../../domain/programs';
import { SOUNDSCAPES, type Soundscape } from '../../domain/sounds';
import { SOUND_ART } from '../../design/art';
import { Screen } from '../../design/components';
import { Icon } from '../../design/Icon';
import { color, font, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Body, Label, Title } from '../../design/Type';
import { useApp } from '../../state/app';
import { usePurchases } from '../../state/purchases';

export function ResetScreen() {
  const { saved } = useApp();
  const { premium } = usePurchases();
  const { width } = useWindowDimensions();
  const tile = (width - SCREEN_PADDING * 2 - space.md) / 2;
  const openProgram = (p: Program) => (p.premium && !premium ? router.push('/paywall') : router.push({ pathname: '/session/[id]', params: { id: p.id } }));
  const openSound = (s: Soundscape) => (s.premium && !premium ? router.push('/paywall') : router.push({ pathname: '/sound/[id]', params: { id: s.id } }));

  return (
    <Screen>
      <Title style={{ marginTop: space.lg }}>Reset</Title>

      <Label tone="dim" style={styles.section}>Breathe</Label>
      <View style={{ gap: space.sm }}>
        {PROGRAMS.map((p) => {
          const locked = p.premium && !premium;
          const tonight = p.id === saved.routine.sessionId;
          return (
            <Pressable
              key={p.id}
              onPress={() => openProgram(p)}
              accessibilityRole="button"
              accessibilityLabel={`${p.title}, ${p.minutes} minutes${tonight ? ", tonight's wind-down" : ''}${locked ? ', part of OffSwitch Plus' : ''}`}
              accessibilityHint={p.summary}
              style={({ pressed }) => [styles.capsule, tonight && styles.capsuleTonight, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
            >
              <View style={styles.chip}>
                <Body style={styles.chipText}>{p.minutes} min</Body>
              </View>
              <Body style={{ flex: 1, fontFamily: font.semibold }}>{p.title}</Body>
              {locked && <Icon name="lock" size={15} color={color.textFaint} weight={2} />}
            </Pressable>
          );
        })}
      </View>

      <Label tone="dim" style={styles.section}>Sleep sounds</Label>
      <View style={styles.grid}>
        {SOUNDSCAPES.map((s) => {
          const locked = s.premium && !premium;
          return (
            <Pressable
              key={s.id}
              onPress={() => openSound(s)}
              accessibilityRole="button"
              accessibilityLabel={`${s.title}. ${s.detail}${locked ? '. Part of OffSwitch Plus' : ''}`}
              style={({ pressed }) => [styles.tile, { width: tile, height: tile * 1.15 }, pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] }]}
            >
              <Image source={SOUND_ART[s.id]} style={StyleSheet.absoluteFill} resizeMode="cover" />
              <LinearGradient colors={['rgba(11,19,40,0)', 'rgba(11,19,40,0.9)']} locations={[0.45, 1]} style={StyleSheet.absoluteFill} />
              {locked && <View style={styles.lock}><Icon name="lock" size={12} color={color.text} weight={2.2} /></View>}
              <View style={styles.tileText}>
                <Body style={{ fontFamily: font.semibold }}>{s.title}</Body>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: space.xxl, marginBottom: space.md },
  capsule: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: 6, paddingRight: space.lg, borderRadius: radius.pill, backgroundColor: color.surface },
  capsuleTonight: { backgroundColor: color.raised },
  chip: { minWidth: 78, height: 52, borderRadius: radius.pill, backgroundColor: color.chip, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: font.semibold, fontVariant: ['tabular-nums'] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: { borderRadius: radius.lg, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: color.surface },
  tileText: { padding: space.lg },
  lock: { position: 'absolute', top: space.sm, right: space.sm, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(11,19,40,0.7)', alignItems: 'center', justifyContent: 'center' },
});
