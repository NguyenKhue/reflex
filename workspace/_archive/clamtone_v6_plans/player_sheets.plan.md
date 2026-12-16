---
name: clamtone_player_sheets
app: clamtone
platforms: [android]
goal: "Open the player from Listen, open and close its Mix and Timer sheets without changing anything, and come back to Listen (read-only)"
request: "Luồng thường: trình phát và các sheet Phối / Hẹn giờ"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - at: main/listen
    to: player/main
    checks:
      - { tool: assert_text, args: { text: ["Volume", "Âm lượng"], exact: true } }
  - { at: player/main, to: player/mix }
  - { at: player/mix, to: player/main }
  - { at: player/main, to: player/timer }
  - at: player/timer
    to: player/main
    steps:
      # Close, not Done: Done would keep whatever minutes the sheet preselected.
      - { tool: tap_text, args: { text: ["Close", "Đóng"], exact: true } }
  - { at: player/main, to: main/listen }
verify:
  - { tool: assert_text, args: { text: "@string/listen_library", exact: true, timeout: 5000 } }
---

# ClamTone — the player and its sheets

The full player (MX-01) and the two sheets that change a mix: Mix (layers, levels, pan) and the sleep timer.
Read-only: both sheets are closed without a change, nothing plays.
