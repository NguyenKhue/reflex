---
name: clamtone_pack_preview
app: clamtone
platforms: [android, ios]
goal: "Open Sound packs from Listen, open the free pack Rain and eaves, go back to the list and to Listen (read-only)"
request: "v7: gói âm và chi tiết gói"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/packs }
  - at: main/packs
    to: main/pack
    checks:
      - { tool: assert_text, args: { text: "@string/pack_cta_play", exact: true } }
  - { at: main/pack, to: main/packs }
  - { at: main/packs, to: main/listen }
verify:
  - { tool: assert_text, args: { text: "@string/tab_listen", exact: true, timeout: 5000 } }
---

# ClamTone v7 — sound packs

HM-05 → HM-06 (a free pack: "Play the whole pack") → HM-05 → Listen. Nothing is previewed or played.
