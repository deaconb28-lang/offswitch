import { router } from 'expo-router';
import { View } from 'react-native';
import { BREAK_MINUTES, MAX_BREAKS } from '../../domain/nightLock';
import { IconButton, Panel, Screen } from '../../design/components';
import { space } from '../../design/tokens';
import { Body, Heading, Title } from '../../design/Type';

const FAQ: { q: string; a: string }[] = [
  {
    q: 'What is a rescue?',
    a: 'Three minutes that get you out of the feed: a slowing pulse, a few slow breaths, then lights out. When it ends, the apps you chose stay off until your phone-back time.',
  },
  {
    q: 'When does it happen?',
    a: "Every rescue night at the time you set, without you lifting a finger. iOS Screen Time keeps the schedule, so it runs even if OffSwitch is closed or your iPhone restarts. With Plus you can also tap Rescue me now whenever you're stuck.",
  },
  {
    q: 'What if I really need an app?',
    a: `Tap the screen that covers it and take a ${BREAK_MINUTES}-minute break. You get ${MAX_BREAKS} a night, and the rescue picks back up on its own. You can also turn your apps back on for the night from OffSwitch. Nothing is ever off for good.`,
  },
  {
    q: 'Can OffSwitch see what I do on my phone?',
    a: 'No. Apple gives OffSwitch private tokens for your chosen apps, not their names or your activity. OffSwitch only knows when a rescue was on.',
  },
  {
    q: 'Is rescued time the same as sleep?',
    a: 'No. Hours rescued is time your chosen apps were off. If you connect Apple Health, OffSwitch shows your recorded sleep separately and never estimates it. OffSwitch is not a medical app.',
  },
  {
    q: 'What if a rescue can\u2019t be set?',
    a: 'OffSwitch fails open: if iOS rejects a schedule, every app is turned back on and you see a message with a way to try again. You are never left shut out.',
  },
  {
    q: 'Where is my data stored?',
    a: 'Only on this iPhone. There is no account, no server and no analytics. Deleting your data in Settings removes everything and turns every app back on.',
  },
];

export function HelpScreen() {
  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.lg }}>
        <Title>How it works</Title>
        <IconButton icon="close" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} />
      </View>
      <Body tone="dim" style={{ marginTop: space.sm }}>What a rescue does, and what it never does.</Body>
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
