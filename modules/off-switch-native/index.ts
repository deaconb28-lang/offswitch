import { NativeModule, requireOptionalNativeModule } from 'expo';
import type { Authorization, NativeNightStatus } from '../../src/domain/nightLock';
import type { NightRecord, SleepSample } from '../../src/domain/history';
import type { Product, PurchaseResult } from '../../src/domain/entitlement';
import type { WeeklyInterval } from '../../src/domain/scheduling';

export type NativeEntitlement =
  | { kind: 'none' }
  | { kind: 'active'; productId: string; expiresAt: number | null; willRenew: boolean | null };

type Events = {
  onEntitlementChange: (e: NativeEntitlement) => void;
  onNightStatusChange: (s: NativeNightStatus) => void;
};

declare class OffSwitchNativeModule extends NativeModule<Events> {
  /** False below iOS 16 or on hardware without Screen Time. */
  isScreenTimeSupported(): boolean;
  nightStatus(): NativeNightStatus;
  requestAuthorization(): Promise<Authorization>;
  /** Presents Apple's FamilyActivityPicker. Resolves with the saved selection, or the previous one if cancelled. */
  presentAppPicker(): Promise<NativeNightStatus['selection']>;
  /** Replaces all repeating night activities. Fails open: on error every shield is cleared. */
  syncSchedule(intervals: WeeklyInterval[]): Promise<NativeNightStatus>;
  activateNow(untilMs: number): Promise<NativeNightStatus>;
  startBreak(minutes: number, maxBreaks: number): Promise<NativeNightStatus>;
  endTonight(): Promise<NativeNightStatus>;
  /** Re-applies or releases shields if an extension callback was missed (app launch, foreground). */
  reconcile(): Promise<NativeNightStatus>;
  nightLog(): NightRecord[];
  resetAll(): Promise<void>;

  products(ids: readonly string[]): Promise<Product[]>;
  purchase(productId: string): Promise<PurchaseResult>;
  restorePurchases(): Promise<NativeEntitlement>;
  entitlement(): Promise<NativeEntitlement>;

  isHealthAvailable(): boolean;
  requestHealthAccess(): Promise<void>;
  sleepSamples(sinceMs: number): Promise<SleepSample[]>;

  playBreathHaptic(kind: 'in' | 'out' | 'hold', seconds: number): void;
  stopHaptics(): void;
}

/** Null where the native module is not compiled in (web, Expo Go). Callers must treat that as unavailable. */
export default requireOptionalNativeModule<OffSwitchNativeModule>('OffSwitchNative');
