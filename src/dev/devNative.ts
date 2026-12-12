/**
 * Development-only stand-in for the native module, used to exercise every Night Lock and purchase state in a browser.
 * Installed only when __DEV__, on web, and the URL carries ?fixture=…  It is never reachable in a production build.
 */
import type { Product } from '../domain/entitlement';
import type { NightRecord, SleepSample } from '../domain/history';
import type { NativeNightStatus } from '../domain/nightLock';
import type { NativeApi } from '../services/native';

type Fixture = 'scheduled' | 'active' | 'break' | 'unauthorized' | 'denied' | 'unconfigured' | 'failed';

const HOUR = 3_600_000;

const nextSeven = (now: number) => {
  const d = new Date(now);
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 7, 0).getTime();
  return t > now ? t : t + 24 * HOUR;
};

function base(f: Fixture, now: number): NativeNightStatus {
  const s: NativeNightStatus = {
    authorization: 'approved',
    selection: { apps: 9, categories: 2, domains: 0 },
    scheduledNights: 7,
    shielding: false,
    shieldedSince: null,
    activeUntil: null,
    breakUntil: null,
    breaksUsed: 0,
    lastError: null,
  };
  if (f === 'unauthorized') return { ...s, authorization: 'notDetermined', selection: { apps: 0, categories: 0, domains: 0 }, scheduledNights: 0 };
  if (f === 'denied') return { ...s, authorization: 'denied' };
  if (f === 'unconfigured') return { ...s, selection: { apps: 0, categories: 0, domains: 0 }, scheduledNights: 0 };
  if (f === 'failed') return { ...s, scheduledNights: 0, lastError: 'Night Lock could not be scheduled. Your apps are not restricted.' };
  if (f === 'active') return { ...s, shielding: true, shieldedSince: now - 2 * HOUR, activeUntil: nextSeven(now) };
  if (f === 'break') return { ...s, shielding: false, shieldedSince: now - HOUR, activeUntil: nextSeven(now), breakUntil: now + 4 * 60_000, breaksUsed: 1 };
  return s;
}

function history(now: number, nights: number): NightRecord[] {
  const out: NightRecord[] = [];
  const today = new Date(now);
  for (let i = nights; i >= 1; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i, 22, 40 + ((i * 17) % 50));
    if (i % 6 === 3) continue;
    const end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 7, 0).getTime();
    out.push({ id: String(d.getTime()), start: d.getTime(), end: i % 9 === 4 ? end - 2 * HOUR : end, endedBy: i % 9 === 4 ? 'user' : 'schedule', manual: false });
  }
  return out;
}

function sleep(now: number): SleepSample[] {
  const today = new Date(now);
  return Array.from({ length: 13 }, (_, k) => {
    const i = k + 1;
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i, 23, 20 + ((i * 11) % 40)).getTime();
    return { start, end: start + (6.5 + ((i * 7) % 15) / 10) * HOUR };
  });
}

export function installDevNative(search: string) {
  const params = new URLSearchParams(search);
  const fixture = params.get('fixture') as Fixture | null;
  if (!fixture) return;
  const now = Date.now();
  let status = base(fixture, now);
  let premium = params.get('premium') === '1';
  const log = params.get('history') === '0' ? [] : history(now, 30);
  const health = params.get('health') === '1';
  const ok = async () => ({ ...status });
  const products: Product[] = [
    { id: 'app.offswitch.premium.yearly', title: 'Yearly', displayPrice: '$39.99', price: 39.99, period: 'year', monthlyEquivalent: '$3.33', trialDays: 7, eligibleForTrial: true },
    { id: 'app.offswitch.premium.monthly', title: 'Monthly', displayPrice: '$6.99', price: 6.99, period: 'month', monthlyEquivalent: null, trialDays: null, eligibleForTrial: false },
  ];
  const entitlement = () => (premium ? { kind: 'active' as const, productId: products[0].id, expiresAt: now + 300 * 86_400_000, willRenew: true } : { kind: 'none' as const });

  const api = {
    isScreenTimeSupported: () => true,
    nightStatus: () => ({ ...status }),
    requestAuthorization: async () => ((status = { ...status, authorization: 'approved' }), 'approved' as const),
    presentAppPicker: async () => ((status = { ...status, selection: { apps: 9, categories: 2, domains: 0 } }), status.selection),
    syncSchedule: async (intervals: unknown[]) => ((status = { ...status, scheduledNights: intervals.length, lastError: null }), ok()),
    activateNow: async (until: number) => ((status = { ...status, shielding: true, shieldedSince: Date.now(), activeUntil: until }), ok()),
    startBreak: async (minutes: number, max: number) => {
      if (status.breaksUsed >= max) throw new Error('No breaks left tonight.');
      status = { ...status, shielding: false, breakUntil: Date.now() + minutes * 60_000, breaksUsed: status.breaksUsed + 1 };
      return ok();
    },
    endTonight: async () => ((status = { ...status, shielding: false, shieldedSince: null, activeUntil: null, breakUntil: null }), ok()),
    reconcile: ok,
    nightLog: () => log,
    resetAll: async () => {
      status = base('unauthorized', Date.now());
    },
    products: async () => products,
    purchase: async () => ((premium = true), { kind: 'purchased' as const }),
    restorePurchases: async () => entitlement(),
    entitlement: async () => entitlement(),
    isHealthAvailable: () => health,
    requestHealthAccess: async () => undefined,
    sleepSamples: async () => (health ? sleep(now) : []),
    playBreathHaptic: () => undefined,
    stopHaptics: () => undefined,
    addListener: () => ({ remove: () => undefined }),
  };
  (globalThis as { __OFFSWITCH_DEV_NATIVE__?: NativeApi }).__OFFSWITCH_DEV_NATIVE__ = api as unknown as NativeApi;
}
