---
name: clamtone_reminder_unwind
app: clamtone
platforms: [android]
goal: "The unwind reminder (N2) goes off at the time set in Notifications, and its Play now starts the sound"
request: "v7 NT-02 Time to unwind, N2 at its time"
status: draft
inputs: []
options: { legTimeoutMs: 1200000, stepTimeoutMs: 1100000 }
start: { launch: relaunch }
teardown:
  launch: relaunch
  flow:
    - { at: main/listen, to: main/you }
    - { at: main/you, to: main/notifications }
    - at: main/notifications
      to: main/notifications
      intent: "Turn the unwind reminder off again"
      steps:
        - { tool: wait_any_text, args: { texts: [ "@string/notify_unwind" ], exact: true, checked: true, timeout: 3000, required: false }, saveAs: on }
        - { tool: tap_text, args: { text: "@string/notify_unwind", exact: true }, when: { value: "{on}", match: "." } }
        - { tool: wait_text, args: { text: "@string/notify_unwind", exact: true, checked: false, timeout: 5000 } }
flow:
  - { at: main/listen, to: main/you }
  - { at: main/you, to: main/notifications }
  - at: main/notifications
    to: main/notifications
    intent: "Turn Time to unwind on and set it a few minutes from now on the device clock"
    steps:
      - { tool: wait_any_text, args: { texts: [ "@string/notify_unwind" ], exact: true, checked: false, timeout: 3000, required: false }, saveAs: off }
      - { tool: tap_text, args: { text: "@string/notify_unwind", exact: true }, when: { value: "{off}", match: "." } }
      - { tool: wait_text, args: { text: "@string/notify_unwind", exact: true, checked: true, timeout: 5000 } }
      # One clock reading, then its hour and minute: the two dial labels can never come from different minutes.
      - { tool: device_time, args: { addMinutes: 3, roundUpTo: 5 }, saveAs: at }
      - { tool: device_time, args: { at: "{at}", format: "%-H" }, saveAs: hour }
      - { tool: device_time, args: { at: "{at}", format: "%-M" }, saveAs: minute }
      # The switch is the exact "Time to unwind"; the row with the time ("22:00 daily · …") is the second match.
      - { tool: tap_text, args: { text: "@string/notify_unwind", index: 1 } }
      - { tool: wait_text, args: { text: "@string/notify_done", exact: true, timeout: 8000 } }
      # Material's time dial labels each hour and minute ("18 hours", "15 minutes"); the hour moves it to minutes.
      - { tool: tap_text, args: { text: [ "{hour} hours", "{hour} giờ" ], exact: true } }
      - { tool: tap_text, args: { text: [ "{minute} minutes", "{minute} phút" ], exact: true } }
      - { tool: tap_text, args: { text: "@string/notify_done", exact: true } }
      - { tool: wait_text, args: { text: "{at}", timeout: 5000 } }
  - at: main/notifications
    to: main/notifications
    intent: "At that time the reminder shows in the shade; Play now starts the sound"
    steps:
      - { tool: system_key, args: { key: home } }
      - { tool: system_key, args: { key: notifications } }
      # The alarm is inexact: Android may hold it up to 10 minutes past the time.
      - { tool: system_wait_text, args: { text: "@string/n2_title", exact: true, timeout: 1080000 } }
      # One UI shows a notification's actions only once it is expanded; a Pixel shade has the newest one open already.
      - { tool: system_expand_notification, args: { title: "@string/n2_title", until: "@string/n2_play_now", timeout: 10000 } }
      - { tool: system_tap_text, args: { text: "@string/n2_play_now", exact: true } }
      - { tool: system_key, args: { key: collapse } }
      # Bring the running app forward, not relaunch it: a relaunch would stop the sound it is meant to check.
      - { tool: launch_app, args: { relaunch: false } }
  - { at: main/notifications, to: main/you }
  - at: main/you
    to: player/main
    intent: "The sound plays: the mini player shows above the tab bar and opens the player"
    steps:
      - { tool: tap_text, args: { text: [ "LAYER", "LỚP" ] } }
  - at: player/main
    to: player/main
    intent: "Pause it"
    steps:
      - { tool: tap_text, args: { text: "@string/player_pause" } }
      - { tool: wait_text, args: { text: "@string/player_play", exact: true, timeout: 10000 } }
  - { at: player/main, to: main/listen }
verify:
  - { tool: assert_text, args: { text: "@string/tab_listen", exact: true, timeout: 5000 } }
---

# ClamTone v7 — the unwind reminder at its time

Sets Time to unwind three to seven minutes ahead of the device clock (`device_time`), waits in the notification shade
for N2 (expanding it where the shade keeps it closed), presses Play now, then checks from the app that the sound plays
(the mini player opens the player) and pauses it. The teardown always turns the
reminder off again. Takes about 5–15 minutes, most of it waiting for the alarm: skip it with `--skip reminder`.
