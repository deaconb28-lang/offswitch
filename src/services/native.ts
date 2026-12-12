import { Platform } from 'react-native';
import Native from '../../modules/off-switch-native';

export type NativeApi = NonNullable<typeof Native>;

export const UNAVAILABLE_REASON =
  Platform.OS === 'ios'
    ? 'This build does not include the OffSwitch Screen Time module. Install a development build to use Night Lock.'
    : 'Night Lock uses Apple Screen Time, so it runs only on iPhone.';

/** The native module, or a development-only stand-in installed for browser QA. Null means unavailable. */
export function nativeApi(): NativeApi | null {
  if (__DEV__) {
    const dev = (globalThis as { __OFFSWITCH_DEV_NATIVE__?: NativeApi }).__OFFSWITCH_DEV_NATIVE__;
    if (dev) return dev;
  }
  return Native;
}

export function describeError(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  return typeof e === 'string' ? e : 'Something went wrong.';
}
