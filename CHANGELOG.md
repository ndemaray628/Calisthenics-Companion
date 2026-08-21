# Changelog

All notable changes to this project are documented in this file.

## [1.3.0] - 2026-08-14

### Changed
- Session tab's bodyweight is now tap-to-edit (type a value directly) and its
  +/− steppers now move in 0.5 lb increments (was 0.2 lb).

### Added
- The 1RM Calculator now has its own bodyweight field, independent from the
  Session tab's weigh-in, used for the Dip and Close Chinup rows so you can
  test hypothetical numbers without touching your logged bodyweight.

## [1.2.0] - 2026-08-14

### Changed
- **Session tab redesigned around a swipeable card stack**: swipe the current
  set's card left to mark it complete (revealing the next set's card
  underneath as you drag, with a fling-off animation), or right to go back a
  set. Replaces the old rest-timer countdown UI.
- **1RM Calculator rebuilt**: one row per lift (Dip / Close Chinup / Squat)
  showing the current 1RM, with weight and reps fields that compute the
  estimate live, plus a "Set as 1RM" button to apply it directly to that
  lift's working max. Calculator tab icon updated to a fuller 12-key layout.
- Setup's "Next attempt" now reads "Next attempt: X" (colon added).

### Removed
- **Rest timer removed entirely** — no more Pause/Resume/Reset, countdown
  clock, or persistent Android notification (ongoing or alarm-sound). The
  native notification plugin, its Android permissions, and the
  `@capacitor/local-notifications` dependency have all been removed.
- **Block tab removed** — the weekly wave schedule/preview is no longer a
  separate tab (Session, Calculator, Setup remain).

## [1.1.0] - 2026-08-14

### Added
- **1RM Calculator tab** — new bottom-nav tab (calculator icon) with sections for
  Chin-ups, Dips, and Squats. Chin-ups/Dips estimate 1RM from bodyweight + added
  weight; Squats from barbell weight. Both use the Epley formula:
  `weight × (1 + reps / 30)`.

### Changed
- **Rest-complete alert now uses the phone's actual system alarm sound** (the
  same one the native Clock/Timer app uses) played over the alarm audio
  stream, instead of a generic/silent notification sound.
- Setup label "5RM — last hit" renamed to "5RM PRs".

### Removed
- In-app synthesized beep on rest completion (superseded by the native alarm
  sound above; vibration is unchanged).
- "Notification sound" picker button in Setup (superseded by the native alarm
  sound being correct out of the box).

## [1.0.0] - 2026-08-13

Initial release. Vite + React workout tracker for a streetlifting (dip / close
chin-up / squat) program, packaged as an Android app with Capacitor.

### Added
- Session, Block, and Setup tabs: live set queue, rest timer, weekly
  percentage-based wave programming, editable maxes/rep schemes/rest times.
- Rest timer with Pause/Resume/Reset, backed by a persistent Android
  notification with a live native countdown (chronometer) and pause/reset
  actions, reliable even while the app is backgrounded.
- Local persistence (all settings and progress survive closing the app).
