import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { trialTimeline, yearlySaving, type Product } from '../../domain/entitlement';
import { formatClock, formatDate } from '../../domain/time';
import { Button, Choice, Notice } from '../../design/components';
import { Icon } from '../../design/Icon';
import { color, font, space } from '../../design/tokens';
import { Body, Caption, Title } from '../../design/Type';
import { PRIVACY_URL, TERMS_URL } from '../../config';
import { usePurchases } from '../../state/purchases';

type Buy = { kind: 'idle' } | { kind: 'buying' } | { kind: 'pending' } | { kind: 'failed'; message: string } | { kind: 'restoring' } | { kind: 'restoreEmpty' };

const BENEFITS = ['Every breathing session', 'All four sleep sounds', 'A full month of nights'];

export type PaywallPersonal = { scrollMinutes: number | null; bedtime: number };

export function Paywall({ onDone, dismissLabel, personal }: { onDone: () => void; dismissLabel?: string; personal?: PaywallPersonal }) {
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

  const trial = product?.eligibleForTrial && product.trialDays ? product.trialDays : null;
  return (
    <View>
      <Title align="center" style={styles.headline}>{trial ? `Try Plus free for ${trial} days` : 'Get your sleep back'}</Title>
      {personal && (
        <Body tone="dim" align="center" style={{ marginTop: space.sm }}>
          {personal.scrollMinutes ? `From ${personal.scrollMinutes} minutes of scrolling in bed to phone off at ${formatClock(personal.bedtime)}.` : `Phone off at ${formatClock(personal.bedtime)}, every night.`}
        </Body>
      )}

      <View style={styles.benefits}>
        {BENEFITS.map((b) => (
          <View key={b} style={styles.benefit}>
            <Icon name="check" size={18} color={color.amber} weight={2.4} />
            <Body>{b}</Body>
          </View>
        ))}
      </View>

      {products === null && !productsError && <ActivityIndicator color={color.text} style={{ paddingVertical: space.xl }} />}
      {productsError && <View style={{ marginTop: space.xl }}><Notice title="Plans unavailable" body={productsError} action={{ label: 'Try again', onPress: reload }} /></View>}
      {products && (
        <View style={{ marginTop: space.xxl }}>
          {products.map((p) => (
            <Choice key={p.id} label={planLabel(p)} detail={planDetail(p, saving)} selected={p.id === selected} onPress={() => setSelected(p.id)} />
          ))}
        </View>
      )}

      {buy.kind === 'pending' && <Caption tone="dim" style={styles.status}>Waiting for approval. Plus unlocks as soon as the purchase is approved.</Caption>}
      {buy.kind === 'failed' && <Caption tone="danger" style={styles.status}>{buy.message}</Caption>}
      {buy.kind === 'restoreEmpty' && <Caption tone="dim" style={styles.status}>No active subscription was found for this Apple Account.</Caption>}

      <View style={{ marginTop: space.xl, gap: space.xs }}>
        <Button
          testID="paywall-buy"
          label={trial ? 'Start my free week' : product ? `Get my sleep back · ${product.displayPrice}/${product.period}` : 'Subscribe'}
          onPress={() => void onBuy()}
          disabled={!product || buy.kind === 'restoring'}
          busy={buy.kind === 'buying'}
        />
        {dismissLabel && <Button variant="subtle" label={dismissLabel} onPress={onDone} />}
      </View>

      {product && (
        <Caption tone="faint" align="center" style={{ marginTop: space.md }}>
          {timeline && timeline.length > 2
            ? `Free until ${formatDate(timeline[2].at).replace(/, \d{4}$/, '')}, then ${product.displayPrice} a ${product.period}. `
            : `${product.displayPrice} a ${product.period}. `}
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
  headline: { fontFamily: font.bold, fontSize: 30, lineHeight: 36, marginTop: space.xxl },
  benefits: { marginTop: space.xxl, gap: space.md, alignSelf: 'center' },
  benefit: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  status: { marginTop: space.md },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space.xl, marginTop: space.lg },
});
