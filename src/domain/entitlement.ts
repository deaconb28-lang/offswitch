export const PRODUCT_IDS = ['app.offswitch.premium.yearly', 'app.offswitch.premium.monthly'] as const;
export type ProductId = (typeof PRODUCT_IDS)[number];

/** StoreKit is the only authority. Nothing here is ever persisted or assumed. */
export type Entitlement =
  | { kind: 'loading' }
  | { kind: 'unavailable'; reason: string }
  | { kind: 'none' }
  | { kind: 'active'; productId: string; expiresAt: number | null; willRenew: boolean | null };

export type Product = {
  id: string;
  title: string;
  displayPrice: string;
  /** Numeric price in the storefront currency, used only to compare plans. */
  price: number;
  period: 'month' | 'year';
  /** Localized monthly equivalent supplied by StoreKit formatting, yearly plans only. */
  monthlyEquivalent: string | null;
  trialDays: number | null;
  eligibleForTrial: boolean;
};

export type PurchaseResult =
  | { kind: 'purchased' }
  | { kind: 'cancelled' }
  | { kind: 'pending' }
  | { kind: 'failed'; message: string };

/** Whole-percent saving of the yearly plan over twelve monthly payments, or null if it is not cheaper. */
export function yearlySaving(products: readonly Product[]): number | null {
  const y = products.find((p) => p.period === 'year');
  const m = products.find((p) => p.period === 'month');
  if (!y || !m || m.price <= 0) return null;
  const saving = Math.floor((1 - y.price / (m.price * 12)) * 100);
  return saving > 0 ? saving : null;
}

export const isPremium = (e: Entitlement) => e.kind === 'active';

export type TrialStep = { at: Date; title: string; detail: string };

const DAY = 86_400_000;

export function trialTimeline(p: Product, now: Date): TrialStep[] | null {
  if (!p.eligibleForTrial || !p.trialDays) return null;
  const end = new Date(now.getTime() + p.trialDays * DAY);
  const reminderDay = Math.max(1, p.trialDays - 2);
  return [
    { at: now, title: 'Today', detail: 'Every session, soundscape and your full history unlock.' },
    { at: new Date(now.getTime() + reminderDay * DAY), title: `Day ${reminderDay}`, detail: 'We remind you that your trial is ending.' },
    { at: end, title: `Day ${p.trialDays}`, detail: `You are charged ${p.displayPrice} per ${p.period}. Cancel any time before.` },
  ];
}
