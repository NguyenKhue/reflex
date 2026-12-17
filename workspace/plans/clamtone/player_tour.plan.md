---
name: clamtone_player_tour
app: clamtone
platforms: [android, ios]
goal: "Open the player from Listen, open the Mixer and the turn-off timer without changing anything, and minimise the player (read-only)"
request: "v7: trình phát, Mixer và hẹn giờ"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: player/main }
  - at: player/main
    to: player/mixer
    checks:
      - { tool: assert_text, args: { text: "@string/mix_save", exact: true } }
  - { at: player/mixer, to: player/main }
  - { at: player/main, to: player/timer }
  - { at: player/timer, to: player/main }
  - { at: player/main, to: main/listen }
verify:
  - { tool: assert_text, args: { text: "@string/tab_listen", exact: true, timeout: 5000 } }
---

# ClamTone v7 — the player, the Mixer and the timer

HM-02 → HM-03 → HM-02 → HM-04 → HM-02 → Listen. The timer sheet is closed with system Back, so its preselected
minutes are never set.
