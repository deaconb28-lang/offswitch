import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { trialTimeline, yearlySaving, type Product } from '../../domain/entitlement';
import { formatDate } from '../../domain/time';
import { Button, Choice, Group, Notice, Row } from '../../design/components';
import { Icon } from '../../design/Icon';
import { color, space } from '../../design/tokens';
import { Body, Caption, Label, Title } from '../../design/Type';
import { PRIVACY_URL, TERMS_URL } from '../../config';
import { usePurchases } from '../../state/purchases';

type Buy = { kind: 'idle' } | { kind: 'buying' } | { kind: 'pending' } | { kind: 'failed'; message: string } | { kind: 'restoring' } | { kind: 'restoreEmpty' };

const INCLUDED = ['Box Breath, Long Release and the Body Scan', 'Low Tide, Embers and Night Air, with a sleep timer', '30 days of nights instead of 7'];

export function Paywall({ onDone, dismissLabel }: { onDone: () => void; dismissLabel?: string }) {
  const { products, productsError, purchase, restore, premium, reload } = usePurchases();
  const [selected, setSelected] = useState<string | null>(null);
  const [buy, setBuy] = useState<Buy>({ kind: 'idle' });

  useEffect(() => {
    if (products && !selected) setSelected((products.find((p) => p.period === 'year') ?? products[0])?.id ?? null);
  }, [products, selected]);

  if (premium) {
    return (
      <View style={{ paddingTop: space.xl }}>
        <Title>You have OffSwitch Plus</Title>
        <Body tone="dim" style={{ marginTop: space.sm }}>Every reset, sound and night is unlocked.</Body>
        <View style={{ marginTop: space.xxl }}><Button label="Done" onPress={onDone} /></View>
      </View>
    );
  }

  const product = products?.find((p) => p.id === selected) ?? null;
  const timeline = product ? trialTimeline(product, new Date()) : null;
  const saving = products ? yearlySaving(products) : null;

  const onBuy = async () => {
    if (!product) return;
    setBuy({ kind: 'buying' });
    const r = await purchase(product.id);
    if (r.kind === 'purchased') return onDone();
    if (r.kind === 'cancelled') return setBuy({ kind: 'idle' });
    if (r.kind === 'pending') return setBuy({ kind: 'pending' });
    setBuy({ kind: 'failed', message: r.message });
  };

  const onRestore = async () => {
    setBuy({ kind: 'restoring' });
    const r = await restore();
    if (r === 'restored') return onDone();
    setBuy(r === 'nothing' ? { kind: 'restoreEmpty' } : { kind: 'failed', message: r.error });
  };

  return (
    <View>
      <Label tone="amber">OffSwitch Plus</Label>
      <Title style={{ marginTop: space.sm }}>Every reset, every sound</Title>
      <Body tone="dim" style={{ marginTop: space.xs }}>Night Lock and Slow Exhale stay free. Plus adds the rest.</Body>

      <Group style={{ marginTop: space.xl }}>
        {INCLUDED.map((t, i) => (
          <Row key={t} label={t} last={i === INCLUDED.length - 1} leading={<View style={{ width: 30 }}><Icon name="check" size={16} color={color.amber} weight={2.2} /></View>} />
        ))}
      </Group>

      {products === null && !productsError && <ActivityIndicator color={color.text} style={{ paddingVertical: space.xl }} />}
      {productsError && <View style={{ marginTop: space.xl }}><Notice title="Plans unavailable" body={productsError} action={{ label: 'Try again', onPress: reload }} /></View>}
      {products && (
        <Group style={{ marginTop: space.xl }}>
          {products.map((p, i) => (
            <Choice key={p.id} label={planLabel(p)} detail={planDetail(p, saving)} selected={p.id === selected} onPress={() => setSelected(p.id)} last={i === products.length - 1} />
          ))}
        </Group>
      )}

      {timeline && (
        <>
          <Label tone="faint" style={{ marginTop: space.xl, marginBottom: space.sm, marginLeft: space.lg }}>How the trial works</Label>
          <Group>
            {timeline.map((t, i) => (
              <Row key={t.title} label={t.detail} last={i === timeline.length - 1} leading={<Caption tone={i === 0 ? 'amber' : 'dim'} style={styles.when}>{i === 0 ? 'Today' : formatDate(t.at).replace(/, \d{4}$/, '')}</Caption>} />
            ))}
          </Group>
        </>
      )}

      {buy.kind === 'pending' && <Caption tone="dim" style={styles.status}>Waiting for approval. Plus unlocks as soon as the purchase is approved.</Caption>}
      {buy.kind === 'failed' && <Caption tone="danger" style={styles.status}>{buy.message}</Caption>}
      {buy.kind === 'restoreEmpty' && <Caption tone="dim" style={styles.status}>No active subscription was found for this Apple Account.</Caption>}

      <View style={{ marginTop: space.xl, gap: space.xs }}>
        <Button
          label={product?.eligibleForTrial && product.trialDays ? `Start ${product.trialDays}-day free trial` : product ? `Subscribe for ${product.displayPrice}/${product.period}` : 'Subscribe'}
          onPress={() => void onBuy()}
          disabled={!product || buy.kind === 'restoring'}
          busy={buy.kind === 'buying'}
        />
        {dismissLabel && <Button variant="subtle" label={dismissLabel} onPress={onDone} />}
      </View>

      {product && (
        <Caption tone="faint" align="center" style={{ marginTop: space.md }}>
          {product.eligibleForTrial && product.trialDays ? `Free for ${product.trialDays} days, then ${product.displayPrice} a ${product.period}. ` : `${product.displayPrice} a ${product.period}. `}
          Renews automatically. Cancel in Settings at least a day before it renews.
        </Caption>
      )}
      <View style={styles.links}>
        <LinkText label={buy.kind === 'restoring' ? 'Restoring…' : 'Restore purchases'} onPress={() => void onRestore()} />
        <LinkText label="Terms" onPress={() => void Linking.openURL(TERMS_URL)} />
        <LinkText label="Privacy" onPress={() => void Linking.openURL(PRIVACY_URL)} />
      </View>
    </View>
  );
}

const planLabel = (p: Product) => `${p.period === 'year' ? 'Yearly' : 'Monthly'} · ${p.displayPrice}`;
function planDetail(p: Product, saving: number | null): string {
  const parts = [p.monthlyEquivalent ? `${p.monthlyEquivalent} a month` : 'Billed monthly'];
  if (p.eligibleForTrial && p.trialDays) parts.push(`${p.trialDays} days free`);
  if (p.period === 'year' && saving) parts.push(`save ${saving}%`);
  return parts.join(' · ');
}

const LinkText = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="link" hitSlop={8}>
    <Caption tone="dim" style={{ textDecorationLine: 'underline' }}>{label}</Caption>
  </Pressable>
);

const styles = StyleSheet.create({
  when: { width: 64, fontVariant: ['tabular-nums'] },
  status: { marginTop: space.md },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space.xl, marginTop: space.lg },
});
