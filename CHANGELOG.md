# Changelog

All notable changes to this project are documented in this file.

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
