# OffSwitch

The sleep rescue app. Not another screen-time blocker: at your rescue time (or whenever you tap **Rescue me now**) OffSwitch walks you out of the feed in three minutes (a slowing pulse, slow breaths, lights out), then keeps your chosen apps off with Apple Screen Time until morning. See `docs/POSITIONING.md`.

Expo SDK 58 · React Native 0.88 · TypeScript (strict) · Skia · Reanimated 4 · Swift (Expo Modules API).

## Run it

```bash
npm install
npm run verify        # strict typecheck + 92 tests
npm run web           # browser preview (rescues show as unavailable)
npm run prebuild      # generates ios/ with the app + 3 Screen Time extensions
npx expo run:ios --device   # needs macOS, Xcode 16+, CocoaPods, a signed device
```

Browser QA with simulated native state (development only): open `http://localhost:8081/?fixture=active` (also `scheduled`, `break`, `unauthorized`, `denied`, `unconfigured`, `failed`; add `&premium=1&health=1`). `node scripts/qa/shoot.mjs out all` renders every scenario.

## Layout

```
src/app/          expo-router routes (thin)
src/features/     tonight · reset · progress · settings · onboarding · subscription
src/domain/       pure logic: scheduling, session machine, Night Lock state, history, entitlement
src/services/     native bridge, persistence, audio, notifications
src/state/        one provider per domain (app, night, purchases, health, reminders)
src/design/       tokens, type, components, kit, Skia art (ring, sky, hills, charts)
modules/off-switch-native/   Swift: NightShared, NightEngine, AppPicker, Purchases, HealthSleep, BreathHaptics
targets/          ActivityMonitor · ShieldConfiguration · ShieldAction (share NightShared.swift via symlink)
scripts/          sound synthesis, icon rendering, browser QA
```

See `ENGINEERING_LOG.md` for decisions and verification, and `RELEASE.md` for what still needs a Mac, a device and an Apple Developer account.
