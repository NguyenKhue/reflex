# ClamTone v7 — what the plans cover

Which plan checks which feature of ClamTone v7 (frame ids from `docs/v7/V7-HANDOFF.md` in the app repo), and what is
deliberately left out. Run the whole set with `reflex run plans/clamtone/ --serial <device>`; on a phone without the
ClamTone widgets on its home screen add `--skip widgets_home`. `checkin_20min` waits 20 minutes: run it on its own
(`--match checkin`) and leave it out of the everyday run with `--skip checkin`; `reminder_unwind` waits 3–17 minutes for
the alarm (`--skip checkin,reminder`).
`plans/clamtone_seeded/` holds the plans that need data a run cannot make through the app (SL-03 needs a night that
ended this morning): run each right after its seed script, as the plan says.

## Covered

| Area | Feature | Plan | What it checks |
|---|---|---|---|
| First run | Onboarding with the quick measure (ON-01…05, SM-Q1/Q2) | `first_run_measure` | every step to Listen, a tone saved |
| First run | Onboarding without measuring, default sound (ON-05b), guide skipped (GE-00) | `first_run_skip` | lands on Listen with "Find your tone" |
| First run | First finished session → reminders prompt (NT-01), custom timer | `first_run_prime` | a 5-min timer runs out, "FIRST SESSION" prompt, Later closes it with no permission dialog |
| Guide | Guide GE-01…04 from Help | `guide_replay` | the four steps and their end |
| Listen | Four tabs | `tabs_tour` | each tab opens |
| Listen | Mini player (ST-01b) | `mini_player` | shows on another tab, opens the player, pause |
| Listen | Save a mix, Sleep's Sound picker, RECENT, swipe to delete; the free limit of three | `mix_limit_delete` | under the limit: saved → picked in Sleep → one night → in RECENT → Delete removes it and Sleep no longer names it; at the limit: "Save more with Premium" opens Premium, swipe → Cancel keeps the mix |
| Player | Player, Mixer, timer sheet | `player_tour` | each opens and closes |
| Player | Turn-off timer (ST-02) | `timer_set` | 30 min becomes "TIMER · 29:xx LEFT"; Turn off removes it |
| Player | Mixer: locked 3rd layer, save sheet, default-mix switch | `mixer_save` | layer 3 opens Premium; the switch toggles; Cancel saves nothing |
| Player | Check-in after 20 min of unbroken playback (HM-02b) | `checkin_20min` | the card shows once at 20 min, Better closes it, the sound keeps playing |
| Packs | Packs list, free pack, previews | `pack_preview` | a 30-s preview plays and stops |
| Packs | Filters (All / Nature / Focus) | `premium_gates` | Nature hides the noise pack, Focus shows only it |
| Packs | Unlock a Premium pack for a day with an ad (SP-02, AD-01…03) | `pack_ad_unlock` | offer sheet → Google's test rewarded video → "… is yours for a day" → Listen now plays the five layers → the pack shows "Play the whole pack"; when already unlocked, the leg checks that state |
| Premium | Entry points on the free plan (PW-01) | `premium_gates`, `premium_from_you`, `mixer_save`, `mix_limit_delete` | pack, PDF export, Measure again, Add another profile, Mixer layer, mix limit, You: each with its own title, Close returns |
| Premium | Restore purchases (PW-01 → PW-02b) | `premium_restore` | Restore answers: a debug build without a store key shows "The purchase did not finish … You have not been charged" (with a store: "No earlier purchase was found"); Back returns to You. Nothing is bought |
| Measure | Full measure from You (SM-01…05) | `measure_from_you` | tone saved, profile updated |
| Profile | Sound profile page | `premium_gates` | "Listen to this profile" plays and stops |
| Sleep | Sleep tab, a night, hold to unlock (SL-01/02) | `sleep_session` | starts, 2-s hold unlocks, stops |
| Sleep | Smart Fade-out (Premium row) | `sleep_smart_fade` | on the free plan it opens Premium "Smart Fade-out / that fades as you fall asleep"; Close returns |
| Sleep | Morning summary (SL-03): opens by itself, the night's numbers, an answer → Save to journal → How is today; once per night | `sleep_morning` in `plans/clamtone_seeded/` | run after `seed_morning_night.sh` (puts one ended night in the debug app's database, no clock change; 04:00–14:59 only). Not in the everyday suite |
| Journal | How is today, 30-day report (JR-02/03) | `journal_log` | an entry saved, the report opens |
| You | Pages: Safe listening, Notifications, Help (Widgets: `widgets_add`, Android) | `you_pages` | each opens and returns |
| You | Check headphones when starting, Reduce motion, High contrast | `you_settings` | switches change; with the check on, Play without headphones asks first and Cancel plays nothing |
| You | Default volume, Default sleep timer, Fade in, Larger text (ST-01 SOUND, DISPLAY) | `you_defaults` | each picker's value stays after leaving; the timer sheet starts on the default sleep timer; Fade in toggles; text size 115 % then Follow the system |
| You | Safe listening (YU-02), Notifications (NT-02) | `safety_notifications` | volume warning and weekly summary stay changed after leaving; Quiet hours sheet |
| You | Time to unwind reminder at its time (NT-02, N2) | `reminder_unwind` | the time dial sets it 3–7 min ahead of the device clock; N2 "Time to unwind" shows in the shade at that time (the alarm is inexact, up to 10 min late); Play now starts the sound (the now-playing notification's Stop shows), Stop ends it; the teardown turns the reminder off |
| You | Language | `language_switch` | Vietnamese, then back to the system language |
| You | Delete account, Export my data | `you_data` | "Delete everything?" opens and Keep it closes it (never Delete for good); Export opens the share sheet "Save your data", Back closes it without sharing |
| You | Delete for good (YO-01) | `you_delete_everything` | starts fresh, turns Weekly summary on, deletes for good; expects ON-01 and, after onboarding again, Weekly summary off. Passes on the emulator with the fix below (`khue_develop`, not yet on the M21); its teardown re-onboards so the plans after it run |
| Widgets | Add from Widgets and shortcuts (WG-03) | `widgets_add` | each Add opens the launcher's pin dialog (Pixel "Add to home screen", Samsung "Thêm vào màn hình Chờ?") or the by-hand sheet; backed out, nothing added |
| Widgets | Quick play, Now listening, Bedtime, 7-day journal (W1–W4) | `widgets_home` | Play from the widget, LISTENING and minutes left, +15 changes them, Pause, FADES OUT, Today opens How is today |
| Tile | Quick Settings tile (T1) | `widgets_home` | off → on → off, its state is the tile's own |
| Notification | Playback notification (N1) | `widgets_home` | "… fades out at …" while playing |

## Not covered on a device, and why

| Feature | Why not | What checks it instead |
|---|---|---|
| HM-01c offline state | not reachable on a device today: it shows when the saved-mix store fails to load, and that store is the local database (`ListenViewModel.observeMixes`), so turning the network off does not show it | `ListenViewModelTest.retry_after_a_failed_load_shows_the_library_once_it_arrives` (47 tests) — passed |
| N3–N6 reminders at their time | N3 skips a day with a journal entry and the one-a-day cap defers it behind other reminders; N4 is due 30 days after a measurement, N5 on Sunday 19:00 (N2 is on a device: `reminder_unwind`) | `core:notifications` tests (58: policy, coordinator, Android scheduler, receivers) — passed |
| Buying, Continue on Premium, a restore that finds a purchase | a plan never buys; restoring is covered only up to "nothing to restore" / store not available | every entry point's title and Close |
| `widgets_home` on a Samsung launcher | the plan finds each widget by the name the Pixel launcher puts in the tree; One UI exposes it differently ("Phát nhanh. Chạm hai lần và kéo để di chuyển.") and the plan's page swipe found nothing | by hand on the M21 (2026-12-16, `khue_develop` dcd9d18): the four widgets pinned from You › Widgets, Quick play plays (`PLAY_LAST` starts the service, Now listening shows "CÒN 44 PHÚT · Tắt dần lúc …"), Now listening's Pause pauses both players with no wrong-thread error, both widgets go back to Play |
| iOS: widgets, Quick Settings tile, reminder alarm, Export my data, the rewarded ad | the `system_*` tools are Android-only, and widgets / the tile are Android features | `widgets_*`, `reminder_unwind`, `you_data`, `pack_ad_unlock` stay `platforms: [android]` |

## Found by these plans

- **Widgets lagged behind playback on the M21** (One UI, measured 2026-12-16): the widget kept showing Play 35 s to
  over 75 s after Quick play started the sound, because Glance redraws only when its `SessionWorker` runs and One UI's
  JobScheduler held that job back; a tap meanwhile played again instead of pausing. Fixed on `khue_develop`
  (`WidgetSync` pushes `GlanceAppWidget.compose` views to `AppWidgetManager` at once): ~10 s to Pause including the cold
  start, ~5 s back to Play.
- **A MEDIA_BUTTON pauses widget playback right after it starts on the M21** (seen once in `widgets_home`, 23:41:21):
  `PLAY_LAST` started the service, and one second later system_server sent `MEDIA_BUTTON` to media3's session service
  and the sound stopped, so the widgets never showed LISTENING (step 7; 2 runs of 2 after the redraw fix). What is
  known: no Bluetooth device was connected; the intent is media3's own media-button `PendingIntent`
  (`androidx://media3.session/`), `ClamPlaybackService.onStartCommand` hands it to `super`, the session's player is the
  silent `leader` the engine follows, so a play/pause toggle stops the whole mix; media3 then asks for audio focus.
  Not known: who sends it (system_server only relays it). In those runs the plan had first tapped a stale Pause on Now
  listening, which cold-started the process 9 s before; by hand (no stale Pause first) Play was never undone.
  Reproduced by hand (23:44): with the widgets left showing Pause by a process that died while playing, tap Pause on
  Now listening (a `PauseAction` broadcast cold-starts the process), wait 9 s, tap Play on Quick play: the same
  `MEDIA_BUTTON` PendingIntent (`0x8c5f9cf`) arrives 0.7 s after `PLAY_LAST`; that time 2 players kept playing (3
  before: the silent leader looks paused). The engine sends no media key itself (`AudioEngine.android.kt`), so the
  sender is outside the app, most likely One UI's media controls reacting to the new session.
- **Widgets kept showing Pause after the process died while playing** (M21): `WidgetSync` dropped the snapshot's first
  value, so a restarted process never put them back. Fixed on `khue_develop` (the first value is pushed too).
- `widgets_home` on the M21 (One UI) needed reflex and plan work, none of it an app bug: `within` takes One UI's
  "<name>. <hint>" labels and keeps only outermost containers (the Vietnamese Now listening widget is named like its
  header); `system_scroll_to_text` comes back the other way (One UI's Home returns to the last page); the plan swipes
  to Bedtime on another page, skips the tile when Android 12 left it out of the tray, and closes the app-open TEST ad
  by its "Continue to app". Passes 2/2 on the M21 (2026-12-17).

- **Delete for good did not start over at the welcome** (`you_delete_everything`, both devices, 2026-12-16 on
  `develop` 8d14f98): the M21 landed on the guide (GE-00), the emulator on ON-05b "Starting point" with its preview
  playing. Two causes. (1) When onboarding finished in this process, erasing the settings sets the guide back to "not
  offered", the root swaps NavDisplay for GE-00, and that clears `SettingsViewModel`: the delete coroutine was cancelled
  before `restartOnboarding()`. (2) `OnboardingRoute` takes its ViewModel with `metroViewModel()` outside NavDisplay, so
  after a restart it got the old instance back, still on its last step. `SettingsViewModelTest` passed because the
  ViewModel was never cleared in it. Fixed on `khue_develop`: the delete runs `NonCancellable`, and the onboarding
  ViewModel is keyed by the restart count; new test
  `delete_finishes_and_starts_over_even_when_the_screen_goes_away_midway`.
- The AdMob native validator (debug builds) popped over the headphone question on the M21 and hid Cancel; `you_settings`
  now closes it inside the leg, and its teardown turns the switches back off when the run did not pass (a failed run
  had left the headphone check on, and the next run expected it off).
- reflex missed a reminder that was already in the M21's shade: a `uiautomator dump` that never returned blocked the run
  (adb is synchronous). Fixed in reflex (a 20-s limit per dump); and One UI shows a notification's actions only once it
  is expanded (`system_expand_notification`).
- Plans that start with `launch: fresh` (`first_run_*`, `measure_from_you`) clear the journal and saved mixes, so
  every plan that needs data makes it first (`premium_gates` logs today before opening the report;
  `mix_limit_delete` saves its own mix).
- Plans share the device's data, so a plan must accept what another left: `pack_ad_unlock` unlocks the Premium pack
  for a day, so `premium_gates` checks "Play the whole pack" instead of the Premium button when it is open; the
  free-plan mix limit can be reached by earlier plans, so `mix_limit_delete` reads the limit line before the
  keyboard can cover it (on the emulator the keyboard stayed up and hid it, and the plan took the wrong branch).
- reflex's `fill` said ok while the mix name never reached the field: a value with a space went to agent-device's
  test IME, which an emulator short of memory left uncommitted, and the read-back skipped values with spaces. The
  save sheet kept "My sound" and a duplicate mix was saved. Fixed in reflex (adb typing and read-back for spaces).
- A mix just saved from the Mixer is not in Listen's RECENT: that list shows only mixes that have played
  (`lastPlayedAt`, set by Listen and Sleep, not by saving). Until it plays (Sleep's Sound picker lists it) it cannot
  be deleted from Listen, yet it counts toward the free plan's three. Product question, not fixed.

- Widget Pause did nothing (W1, W2): Glance runs `PauseAction` on a background thread and ExoPlayer throws "Player is
  accessed on the wrong thread". Fixed in the app (`WidgetActions.kt`, `withContext(Dispatchers.Main)`), caught by
  `widgets_home`.
- After the app was renamed CalmTone → ClamTone (`develop` e14b1fb), the playback media card in Quick Settings shows
  the app icon described "ClamTone", the tile's own label: `widgets_home` tapped the icon instead of the tile and
  playback never stopped. Fixed in reflex: `system_tap_text` and `system_scroll_to_text` take `checked`, and the plan
  picks the tile by its on/off state.

## iOS

22 of the 30 plans also run on the iOS Simulator (`platforms: [android, ios]`), from the same screens and strings:
`reflex run plans/clamtone/ --platform ios --udid <simulator> --skip checkin,you_data,pack_ad_unlock,reminder_unwind,widgets_`.
The workspace's `apps.clamtone.ios.bundleId` is `dev.lowtide.clamtone` (the workspace file is skip-worktree here: add
it on a new machine). Last run, `develop` e14b1fb, iPhone 17 / iOS 27.2, 2026-12-17: **19 of 19 run in the suite
passed**, plus `first_run_prime` (320 s) in the run before; `checkin_20min` on its own (`--match checkin`, 1207 s). All 22 have passed on iOS (`mix_limit_delete`: twice in a row after the fixes below).

Three plans stay Android-only for now:

| Plan | Why not on iOS |
|---|---|
| `safety_notifications`, `you_delete_everything` | they turn reminders on and off, and on iOS the switches stay disabled until notifications are allowed. After "Not now" on the prime, the app never asks again (only `NotificationPrimeViewModel` calls `request()`), and the banner's "Open settings" opens Settings, where iOS lists no Notifications item for an app that never asked. Reported to the app (below) |
| `premium_gates` | on iOS the Measure again leg lands on You instead of Premium when it runs after Premium from the PDF export was opened and closed. A pause after Close makes a short plan pass but not the whole plan; a script doing the same taps by hand never fails. A screen recording (2026-12-17) shows the Sound profile page fully in place, then, right after the tap on Measure again, slid about 60 % to the right over You and frozen there for 10 s or more: a pop transition that started and never finished, and reflex then reads You. Tapping the on-screen back arrows instead of system back (no edge swipe in the whole plan) does not change it. Navigation 3's `isPop` (ui 1.2.0) is false for a push, so this is not the push animating backwards: a pop that stops mid-way matches a predictive-back gesture (seekable, follows its progress) that started and never ended or was cancelled. What starts it is not found; the Android run covers the leg |

`mix_limit_delete` runs on iOS since reflex types key by key when the simulator has no keyboard HID service, and `swipe_within … within: saved_mix` drags across the whole tagged row instead of the short title inside it.

App findings on iOS (not fixed, the copy is a design decision):
- `notify_denied_title` says "Notifications are off in **Android**" in all 9 languages, and `prime_note` says "Next,
  **Android** will ask…": both show on iOS.
- The notification permission can never be asked again after "Not now" (above).

## Last full run

Rerun after the iOS fixes (row-wide `swipe_within`, key-by-key typing), same build, emulator-5554, 2026-12-17 15:25: **28 of 28 passed** without `checkin_20min` and `widgets_home` (20 min), then `widgets_home` alone after re-pinning the widgets and the tile (the emulator came back from an older snapshot): pass, 199 s.

`develop` e14b1fb (renamed to ClamTone), emulator-5554, 2026-12-17 12:10: **29 of 29 passed** without `checkin_20min`
(25 min; `checkin_20min` passed on its own in the run before, 1230 s). `sleep_morning` (in `plans/clamtone_seeded/`)
passed 3 of 3 after its seed. The run before it, at 11:18, was 27 of 28: `first_run_measure` hit "ClamTone isn't
responding" on a starved emulator (note below) and passed alone. The M21 was not run on this build.

- `pack_ad_unlock` failed in the suite: one screen read failed while the rewarded ad closed ("accessibility capture
  remained incomplete") and the wait gave up at once. Fixed in reflex: `wait_text` / `wait_any_text` read again while
  the wait has time left.
- `mix_limit_delete` failed in the suite twice: the AdMob native validator popped up over the RECENT rows and the
  swipe opened its full page (no Dismiss there), and "Save mix" was refused as covered while the keyboard was still
  closing after Enter. Fixed: the delete legs close the validator first, a rule closes its full page with Back, and
  reflex reads the screen again and retries a tap refused as covered.
- A starved emulator (the Mac swapping 11 of 12 GB) shows as frames of 3–12 s in the launcher and SystemUI and as
  ANRs in ClamTone with the main thread Runnable (Compose measure, reading the APK on startup): widget taps are then
  lost. Not an app bug on that evidence; rerun on a quieter machine before reading a widget or first-run failure.
