import { router } from 'expo-router';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { programById, PROGRAMS, type Program } from '../../domain/programs';
import { SOUNDSCAPES, type Soundscape } from '../../domain/sounds';
import { SCENE_ART, SOUND_ART } from '../../design/art';
import { PressScale, Screen } from '../../design/components';
import { Glass } from '../../design/Glass';
import { Icon } from '../../design/Icon';
import { color, font, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Body, Caption, Label, LargeTitle } from '../../design/Type';
import { useApp } from '../../state/app';
import { usePurchases } from '../../state/purchases';

const BREATHING = PROGRAMS.filter((p) => p.id !== 'rescue');

export function ResetScreen() {
  const { saved } = useApp();
  const { premium } = usePurchases();
  const { width } = useWindowDimensions();
  const tile = (width - SCREEN_PADDING * 2 - space.md) / 2;
  const rescue = programById('rescue');
  const openProgram = (p: Program) => (p.premium && !premium ? router.push('/paywall') : router.push({ pathname: '/session/[id]', params: { id: p.id } }));
  const openSound = (s: Soundscape) => (s.premium && !premium ? router.push('/paywall') : router.push({ pathname: '/sound/[id]', params: { id: s.id } }));

  return (
    <Screen depth={0.4}>
      <LargeTitle style={{ marginTop: space.lg }}>Unwind</LargeTitle>

      <PressScale onPress={() => openProgram(rescue)} accessibilityRole="button" accessibilityLabel={`Rescue, 3 minutes. ${rescue.summary}${rescue.premium && !premium ? ' Part of OffSwitch Plus.' : ''}`} style={styles.rescue}>
        <Image source={SCENE_ART.plume} style={styles.rescueArt} resizeMode="cover" />
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.85)']} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={[color.redWash, 'rgba(0,0,0,0)', color.blueWash]} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={styles.rescueText}>
          <Label tone="accent">Rescue · 3 min</Label>
          <Body style={styles.rescueTitle}>Out of the feed. Lights out.</Body>
          <Caption tone="dim">Slow down, breathe, then your apps stay off until morning.</Caption>
        </View>
        <View style={styles.play}><Icon name={rescue.premium && !premium ? 'lock' : 'play'} size={16} color={color.onAccent} weight={2.2} /></View>
      </PressScale>

      <Label tone="dim" style={styles.section}>Breathe</Label>
      <View style={{ gap: space.sm }}>
        {BREATHING.map((p) => {
          const locked = p.premium && !premium;
          const tonight = p.id === saved.routine.sessionId;
          return (
            <PressScale
              key={p.id}
              onPress={() => openProgram(p)}
              accessibilityRole="button"
              accessibilityLabel={`${p.title}, ${p.minutes} minutes${tonight ? ", your wind-down" : ''}${locked ? ', part of OffSwitch Plus' : ''}`}
              accessibilityHint={p.summary}
              scaleTo={0.98}
            >
              <Glass radius={radius.pill} tint={tonight ? color.accentStrong : undefined} style={styles.capsule}>
                <View style={styles.chip}><Label tone="default">{p.minutes} min</Label></View>
                <Body style={{ flex: 1, fontFamily: font.semibold }}>{p.title}</Body>
                {locked && <View><Icon name="lock" size={15} color={color.textFaint} weight={2} /></View>}
              </Glass>
            </PressScale>
          );
        })}
      </View>

      <Label tone="dim" style={styles.section}>Sleep sounds</Label>
      <View style={styles.grid}>
        {SOUNDSCAPES.map((s) => {
          const locked = s.premium && !premium;
          return (
            <PressScale
              key={s.id}
              onPress={() => openSound(s)}
              accessibilityRole="button"
              accessibilityLabel={`${s.title}. ${s.detail}${locked ? '. Part of OffSwitch Plus' : ''}`}
              scaleTo={0.97}
              style={[styles.tile, { width: tile, height: tile * 1.15 }]}
            >
              <Image source={SOUND_ART[s.id]} style={styles.tileArt} resizeMode="cover" />
              <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.85)']} locations={[0.45, 1]} style={StyleSheet.absoluteFill} />
              {locked && <View style={styles.lock}><Icon name="lock" size={12} color={color.text} weight={2.2} /></View>}
              <View style={styles.tileText}>
                <Body style={{ fontFamily: font.semibold }}>{s.title}</Body>
              </View>
            </PressScale>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: space.xxl, marginBottom: space.md, marginLeft: space.xs },
  rescue: { marginTop: space.xl, height: 230, borderRadius: radius.lg, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: color.surface, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: color.glassBorder },
  rescueArt: { position: 'absolute', top: 0, right: -40, width: '80%', height: '130%' },
  rescueText: { padding: space.xl, paddingRight: 80 },
  rescueTitle: { fontFamily: font.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.6, marginTop: space.sm, marginBottom: space.xs },
  play: { position: 'absolute', right: space.xl, bottom: space.xl, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accentStrong },
  capsule: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: 6, paddingRight: space.lg },
  chip: { minWidth: 78, height: 52, borderRadius: radius.pill, backgroundColor: color.chip, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: { borderRadius: radius.lg, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: color.surface, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: color.glassBorder },
  tileArt: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  tileText: { padding: space.lg },
  lock: { position: 'absolute', top: space.sm, right: space.sm, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
});
