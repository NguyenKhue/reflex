---
name: clamtone_tabs_tour
app: clamtone
platforms: [android, ios]
goal: "Visit Sleep, Journal and You from Listen and come back to Listen (read-only)"
request: "v7: đi qua bốn tab"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/sleep }
  - { at: main/sleep, to: main/journal }
  - { at: main/journal, to: main/you }
  - { at: main/you, to: main/listen }
verify:
  - { tool: assert_text, args: { text: "@string/tab_listen", exact: true, timeout: 5000 } }
---

# ClamTone v7 — tab tour

Read-only: nothing is saved and nothing starts playing.
