import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PROGRAMS, type Program } from '../../domain/programs';
import { SOUNDSCAPES, type Soundscape } from '../../domain/sounds';
import { Screen } from '../../design/components';
import { Icon, type IconName } from '../../design/Icon';
import { Card, Chip, IconTile, PageHeader, RoundButton, SectionLabel } from '../../design/kit';
import { SoundArt } from '../../design/skia/Artwork';
import { color, radius, SCREEN_PADDING, space } from '../../design/tokens';
import { Caption, Heading } from '../../design/Type';
import { useApp } from '../../state/app';
import { usePurchases } from '../../state/purchases';

const PROGRAM_ICON: Record<Program['id'], IconName> = { 'slow-exhale': 'breath', box: 'shield', 'four-seven-eight': 'moon', 'body-scan': 'heart' };
const TILE_W = 168;

export function ResetScreen() {
  const { saved } = useApp();
  const { premium } = usePurchases();
  const done = saved.sessions.filter((s) => s.completed).length;

  const openProgram = (p: Program) => (p.premium && !premium ? router.push('/paywall') : router.push({ pathname: '/session/[id]', params: { id: p.id } }));
  const openSound = (s: Soundscape) => (s.premium && !premium ? router.push('/paywall') : router.push({ pathname: '/sound/[id]', params: { id: s.id } }));

  return (
    <Screen tabbed>
      <PageHeader title="Reset" subtitle={`${done} ${done === 1 ? 'session' : 'sessions'} finished`} right={<RoundButton icon="help" label="How resets work" onPress={() => router.push('/help')} />} />

      <SectionLabel title="Soundscapes" action={<Caption tone="faint">40s seamless loops</Caption>} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -SCREEN_PADDING }} contentContainerStyle={{ paddingHorizontal: SCREEN_PADDING, gap: space.md }}>
        {SOUNDSCAPES.map((s) => {
          const locked = s.premium && !premium;
          return (
            <Pressable key={s.id} onPress={() => openSound(s)} accessibilityRole="button" accessibilityLabel={`${s.title}. ${s.detail}${locked ? '. Requires OffSwitch Plus' : ''}`} style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]}>
              <SoundArt id={s.id} width={TILE_W} height={200} />
              <View style={styles.tileTop}><Chip label={locked ? 'Plus' : 'Sleep timer'} icon={locked ? 'lock' : undefined} tone={locked ? 'neutral' : 'amber'} /></View>
              <View style={styles.tileBottom}>
                <Heading>{s.title}</Heading>
                <Caption tone="dim" numberOfLines={2} style={{ marginTop: 2 }}>{s.detail}</Caption>
                <View style={styles.play}><Icon name="play" size={12} color={color.text} weight={2.4} /><Text style={styles.playText}>Play</Text></View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionLabel title="Breathing and body" />
      {PROGRAMS.map((p, i) => {
        const locked = p.premium && !premium;
        const suggested = p.id === saved.routine.sessionId;
        return (
          <Card key={p.id} style={i > 0 ? { marginTop: space.md } : undefined} onPress={() => openProgram(p)} label={`${p.title}, ${p.minutes} minutes${locked ? ', requires OffSwitch Plus' : ''}. ${p.summary}`}>
            <View style={styles.head}>
              <IconTile icon={PROGRAM_ICON[p.id]} />
              <Heading style={{ flex: 1, marginLeft: space.md }}>{p.title}</Heading>
              {locked ? <Icon name="lock" size={16} color={color.textFaint} /> : <Icon name="chevron" size={16} color={color.textFaint} />}
            </View>
            <View style={styles.chips}>
              {suggested && <Chip label="Tonight" tone="solid" />}
              <Chip label={`${p.minutes} min`} />
              <Chip label={p.pattern} />
            </View>
            <Caption tone="dim" style={{ marginTop: space.md }}>{p.summary}</Caption>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tile: { width: TILE_W, height: 200, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: color.hairlineStrong },
  tileTop: { position: 'absolute', top: space.md, left: space.md },
  tileBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.md, backgroundColor: 'rgba(13,18,32,0.72)' },
  play: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: space.sm, height: 32, borderRadius: radius.pill, backgroundColor: 'rgba(60,72,104,0.9)' },
  playText: { color: color.text, fontSize: 13, fontWeight: '700' },
  head: { flexDirection: 'row', alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md },
});
