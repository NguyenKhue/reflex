---
name: clamtone_timer_set
app: clamtone
platforms: [android, ios]
goal: "The turn-off timer counts down from what you pick and turns off: 30 minutes shows TIMER · 29:xx LEFT, Turn off the timer removes it"
request: "v7 ST-02 timer sheet"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: player/main }
  - { at: player/main, to: player/timer }
  - at: player/timer
    to: player/main
    intent: "Pick 30 minutes and set it"
    steps:
      - { tool: tap_text, args: { text: [ "30 min", "30 phút" ], exact: true } }
      - { tool: wait_text, args: { text: [ "30 min", "30 phút" ], exact: true, checked: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: [ "Set 30 minutes", "Hẹn 30 phút" ], exact: true } }
    checks:
      - { tool: wait_text, args: { text: [ "TIMER · 29:", "TIMER · 30:", "HẸN GIỜ · CÒN 29:", "HẸN GIỜ · CÒN 30:" ], timeout: 8000 } }
  - { at: player/main, to: player/timer }
  - at: player/timer
    to: player/main
    intent: "Turn the timer off"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/timer_cancel" } }
      - { tool: tap_text, args: { text: "@string/timer_cancel", exact: true } }
    checks:
      - { tool: assert_absent, args: { text: [ "TIMER ·", "HẸN GIỜ ·" ], timeout: 5000 } }
  - at: player/main
    to: player/main
    intent: "Pause"
    steps:
      - { tool: tap_text, args: { text: "@string/player_pause" } }
      - { tool: wait_text, args: { text: "@string/player_play", exact: true, timeout: 10000 } }
  - { at: player/main, to: main/listen }
verify:
  - { tool: assert_text, args: { text: "@string/tab_listen", exact: true, timeout: 5000 } }
---

# ClamTone v7 — the turn-off timer (ST-02)

Opening the player from the hero starts the last sound with the default timer. The sheet's 30 min becomes the checked
option, "Set 30 minutes" closes it, and the player's status reads "TIMER · 29:59 LEFT". "Turn off the timer" removes
the status line.
