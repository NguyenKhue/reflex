---
name: clamtone_checkin_20min
app: clamtone
platforms: [android, ios]
goal: "After 20 minutes of playing without a pause the player asks once 'How does it feel right now?' (HM-02b); one tap answers it, the card goes and the sound keeps playing"
request: "v7 HM-02b listening check-in (CHECK_IN_AFTER_MILLIS = 20 min)"
status: draft
inputs: []
options: { legTimeoutMs: 1500000, stepTimeoutMs: 1400000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: player/main }
  - at: player/main
    to: player/main
    intent: "Make sure it plays, then wait for the check-in card (20 min of unbroken playback) and answer Better"
    steps:
      - { tool: wait_any_text, args: { texts: [ "@string/player_pause" ], exact: true, timeout: 4000, required: false }, saveAs: playing }
      - { tool: tap_text, args: { text: "@string/player_play", exact: true }, when: { value: "{playing}", match: "^$" } }
      - { tool: wait_text, args: { text: "@string/player_pause", exact: true, timeout: 10000 } }
      - { tool: wait_text, args: { text: "@string/checkin_question", timeout: 1290000 } }
      - { tool: assert_text, args: { text: "@string/checkin_label" } }
      - { tool: assert_text, args: { text: "@string/checkin_note" } }
      - { tool: tap_text, args: { text: "@string/checkin_better", exact: true } }
      - { tool: assert_absent, args: { text: "@string/checkin_question", timeout: 5000 } }
      - { tool: assert_text, args: { text: "@string/player_pause", exact: true } }
      - { tool: tap_text, args: { text: "@string/player_pause", exact: true } }
      - { tool: wait_text, args: { text: "@string/player_play", exact: true, timeout: 10000 } }
  - { at: player/main, to: main/listen }
verify:
  - { tool: assert_text, args: { text: "@string/tab_listen", exact: true, timeout: 5000 } }
---

# ClamTone v7 — the 20-minute check-in

`MixerViewModel.trackCheckIn` starts a 20-minute delay while the player plays and shows the card once
("YOU'VE LISTENED FOR 20 MINUTES / How does it feel right now?" with Better / The same / Worse and Close); a pause
starts the count over. The answer only writes today's journal comfort (no screen shows it), so the plan checks the
card closes and playback carries on. The rule `listening_checkin` closes the card in every other plan; here the
wait step sees it first. The device must not sleep for 21 minutes (the emulator never turns its screen off; the
M21 stays on while charging). Slow: run it on its own (`--match checkin`) or leave it out with `--skip checkin`.
