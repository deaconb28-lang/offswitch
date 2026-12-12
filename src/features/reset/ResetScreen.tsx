import { router } from 'expo-router';
import { View } from 'react-native';
import { PROGRAMS, type Program } from '../../domain/programs';
import { SOUNDSCAPES, type Soundscape } from '../../domain/sounds';
import { Group, Row, Screen } from '../../design/components';
import { Icon } from '../../design/Icon';
import { color, space } from '../../design/tokens';
import { Body, Label, LargeTitle, Mono } from '../../design/Type';
import { useApp } from '../../state/app';
import { usePurchases } from '../../state/purchases';

export function ResetScreen() {
  const { saved } = useApp();
  const { premium } = usePurchases();
  const openProgram = (p: Program) => (p.premium && !premium ? router.push('/paywall') : router.push({ pathname: '/session/[id]', params: { id: p.id } }));
  const openSound = (s: Soundscape) => (s.premium && !premium ? router.push('/paywall') : router.push({ pathname: '/sound/[id]', params: { id: s.id } }));
  const trailing = (locked: boolean, text: string) =>
    locked ? <Icon name="lock" size={15} color={color.textFaint} /> : <Mono tone="dim" style={{ fontSize: 14 }}>{text}</Mono>;

  return (
    <Screen>
      <LargeTitle style={{ marginTop: space.lg }}>Reset</LargeTitle>
      <Body tone="dim" style={{ marginTop: space.xs }}>Slow down before the phone goes off.</Body>

      <Label tone="faint" style={{ marginTop: space.xxl, marginBottom: space.sm, marginLeft: space.lg }}>Breathing and body</Label>
      <Group>
        {PROGRAMS.map((p, i) => (
          <Row
            key={p.id}
            label={p.id === saved.routine.sessionId ? `${p.title} · tonight` : p.title}
            detail={p.pattern}
            onPress={() => openProgram(p)}
            last={i === PROGRAMS.length - 1}
            leading={<View style={{ width: 54 }}>{trailing(p.premium && !premium, `${p.minutes} min`)}</View>}
          />
        ))}
      </Group>

      <Label tone="faint" style={{ marginTop: space.xxl, marginBottom: space.sm, marginLeft: space.lg }}>Sounds for sleep</Label>
      <Group>
        {SOUNDSCAPES.map((s, i) => (
          <Row
            key={s.id}
            label={s.title}
            detail={s.detail}
            onPress={() => openSound(s)}
            last={i === SOUNDSCAPES.length - 1}
            leading={<View style={{ width: 54 }}>{s.premium && !premium ? <Icon name="lock" size={15} color={color.textFaint} /> : <Icon name="sound" size={18} color={color.textDim} />}</View>}
          />
        ))}
      </Group>
    </Screen>
  );
}
