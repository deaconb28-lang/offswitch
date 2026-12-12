import { Redirect, useLocalSearchParams } from 'expo-router';
import { isProgramId, programById } from '../../domain/programs';
import { SessionScreen } from '../../features/reset/SessionScreen';
import { usePurchases } from '../../state/purchases';

export default function SessionRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { premium } = usePurchases();
  if (!isProgramId(id)) return <Redirect href="/reset" />;
  const program = programById(id);
  if (program.premium && !premium) return <Redirect href="/paywall" />;
  return <SessionScreen program={program} />;
}
