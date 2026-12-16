---
name: clamtone_pack_preview
app: clamtone
platforms: [android]
goal: "Open the Rainforest pack, preview its first sound, check the engine plays it, wait for the six-second preview to end, and check Listen is not left playing"
request: "Bug đã sửa e769e03 + 0f70855: pack Rainforest phát thật qua SoundUris, nghe thử 6 giây tự dừng"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 40000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/pack }
  - at: main/pack
    to: main/pack
    steps:
      - { tool: clear_logcat, args: {} }
      - { tool: tap_text, args: { text: ["Play", "Phát"], exact: true } }
      - { tool: tap_if_present_text, args: { text: ["Play anyway", "Vẫn phát"], exact: true, timeout: 2000 } }
    checks:
      # The pack's loops resolve through SoundUris; before e769e03 the rows played nothing at all.
      - { tool: expect_logcat, args: { pattern: "AndroidAudioEngine.*prepare\\(1 layers\\)", timeout: 10000 } }
  - at: main/pack
    to: main/listen
    steps:
      # There is no sleep tool: a wait for text that never shows is a 7-second pause (leg steps may fail).
      - { tool: wait_text, args: { text: "(seven-second pause)", timeout: 7000 } }
      - { tool: back, args: {} }
    checks:
      # The preview stops by itself and hands the engine back: Listen must not show a session playing.
      - { tool: assert_absent, args: { text: ["Playing", "Đang phát"], exact: true, timeout: 3000 } }
verify:
  - { tool: assert_text, args: { text: "@string/listen_library", exact: true, timeout: 5000 } }
---

# ClamTone — Rainforest pack preview (e769e03)

Each sound row of a pack previews six seconds of it, then stops on its own, and never plays over the user's own
mix. Run with nothing playing. Plays six seconds of sound. Never taps the pack action (a rewarded ad on the free
plan).
