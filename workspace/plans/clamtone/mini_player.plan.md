---
name: clamtone_mini_player
app: clamtone
platforms: [android, ios]
goal: "Start a sound from Listen, leave the player, see the mini player on the Journal tab, open the player from it and pause"
request: "v7-ui-refine: mini player ST-01b"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: player/main }
  - { at: player/main, to: main/listen }
  - { at: main/listen, to: main/journal }
  - at: main/journal
    to: player/main
    intent: "Open the player from the mini player above the tab bar"
    steps:
      - { tool: tap_text, args: { text: [ "LAYERS", "LỚP" ] } }
  - at: player/main
    to: player/main
    intent: "Pause from the round transport button"
    steps:
      - { tool: tap_text, args: { text: "@string/player_pause" } }
      - { tool: wait_text, args: { text: "@string/player_play", exact: true, timeout: 10000 } }
  - { at: player/main, to: main/listen }
verify:
  - { tool: assert_text, args: { text: "@string/tab_listen", exact: true, timeout: 5000 } }
---

# ClamTone v7 — the mini player

HM-01 → HM-02 → HM-01 → JR-01 with ST-01b's mini player → HM-02 → paused → HM-01.
Tapping the hero when nothing plays starts the last sound and opens the player, so the mini player shows on the other
tabs once the player is minimised. The mini player has no test id; its meta line is the only text with "LAYERS"/"LỚP" on the Journal tab. It reads
"2 LAYERS" when no timer runs (the hero starts none) and "2 LAYERS · 59:15 LEFT" when one does. The pause button's label is
"Pause · timer … left", hence the non-exact match.
