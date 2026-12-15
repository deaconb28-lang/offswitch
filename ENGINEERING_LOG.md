# Engineering log

## Starting point
The repository was empty (no commits, no code). None of the files named in the brief existed, so OffSwitch was built from scratch on the current stable Expo SDK (58). No Mac, iOS simulator or iPhone was reachable from the build environment; everything below marked *verified* was executed here, and everything else is listed in `RELEASE.md`.

## Architecture decisions
- **Pure domain layer** (`src/domain`): scheduling (nights belong to the evening they start; after-midnight bedtimes handled), weekly DeviceActivity intervals, reminder triggers, the session state machine, Night Lock derivation, history/streaks, entitlement and onboarding. No React, no I/O.
- **Discriminated unions** for Night Lock (`unavailable | unauthorized | unconfigured | failed | off | scheduled | activating | active | overridden`), sessions (`idle | preparing | running | paused | completing | completed | interrupted`), entitlement and purchase results.
- **Authorities**: native Screen Time status is the only truth for restrictions and is never persisted in JS; StoreKit is the only truth for entitlement; recorded sleep comes only from HealthKit and is never estimated.
- **One session clock**: `startedAt/pausedMs/pausedAt` drive both the UI-thread ring (pure `orbLevel` worklet in a frame callback) and the 200 ms JS ticker for text. Pausing/backgrounding cannot desynchronize them.
- **Native safety**: `NightShared.swift` is the single source for app and extensions (symlinked into each target). Schedule registration fails open (all shields cleared, error surfaced). Manual activation fails closed (nothing shielded if its release can't be scheduled). Every shield has a registered end. "End tonight" always works. Breaks re-lock via a DeviceActivity warning callback so they work with the app closed. `reconcile()` on launch/foreground repairs missed callbacks and revoked permission.
- **No backend, no Redux, no auth.** Local AsyncStorage with a validating parser; unreadable data is preserved and the user is told.
- Original assets only: soundscapes are synthesized deterministically (`scripts/synthesize-sounds.mjs`), artwork is procedural Skia, icon is rendered from the OffSwitch mark (`scripts/render-icons.mjs`).

## Design iterations
1. Editorial serif on near-black: rejected as generic.
2. Owner's navy/amber mockups with glows, gradients and glass: rejected as AI-looking.
3. Jomo/Life Reset structure dressed in the same glow layer: rejected for the same reason.
4. Current, built with the frontend-design skill and checked with the design-critique skill. The signature is an illuminated wall rocker switch on a plaster plate: flipping it down switches the phone off; its amber locator light glows only when off, as real locator switches do. Times are set in DM Mono (alarm clock); everything else is the native iOS system font. Warm unlit-room black, plaster text, amber only for the locator light, tonight's times and selections. No gradients (except the switch's material shading), glows, chips, glass or background art. Native tab bar, grouped rows, flat buttons. All text passes WCAG AA (faintest token 4.63:1 on cards).

Copy stays honest: no heartbeat sensing (haptics are real), no app logos (Screen Time hides app identity), no irreversible lock (flipping the switch up always ends tonight), savings % computed from real StoreKit prices.

## Defects found by executed QA and fixed
- Per-step breathing countdown froze within a step (cue state only updated on step change).
- Accessible prop leaking to DOM; nested buttons in the Night Lock card (a11y defect).
- Skia web canvas crashed on array styles.
- Dial hour labels collided with the center text on small dials; monospace clock colon spacing.
- Caption and label text failed WCAG AA (3.2:1); segmented control under the touch-target minimum.
- Onboarding "unavailable" state after relaunch confirmed correct (no native module in browser).
- `aps-environment` entitlement removed (local notifications only).
- Overlapping HealthKit samples from two sources would double-count sleep → interval union.

## Design audit (Hatch-informed night system)
- One ground everywhere: `Screen` renders on `Night` (dusk gradient, star depth, grain); shared `Panel` (radius 28) replaces ad-hoc cards.
- Nights: prose summary and a five-row totals table replaced by an art hero ("5 of 7 nights kept"), four stat tiles, the chart in a panel with a real legend, milestone badges with an earned count; the empty state shows when the first night starts.
- Sound: full-bleed art with the controls anchored low; fixed a visible seam where the art met the ground; timer chips 44pt and labelled "15 min … Off".
- Reset: program capsules with duration chips, soundscape art tiles (two-line details, no truncation).
- Routine editor: night toggles 40pt plus hit slop, cream selection instead of seven amber discs.
- Help: answers in panels with an intro line. Paywall: comparison card clears the close button.
- `expo lint` could not run in this container: its first-run ESLint setup needs a blocked host.

## Strip-down pass (about 70% less on screen)
- Tonight: one full-bleed scene, the countdown, one button and one quiet link. The three routine panels are gone (the times live in the sub-line and the Routine editor). Mornings lead with last night's phone-off time.
- Reset: duration and name only; no subtitles, details or play icons. Sound tiles show the name only.
- Nights: hero plus chart. The stat tiles are folded into the hero line; six milestone rows become one "Next" line.
- Settings: about 20 rows, 7 headers and 3 footers down to 12 rows in 4 untitled groups. The reminder toggle lives only in the Routine editor; the lock status shows only when something needs fixing.
- Paywall: headline, one personal line, three ticks, plans, button and legal. Removed the trial timeline, which promised a trial-ending reminder that the app never sent.
- Onboarding: prompt subtitles, eyebrow labels, the night presets and two of five time choices removed. The plan step is three times, and Screen Time is two lines.
- Deleted the now-unused RoutineCapsule and settings labels.

## Rescue repositioning and jet-black redesign
- Positioning (`docs/POSITIONING.md`): OffSwitch is a sleep rescue app, not a blocker. User-facing "Night Lock" is now "Rescue" everywhere, including native errors and the shield ("You've been rescued.").
- New Rescue program (Plus): three phases on the one session clock: slow (48 s, haptic pulse 90 → 60/min, not measured from the body), breathe (70 s), lights out (60 s, spoken prompts if voice is on, screen fades to black). On completion it calls `lockNow`, which the user asked for by starting the rescue. Pure helpers `rescuePhaseAt` and `pulseIntervalMs` are tested.
- Tonight leads with "Rescue me now"; the morning shows a receipt ("Rescued at 10:57 PM, 8h 3m").
- Onboarding follows the user's brief: hook → strict-parent reframe → trap window → rescue window → morning tax → 4-second hold demo → permissions → apps → plan → paywall. Projections come only from the user's own answers. Claims we cannot back (REM, melatonin, slowing your pulse, "10+ hours", a Lock Screen widget, trial reminders) were left out.
- Paywall: weekly hours from the user's answer, the yearly price per night computed from the store price and rounded up, Plus benefits that match the premium flags, and a timeline with no reminder promise. StoreKit config: yearly 3-day trial, monthly $7.99.
- Design system: jet black, white type, soft red (the trap) and blue (the rescue) washes drifting through inverted monochrome smoke photography (Higgsfield, black/white), `Glass` surfaces (iOS 26 Liquid Glass through `expo-glass-effect`, otherwise an `expo-blur` material), a floating glass tab bar, d3motion-pro spring presets, and Bricolage Grotesque, Plus Jakarta Sans and Martian Mono.
- Installed the d3motion-pro skill (downloaded from its author's site and read in full) at `.claude/skills/d3motion-pro`.
- Fixed on the way: on web, glass overlays painted above bare SVG icons (positioned layers), so icons inside glass are wrapped.

## Verification actually executed
- `npm install` reproducible from `package-lock.json`; versions resolved by `expo install` against SDK 58's bundled map.
- `tsc --noEmit` strict: clean.
- Jest: 92 tests passing (scheduling incl. both 2026 DST transitions, session machine, Night Lock derivation, history/streaks/sleep union, onboarding, entitlement, Tonight view model, persistence/reducer, cross-language native contracts).
- `expo prebuild -p ios --no-install`: succeeds; generates the app target with Family Controls, HealthKit and App Group entitlements, plus three app-extension targets with their own Family Controls + App Group entitlements.
- Browser QA (Chromium via Playwright, iPhone 15 Pro and SE sizes): every tab, session (prepare/inhale/exhale/body scan), soundscape, paywall, settings, routine editor, help, all Night Lock states, and a full onboarding journey by real taps including relaunch persistence. Screens in `docs/qa/`.

## Not verified here (needs macOS / device)
Swift compilation, CocoaPods install, simulator launch, Screen Time blocking and automatic release on a device, StoreKit sandbox purchases, HealthKit reads, haptics, audio interruptions and brightness restore. See `RELEASE.md`.
