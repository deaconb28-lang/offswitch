import { Redirect, useLocalSearchParams } from 'expo-router';
import { isSoundId, soundById } from '../../domain/sounds';
import { SoundScreen } from '../../features/reset/SoundScreen';
import { usePurchases } from '../../state/purchases';

export default function SoundRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { premium } = usePurchases();
  if (!isSoundId(id)) return <Redirect href="/reset" />;
  const sound = soundById(id);
  if (sound.premium && !premium) return <Redirect href="/paywall" />;
  return <SoundScreen sound={sound} />;
}
