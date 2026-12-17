---
name: clamtone_mixer_save
app: clamtone
platforms: [android, ios]
goal: "In the Mixer, try the locked third layer (Premium opens and closes back to the Mixer), then open Save mix, flip Make this the default mix and cancel (nothing is saved)"
request: "v7-ui-refine: Mixer lớp 3 khoá và sheet Lưu bản phối với switch mới"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: player/main }
  - { at: player/main, to: player/mixer }
  - at: player/mixer
    to: paywall/main
    intent: "Tap the locked third layer"
    steps:
      - { tool: scroll_to_text, args: { text: [ "Add layer 3", "Thêm lớp thứ 3" ], direction: "down", maxSwipes: 3 } }
      - { tool: tap_text, args: { text: [ "Add layer 3", "Thêm lớp thứ 3" ] } }
  - at: paywall/main
    to: player/mixer
    intent: "Close Premium: it returns to where it opened from"
    steps:
      - { tool: tap_text, args: { text: [ "Close", "Đóng" ], exact: true } }
  - at: player/mixer
    to: player/mixer
    intent: "Open Save mix, flip the default-mix switch on and off, then cancel"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/mix_save", direction: "down", maxSwipes: 3 } }
      - { tool: tap_text, args: { text: "@string/mix_save", exact: true } }
      - { tool: wait_text, args: { text: "@string/save_default", timeout: 10000 } }
      - { tool: wait_text, args: { text: "@string/timer_off", exact: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/save_default" } }
      - { tool: assert_absent, args: { text: "@string/timer_off", exact: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/save_default" } }
      - { tool: wait_text, args: { text: "@string/timer_off", exact: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/save_cancel", exact: true } }
      - { tool: wait_text, args: { text: "@string/mix_overline", exact: true, timeout: 10000 } }
  - { at: player/mixer, to: player/main }
  - { at: player/main, to: main/listen }
verify:
  - { tool: assert_text, args: { text: "@string/tab_listen", exact: true, timeout: 5000 } }
---

# ClamTone v7 — Mixer: the locked layer and Save mix

HM-03 → PW-01 ("Add layer 3", closes back to HM-03) → the Save sheet → HM-03 → HM-02 → HM-01.
The whole "Make this the default mix" row is the switch (`toggleable`, role Switch), so tapping its label flips it;
its state shows as On/Off under the switch (timer_on/timer_off). The sheet also has "Cut tone · On" when a tone is
measured, which is why the check looks for Off going away rather than On appearing. Cancel keeps the mix unsaved.
