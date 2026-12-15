import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { trialTimeline, yearlySaving, type Product } from '../../domain/entitlement';
import { formatDate } from '../../domain/time';
import { Button, Choice, Notice } from '../../design/components';
import { Glass } from '../../design/Glass';
import { Icon } from '../../design/Icon';
import { color, font, space } from '../../design/tokens';
import { Body, Caption, Label, Title } from '../../design/Type';
import { PRIVACY_URL, TERMS_URL } from '../../config';
import { usePurchases } from '../../state/purchases';

type Buy = { kind: 'idle' } | { kind: 'buying' } | { kind: 'pending' } | { kind: 'failed'; message: string } | { kind: 'restoring' } | { kind: 'restoreEmpty' };

/** What Plus actually unlocks. Keep in step with the premium flags in the domain. */
const BENEFITS: { title: string; detail: string }[] = [
  { title: 'Rescue me now, anytime', detail: 'Three minutes from the feed to lights out. No willpower needed.' },
  { title: 'Apps off until morning', detail: 'Every rescue ends with your feeds closed until your phone-back time.' },
  { title: 'Every session and sleep sound', detail: 'Plus a full month of rescued nights.' },
];

export type PaywallPersonal = { scrollMinutes: number | null; bedtime: number; weeklyHours?: number | null };

const shortDate = (d: Date) => formatDate(d).replace(/, \d{4}$/, '');

/** "$0.11": the yearly price per night, rounded up so "less than" stays true. Uses the store's own currency format. */
function perNight(p: Product): string | null {
  if (p.period !== 'year' || !p.price) return null;
  const cents = Math.ceil((p.price / 365) * 100) / 100;
  return p.displayPrice.replace(/[\d.,\s]+/, cents.toFixed(2));
}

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
        <Body tone="dim" style={{ marginTop: space.sm }}>Every rescue, session and sound is yours.</Body>
        <View style={{ marginTop: space.xxl }}><Button label="Done" onPress={onDone} /></View>
      </View>
    );
  }

  const product = products?.find((p) => p.id === selected) ?? null;
  const yearly = products?.find((p) => p.period === 'year') ?? null;
  const timeline = product ? trialTimeline(product, new Date()) : null;
  const saving = products ? yearlySaving(products) : null;
  const nightly = yearly ? perNight(yearly) : null;
  const weekly = personal?.weeklyHours && personal.weeklyHours >= 1 ? personal.weeklyHours : null;
  const trial = product?.eligibleForTrial && product.trialDays ? product.trialDays : null;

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
      {weekly && (
        <Glass radius={24} tint="#1E3A8A" style={styles.receipt}>
          <Label tone="accent">Sleep you could get back</Label>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: space.xs }}>
            <Title style={styles.receiptValue}>+{weekly}</Title>
            <Body tone="dim" style={{ marginLeft: space.sm }}>hours a week</Body>
          </View>
          <Caption tone="faint">From what you told us about your nights.</Caption>
        </Glass>
      )}

      <Title style={styles.headline}>{weekly ? `Take back up to ${weekly} hours a week.` : 'Rescue every night.'}</Title>
      <Body tone="dim" style={{ marginTop: space.sm }}>
        A rescue for the nights your brain won{'’'}t switch off{nightly ? `, for less than ${nightly} a night.` : '.'}
      </Body>

      <View style={styles.benefits}>
        {BENEFITS.map((b) => (
          <View key={b.title} style={styles.benefit}>
            <View style={styles.tick}><Icon name="check" size={14} color={color.accent} weight={2.6} /></View>
            <View style={{ flex: 1 }}>
              <Body style={{ fontFamily: font.semibold }}>{b.title}</Body>
              <Caption tone="dim">{b.detail}</Caption>
            </View>
          </View>
        ))}
      </View>

      {products === null && !productsError && <ActivityIndicator color={color.text} style={{ paddingVertical: space.xl }} />}
      {productsError && <View style={{ marginTop: space.xl }}><Notice title="Plans unavailable" body={productsError} action={{ label: 'Try again', onPress: reload }} /></View>}
      {products && (
        <View style={{ marginTop: space.xl }}>
          {products.map((p) => (
            <Choice key={p.id} label={planLabel(p)} detail={planDetail(p, saving)} selected={p.id === selected} onPress={() => setSelected(p.id)} />
          ))}
        </View>
      )}

      {timeline && timeline.length > 2 && (
        <View style={styles.timeline}>
          <TimelineRow when="Today" what="Full access. Nothing to pay today." on />
          <TimelineRow when={shortDate(timeline[2].at)} what={`Trial ends and ${product?.displayPrice} a ${product?.period} begins, unless you cancel before in Settings.`} />
        </View>
      )}

      {buy.kind === 'pending' && <Caption tone="dim" style={styles.status}>Waiting for approval. Plus unlocks as soon as the purchase is approved.</Caption>}
      {buy.kind === 'failed' && <Caption tone="danger" style={styles.status}>{buy.message}</Caption>}
      {buy.kind === 'restoreEmpty' && <Caption tone="dim" style={styles.status}>No active subscription was found for this Apple Account.</Caption>}

      <View style={{ marginTop: space.xl, gap: space.xs }}>
        <Button
          testID="paywall-buy"
          variant="accent"
          label={trial ? `Start ${trial} free nights` : product ? `Rescue every night · ${product.displayPrice}/${product.period}` : 'Subscribe'}
          onPress={() => void onBuy()}
          disabled={!product || buy.kind === 'restoring'}
          busy={buy.kind === 'buying'}
        />
        {dismissLabel && <Button variant="subtle" label={dismissLabel} onPress={onDone} />}
      </View>

      {product && (
        <Caption tone="faint" align="center" style={{ marginTop: space.md }}>
          {trial ? `No payment due today. Free for ${trial} days, then ${product.displayPrice} a ${product.period}. ` : `${product.displayPrice} a ${product.period}. `}
          Renews automatically. Cancel anytime in Settings, at least a day before it renews.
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
  if (p.eligibleForTrial && p.trialDays) parts.push(`${p.trialDays} nights free`);
  else if (p.period === 'month') parts.push('no free trial');
  if (p.period === 'year' && saving) parts.push(`save ${saving}%`);
  return parts.join(' · ');
}

function TimelineRow({ when, what, on }: { when: string; what: string; on?: boolean }) {
  return (
    <View style={styles.step}>
      <View style={[styles.node, on && styles.nodeOn]} />
      <View style={{ flex: 1 }}>
        <Label tone={on ? 'accent' : 'faint'}>{when}</Label>
        <Caption tone="dim" style={{ marginTop: 2 }}>{what}</Caption>
      </View>
    </View>
  );
}

const LinkText = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="link" hitSlop={8}>
    <Caption tone="dim" style={{ textDecorationLine: 'underline' }}>{label}</Caption>
  </Pressable>
);

const styles = StyleSheet.create({
  receipt: { marginTop: space.xxl, padding: space.xl },
  receiptValue: { fontSize: 48, lineHeight: 52, fontFamily: font.extrabold, color: color.accent, letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  headline: { fontFamily: font.display, fontSize: 32, lineHeight: 36, letterSpacing: -1, marginTop: space.xl },
  benefits: { marginTop: space.xl, gap: space.lg },
  benefit: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  tick: { width: 24, height: 24, borderRadius: 12, marginTop: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accentWash },
  timeline: { marginTop: space.md, gap: space.md, paddingHorizontal: space.xs },
  step: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  node: { width: 10, height: 10, borderRadius: 5, marginTop: 3, backgroundColor: color.raised },
  nodeOn: { backgroundColor: color.accent },
  status: { marginTop: space.md },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space.xl, marginTop: space.lg },
});
