---
name: clamtone_you_defaults
app: clamtone
platforms: [android, ios]
goal: "You's SOUND defaults: Default volume and Default sleep timer pickers keep the value picked after leaving the page, the timer sheet starts on the default when no timer runs, Fade in switches and stays, and Larger text changes and goes back to Follow the system"
request: "v7 ST-01 SOUND and DISPLAY defaults (UC-07)"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - at: main/you
    to: main/you
    intent: "Default volume 45% → 60%, leave and come back: still 60%"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/settings_default_volume" } }
      - { tool: assert_text, args: { text: "45%", exact: true } }
      - { tool: tap_text, args: { text: "@string/settings_default_volume", exact: true } }
      - { tool: wait_text, args: { text: "70%", exact: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "60%", exact: true } }
      - { tool: assert_absent, args: { text: "70%", exact: true, timeout: 5000 } }
      - { tool: assert_text, args: { text: "60%", exact: true } }
  - { at: main/you, to: main/listen }
  - { at: main/listen, to: main/you }
  - at: main/you
    to: main/you
    intent: "60% stayed; set it back to 45%. Default sleep timer 45 → 30 minutes"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/settings_default_volume" } }
      - { tool: assert_text, args: { text: "60%", exact: true } }
      - { tool: tap_text, args: { text: "@string/settings_default_volume", exact: true } }
      - { tool: wait_text, args: { text: "70%", exact: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "45%", exact: true } }
      - { tool: assert_absent, args: { text: "70%", exact: true, timeout: 5000 } }
      - { tool: assert_text, args: { text: "45%", exact: true } }
      - { tool: tap_text, args: { text: "@string/settings_default_timer", exact: true } }
      - { tool: wait_text, args: { text: [ "90 minutes", "90 phút" ], exact: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: [ "30 minutes", "30 phút" ], exact: true } }
      - { tool: assert_absent, args: { text: [ "90 minutes", "90 phút" ], exact: true, timeout: 5000 } }
      - { tool: assert_text, args: { text: [ "30 minutes", "30 phút" ], exact: true } }
  - { at: main/you, to: main/listen }
  - { at: main/listen, to: player/main }
  - at: player/main
    to: player/main
    intent: "Did the mix start a timer?"
    steps:
      - { tool: wait_any_text, args: { texts: [ "TIMER ·", "HẸN GIỜ ·" ], timeout: 3000, required: false }, saveAs: running }
  - { at: player/main, to: player/timer }
  - at: player/timer
    to: player/main
    intent: "Turn off the timer the mix started, if it started one"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/timer_cancel" }, when: { value: "{running}", match: "." } }
      - { tool: tap_text, args: { text: "@string/timer_cancel", exact: true }, when: { value: "{running}", match: "." } }
      - { tool: back, args: {}, when: { value: "{running}", match: "^$" } }
    checks:
      - { tool: assert_absent, args: { text: [ "TIMER ·", "HẸN GIỜ ·" ], timeout: 5000 } }
  - { at: player/main, to: player/timer }
  - at: player/timer
    to: player/main
    intent: "With no timer running the sheet starts on the default: 30 min is the ticked option"
    steps:
      - { tool: wait_text, args: { text: [ "30 min", "30 phút" ], exact: true, checked: true, timeout: 5000 } }
      - { tool: back, args: {} }
  - at: player/main
    to: player/main
    intent: "Pause"
    steps:
      - { tool: tap_text, args: { text: "@string/player_pause" } }
      - { tool: wait_text, args: { text: "@string/player_play", exact: true, timeout: 10000 } }
  - { at: player/main, to: main/listen }
  - { at: main/listen, to: main/you }
  - at: main/you
    to: main/you
    intent: "Default sleep timer back to 45 minutes; Fade in off and on; Larger text 115% then Follow the system"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/settings_default_timer" } }
      - { tool: assert_text, args: { text: [ "30 minutes", "30 phút" ], exact: true } }
      - { tool: tap_text, args: { text: "@string/settings_default_timer", exact: true } }
      - { tool: wait_text, args: { text: [ "90 minutes", "90 phút" ], exact: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: [ "45 minutes", "45 phút" ], exact: true } }
      - { tool: assert_absent, args: { text: [ "90 minutes", "90 phút" ], exact: true, timeout: 5000 } }
      - { tool: assert_text, args: { text: [ "45 minutes", "45 phút" ], exact: true } }
      - { tool: assert_text, args: { text: "@string/settings_fade_in", exact: true, checked: true } }
      - { tool: tap_text, args: { text: "@string/settings_fade_in", exact: true } }
      - { tool: wait_text, args: { text: "@string/settings_fade_in", exact: true, checked: false, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/settings_fade_in", exact: true } }
      - { tool: wait_text, args: { text: "@string/settings_fade_in", exact: true, checked: true, timeout: 5000 } }
      - { tool: scroll_to_text, args: { text: "@string/settings_text_size" } }
      - { tool: tap_text, args: { text: "@string/settings_text_size", exact: true } }
      - { tool: wait_text, args: { text: "150%", exact: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "115%", exact: true } }
      - { tool: assert_absent, args: { text: "150%", exact: true, timeout: 5000 } }
      - { tool: scroll_to_text, args: { text: "115%" } }
      - { tool: assert_text, args: { text: "115%", exact: true } }
      - { tool: tap_text, args: { text: "@string/settings_text_size", exact: true } }
      - { tool: wait_text, args: { text: "150%", exact: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/settings_text_system", exact: true, index: -1 } }
      - { tool: assert_absent, args: { text: "150%", exact: true, timeout: 5000 } }
      - { tool: assert_absent, args: { text: "115%", exact: true, timeout: 3000 } }
teardown:
  when: not_pass
  launch: relaunch
  flow:
    - { at: main/listen, to: main/you }
    - at: main/you
      to: main/you
      intent: "Put the defaults back: 45%, 45 minutes, Follow the system"
      steps:
        - { tool: scroll_to_text, args: { text: "@string/settings_default_volume" } }
        - { tool: tap_text, args: { text: "@string/settings_default_volume", exact: true } }
        - { tool: tap_text, args: { text: "45%", exact: true, index: -1 } }
        - { tool: tap_text, args: { text: "@string/settings_default_timer", exact: true } }
        - { tool: tap_text, args: { text: [ "45 minutes", "45 phút" ], exact: true, index: -1 } }
        - { tool: scroll_to_text, args: { text: "@string/settings_text_size" } }
        - { tool: tap_text, args: { text: "@string/settings_text_size", exact: true } }
        - { tool: tap_text, args: { text: "@string/settings_text_system", exact: true, index: -1 } }
verify:
  - { tool: assert_text, args: { text: [ "45 minutes", "45 phút" ], exact: true, timeout: 3000 } }
---

# ClamTone v7 — You's defaults (ST-01 SOUND, DISPLAY)

Each picker is one sheet of options; picking one closes it and the row's value shows it. Default volume offers
20–70 % up to the Safe listening ceiling; the plan goes 45 → 60, leaves the page, finds 60 and goes back to 45.
Default sleep timer 45 → 30 minutes; the player's timer sheet, opened when no timer counts down, starts on that
default (MixerViewModel shows the default when the timer is off), then 45 again. Fade in is the switch's own state.
Larger text 115 % changes the whole app's type; "Follow the system" puts it back (the row and the sheet both say it,
so the sheet's is the last one on screen). Assumes the factory defaults (45 %, 45 minutes, Follow the system); the
teardown puts them back when a row did not pass.
