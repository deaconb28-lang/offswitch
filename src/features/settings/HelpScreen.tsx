import { router } from 'expo-router';
import { View } from 'react-native';
import { BREAK_MINUTES, MAX_BREAKS } from '../../domain/nightLock';
import { IconButton, Panel, Screen } from '../../design/components';
import { space } from '../../design/tokens';
import { Body, Heading, Title } from '../../design/Type';

const FAQ: { q: string; a: string }[] = [
  {
    q: 'How does Night Lock work?',
    a: "At bedtime, iOS Screen Time places a quiet shield over the apps and categories you chose. At wake time the shield lifts by itself. The schedule is kept by iOS, so it runs even if OffSwitch is closed or your iPhone restarts.",
  },
  {
    q: 'What if I really need an app?',
    a: `Tap the shield and choose a ${BREAK_MINUTES}-minute break. You get ${MAX_BREAKS} a night, and Night Lock comes back on its own. You can also end Night Lock for the night from OffSwitch at any time. Nothing is ever locked permanently.`,
  },
  {
    q: 'Can OffSwitch see what I do on my phone?',
    a: 'No. Apple gives OffSwitch private tokens for your chosen apps, not their names or your activity. OffSwitch only knows when the shield was on.',
  },
  {
    q: 'Is shielded time the same as sleep?',
    a: 'No. Shielded time is when your distracting apps were quiet. If you connect Apple Health, OffSwitch shows your recorded sleep separately and never estimates it.',
  },
  {
    q: 'What if scheduling fails?',
    a: 'OffSwitch fails open: if iOS rejects a schedule, every shield is removed and you will see a message with a way to try again. You will never be left locked out.',
  },
  {
    q: 'Where is my data stored?',
    a: 'Only on this iPhone. There is no account, no server and no analytics. Deleting your data in Settings removes everything and unlocks every app.',
  },
];

export function HelpScreen() {
  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.lg }}>
        <Title>How it works</Title>
        <IconButton icon="close" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} />
      </View>
      <Body tone="dim" style={{ marginTop: space.sm }}>Straight answers about what OffSwitch does, and what it never does.</Body>
      <View style={{ marginTop: space.xl, gap: space.sm }}>
        {FAQ.map((f) => (
          <Panel key={f.q}>
            <Heading>{f.q}</Heading>
            <Body tone="dim" style={{ marginTop: space.sm }}>{f.a}</Body>
          </Panel>
        ))}
      </View>
    </Screen>
  );
}
