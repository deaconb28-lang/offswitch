import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { trialTimeline, yearlySaving, type Product } from '../../domain/entitlement';
import { formatDate } from '../../domain/time';
import { Button, Notice } from '../../design/components';
import { Icon, type IconName } from '../../design/Icon';
import { color, glow, radius, space } from '../../design/tokens';
import { Accent, Body, Caption, Display, Eyebrow, Heading } from '../../design/Type';
import { PRIVACY_URL, TERMS_URL } from '../../config';
import { usePurchases } from '../../state/purchases';

type Buy = { kind: 'idle' } | { kind: 'buying' } | { kind: 'pending' } | { kind: 'failed'; message: string } | { kind: 'restoring' } | { kind: 'restoreEmpty' };

const BADGES: { icon: IconName; label: string }[] = [
  { icon: 'breath', label: 'Every reset' },
  { icon: 'heart', label: 'Breath haptics' },
  { icon: 'sound', label: 'Soundscapes' },
];
const INCLUDED = ['All breathing practices and the body scan', 'Four soundscapes with a sleep timer', '30-day trends and full history'];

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
        <Display>You have{'\n'}<Accent>OffSwitch Plus</Accent></Display>
        <Body tone="dim" style={{ marginTop: space.md }}>Every practice, soundscape and trend is unlocked. Sleep well.</Body>
        <View style={{ marginTop: space.xxl }}><Button label="Done" onPress={onDone} /></View>
      </View>
    );
  }

  const product = products?.find((p) => p.id === selected) ?? null;
  const timeline = product ? trialTimeline(product, new Date()) : null;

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
      <Eyebrow tone="amber" align="center">Sleep better tonight</Eyebrow>
      <Display align="center" style={{ marginTop: space.sm }}>Reclaim your rest.</Display>
      <Body tone="dim" align="center" style={{ marginTop: space.xs }}>Wind down, lock the feeds, fall asleep.</Body>

      <View style={styles.badges}>
        {BADGES.map((b) => (
          <View key={b.label} style={styles.badgeItem}>
            <View style={styles.badge}><Icon name={b.icon} size={24} color={color.amber} /></View>
            <Caption tone="dim" align="center" style={{ marginTop: space.sm }}><Accent>✓</Accent> {b.label}</Caption>
          </View>
        ))}
      </View>
      {timeline && (
        <View style={styles.timeline} accessible accessibilityLabel={timeline.map((t) => `${t.title}: ${t.detail}`).join('. ')}>
          {timeline.map((t, i) => (
            <View key={t.title} style={styles.step}>
              <View style={styles.rail}>
                <View style={[styles.dot, i === 0 && styles.dotOn]} />
                {i < timeline.length - 1 && <View style={styles.line} />}
              </View>
              <View style={{ flex: 1, paddingBottom: i < timeline.length - 1 ? space.lg : 0 }}>
                <Heading>{t.title}{i > 0 ? <Caption tone="faint">  ·  {formatDate(t.at)}</Caption> : null}</Heading>
                <Caption tone="dim" style={{ marginTop: 2 }}>{t.detail}</Caption>
              </View>
            </View>
          ))}
        </View>
      )}

      <View style={{ marginTop: space.xl, gap: space.lg }}>
        {products === null && !productsError && <ActivityIndicator color={color.amber} style={{ paddingVertical: space.xl }} />}
        {productsError && <Notice title="Plans unavailable" body={productsError} action={{ label: 'Try again', onPress: reload }} />}
        {products?.map((p) => <Plan key={p.id} p={p} on={p.id === selected} saving={p.period === 'year' ? yearlySaving(products) : null} onPress={() => setSelected(p.id)} />)}
        <Caption tone="faint" align="center" style={{ marginTop: space.xs }}>Night Lock and Slow Exhale are always free.</Caption>
      </View>

      {buy.kind === 'pending' && <Caption tone="dim" style={styles.status}>Waiting for approval. OffSwitch Plus unlocks as soon as the purchase is approved.</Caption>}
      {buy.kind === 'failed' && <Caption tone="danger" style={styles.status}>{buy.message}</Caption>}
      {buy.kind === 'restoreEmpty' && <Caption tone="dim" style={styles.status}>No active subscription was found for this Apple Account.</Caption>}

      <View style={{ marginTop: space.xl, gap: space.xs }}>
        <Button
          label={product?.eligibleForTrial && product.trialDays ? `Start ${product.trialDays}-day free trial` : product ? `Subscribe · ${product.displayPrice}/${product.period}` : 'Subscribe'}
          onPress={() => void onBuy()}
          disabled={!product || buy.kind === 'restoring'}
          busy={buy.kind === 'buying'}
        />
        {dismissLabel && <Button variant="subtle" label={dismissLabel} onPress={onDone} />}
      </View>

      {product && (
        <Caption tone="faint" align="center" style={{ marginTop: space.md }}>
          {product.eligibleForTrial && product.trialDays
            ? `Free for ${product.trialDays} days, then ${product.displayPrice} per ${product.period}.`
            : `${product.displayPrice} per ${product.period}.`}{' '}
          Renews automatically. Cancel anytime in Settings at least 24 hours before renewal.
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

function Plan({ p, on, saving, onPress }: { p: Product; on: boolean; saving: number | null; onPress: () => void }) {
  const label = p.period === 'year' ? 'Yearly' : 'Monthly';
  const yearly = p.period === 'year';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`${label}, ${p.displayPrice} per ${p.period}${p.eligibleForTrial && p.trialDays ? `, ${p.trialDays}-day free trial` : ''}`}
      style={[styles.plan, on && styles.planOn]}
    >
      {yearly && <View style={styles.tag}><Caption style={styles.tagText}>{saving ? `BEST VALUE · SAVE ${saving}%` : 'BEST VALUE'}</Caption></View>}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Body tone="dim">{label}</Body>
          <Body style={styles.price}>
            {p.displayPrice}
            <Caption tone="dim"> / {p.period}</Caption>
            {p.monthlyEquivalent ? <Caption tone="amber">  ({p.monthlyEquivalent}/mo)</Caption> : null}
          </Body>
        </View>
        <View style={[styles.radio, on && styles.radioOn]}>{on && <Icon name="check" size={13} color={color.amberInk} weight={2.6} />}</View>
      </View>
      {p.eligibleForTrial && p.trialDays ? <View style={styles.trial}><Caption tone="amber">{p.trialDays}-day free trial</Caption></View> : null}
      {yearly && (
        <View style={{ marginTop: space.md, gap: 4 }}>
          {INCLUDED.map((t) => (
            <Caption key={t} tone="dim"><Accent>•</Accent>  {t}</Caption>
          ))}
        </View>
      )}
    </Pressable>
  );
}

const LinkText = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="link" hitSlop={8}>
    <Caption tone="dim" style={{ textDecorationLine: 'underline' }}>{label}</Caption>
  </Pressable>
);

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', justifyContent: 'space-around', marginTop: space.xl },
  badgeItem: { alignItems: 'center', flex: 1 },
  badge: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface, borderWidth: 1, borderColor: color.glowBorder, ...glow(12, 0.35) },
  timeline: { marginTop: space.xl, padding: space.lg, borderRadius: radius.md, backgroundColor: color.surface },
  step: { flexDirection: 'row', gap: space.md },
  rail: { width: 14, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6, borderWidth: 1.5, borderColor: color.amber },
  dotOn: { backgroundColor: color.amber },
  line: { flex: 1, width: 1.5, backgroundColor: color.hairlineStrong, marginTop: 4 },
  plan: { padding: space.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: color.hairlineStrong, backgroundColor: color.surface },
  planOn: { borderColor: color.amber, borderWidth: 1.5, ...glow(16, 0.35) },
  price: { fontSize: 26, lineHeight: 32, fontWeight: '600', marginTop: 2, fontVariant: ['tabular-nums'] },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: color.hairlineStrong, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: color.amber, borderColor: color.amber },
  trial: { alignSelf: 'flex-start', marginTop: space.sm, paddingHorizontal: space.sm, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: color.amberWash },
  tag: { position: 'absolute', top: -11, right: space.lg, paddingHorizontal: space.sm, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: color.amber },
  tagText: { color: color.amberInk, fontWeight: '700', fontSize: 11, letterSpacing: 0.4 },
  status: { marginTop: space.md },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space.xl, marginTop: space.lg },
});
