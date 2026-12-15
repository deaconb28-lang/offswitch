import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { trialTimeline, yearlySaving, type Product } from '../../domain/entitlement';
import { formatClock, formatDate } from '../../domain/time';
import { Button, Choice, Notice } from '../../design/components';
import { Icon, type IconName } from '../../design/Icon';
import { color, font, radius, space } from '../../design/tokens';
import { Body, Caption, Label, Title } from '../../design/Type';
import { PRIVACY_URL, TERMS_URL } from '../../config';
import { usePurchases } from '../../state/purchases';

type Buy = { kind: 'idle' } | { kind: 'buying' } | { kind: 'pending' } | { kind: 'failed'; message: string } | { kind: 'restoring' } | { kind: 'restoreEmpty' };

const BENEFITS: { icon: IconName; title: string; detail: string }[] = [
  { icon: 'breath', title: 'Every wind-down', detail: 'Box Breath, Long Release and the guided Body Scan.' },
  { icon: 'sound', title: 'Sounds to fall asleep to', detail: 'Low Tide, Embers and Night Air, with a sleep timer.' },
  { icon: 'chart', title: 'See every night', detail: '30 days of nights, not just the last 7.' },
];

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
      {personal && (
        <View style={styles.compare} accessible accessibilityLabel={`Now: ${personal.scrollMinutes ?? 'some'} minutes scrolling in bed. With OffSwitch: phone off at ${formatClock(personal.bedtime)}.`}>
          <View style={[styles.side, { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: color.hairlineStrong }]}>
            <Label tone="faint">Now</Label>
            <Title style={styles.compareValue}>{personal.scrollMinutes ? `${personal.scrollMinutes} min` : 'Too long'}</Title>
            <Caption tone="dim">scrolling in bed</Caption>
          </View>
          <View style={styles.side}>
            <Label tone="amber">With OffSwitch</Label>
            <Title style={[styles.compareValue, { color: color.amber }]}>{formatClock(personal.bedtime)}</Title>
            <Caption tone="dim">phone off, every night</Caption>
          </View>
        </View>
      )}

      <Title align="center" style={styles.headline}>{trial ? `Try OffSwitch Plus free for ${trial} days` : 'Get your sleep back'}</Title>

      <View style={{ marginTop: space.xl, gap: space.lg }}>
        {BENEFITS.map((b) => (
          <View key={b.title} style={styles.benefit}>
            <View style={styles.benefitIcon}><Icon name={b.icon} size={18} color={color.amber} /></View>
            <View style={{ flex: 1 }}>
              <Body style={{ fontFamily: font.semibold }}>{b.title}</Body>
              <Caption tone="dim">{b.detail}</Caption>
            </View>
          </View>
        ))}
      </View>

      {timeline && (
        <View style={styles.timeline}>
          {timeline.map((t, i) => (
            <View key={t.title} style={styles.step}>
              <View style={styles.rail}>
                <View style={[styles.node, i === 0 && styles.nodeOn]}><Icon name={i === 0 ? 'lock' : i === 1 ? 'bell' : 'sparkle'} size={13} color={i === 0 ? color.amberInk : color.text} weight={2.2} /></View>
                {i < timeline.length - 1 && <View style={styles.line} />}
              </View>
              <View style={{ flex: 1, paddingBottom: i < timeline.length - 1 ? space.lg : 0 }}>
                <Body style={{ fontFamily: font.semibold }}>{i === 0 ? 'Today' : formatDate(t.at).replace(/, \d{4}$/, '')}</Body>
                <Caption tone="dim">{i === 0 ? 'Everything in Plus unlocks.' : i === 1 ? 'We remind you the trial is ending.' : `Your plan starts. Cancel anytime before.`}</Caption>
              </View>
            </View>
          ))}
        </View>
      )}

      {products === null && !productsError && <ActivityIndicator color={color.text} style={{ paddingVertical: space.xl }} />}
      {productsError && <View style={{ marginTop: space.xl }}><Notice title="Plans unavailable" body={productsError} action={{ label: 'Try again', onPress: reload }} /></View>}
      {products && (
        <View style={{ marginTop: space.xl }}>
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
  compare: { flexDirection: 'row', marginTop: space.xxl, borderRadius: radius.lg, backgroundColor: color.surface, paddingVertical: space.lg },
  side: { flex: 1, alignItems: 'center', gap: 2 },
  compareValue: { fontFamily: font.bold, fontSize: 30, lineHeight: 36, marginTop: space.xs },
  headline: { fontFamily: font.bold, fontSize: 30, lineHeight: 36, marginTop: space.xl },
  benefit: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  benefitIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  timeline: { marginTop: space.xl, padding: space.lg, borderRadius: radius.lg, backgroundColor: color.surface },
  step: { flexDirection: 'row', gap: space.md },
  rail: { width: 26, alignItems: 'center' },
  node: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: color.raised },
  nodeOn: { backgroundColor: color.amber },
  line: { flex: 1, width: 2, backgroundColor: color.raised, marginVertical: 2 },
  status: { marginTop: space.md },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space.xl, marginTop: space.lg },
});
