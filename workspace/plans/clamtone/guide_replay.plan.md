---
name: clamtone_guide_replay
app: clamtone
platforms: [android, ios]
goal: "Replay the four-step guide from You › Help, see its first coachmark over Listen, and leave it (read-only)"
request: "v7: hướng dẫn GE-01…04 mở lại từ Trợ giúp"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - { at: main/you, to: main/help }
  - { at: main/help, to: guide/step }
  - { at: guide/step, to: main/listen }
verify:
  - { tool: assert_absent, args: { text: "@string/guide_skip", exact: true, timeout: 5000 } }
---

# ClamTone v7 — replay the guide

"Show me the guide" in Help starts GE-01 over the real Listen screen; "Skip guide" ends it.
