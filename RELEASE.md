# Release readiness

**Status: not ready for App Store submission.** The JavaScript app, domain logic and native source are complete and tested in this environment, but the gates below require a Mac, a physical iPhone and Apple Developer account access.

## Account-level prerequisites
1. Apple Developer Program membership; set `ios.appleTeamId` in `app.config.ts`.
2. Request the **Family Controls (Distribution)** entitlement from Apple for the app *and* all three extensions (development works without approval; TestFlight/App Store do not).
3. Register the bundle IDs `app.offswitch.ios` (+ `.ActivityMonitor`, `.ShieldConfiguration`, `.ShieldAction` as generated) and App Group `group.app.offswitch.ios`; enable HealthKit on the app ID. Change `BUNDLE_ID` in `app.config.ts` and `appGroup` in `NightShared.swift` together if you use different IDs (a test enforces they match).
4. App Store Connect: create subscription group "OffSwitch Plus" with `app.offswitch.premium.yearly` (7-day free trial) and `app.offswitch.premium.monthly`; agreements, tax and banking.
5. Host a privacy policy and support address; update `src/config.ts` (`PRIVACY_URL`, `SUPPORT_EMAIL`).
6. App Privacy label: no data collected; no tracking. Health data is read on device only.

## Device verification still required
- [ ] `npm run prebuild && cd ios && pod install`, build all four targets in Xcode 16+; confirm symlinked `NightShared.swift` compiles in each extension.
- [ ] Screen Time: authorization, picker, scheduled shield at bedtime, automatic release at wake, overnight + weekday schedules, early "Lock now", 5-minute break from the shield and from the app (re-locks with app closed), "End tonight", permission revoked in Settings, device restart, time-zone change and DST.
- [ ] Fail-open: force a schedule error and confirm no shields remain and the error appears.
- [ ] StoreKit: attach `OffSwitch.storekit` to the scheme for local tests; then sandbox purchase, cancel, Ask to Buy (pending), restore, expiry, trial eligibility.
- [ ] HealthKit: grant/deny, overlapping Watch + iPhone samples.
- [ ] Session: haptics on chest, soundscape playback with screen locked, phone call interruption pauses, brightness restored after background/exit, VoiceOver announcements, Reduce Motion.
- [ ] Release archive and TestFlight build.
