---
name: clamtone_text_size
app: clamtone
platforms: [android]
goal: "Open the Larger text picker from the You tab, check its choices and close it (read-only, nothing is changed)"
request: "Luồng thường: cỡ chữ ở tab Bạn, mở picker rồi đóng"
status: draft
inputs: []
options: { legTimeoutMs: 120000, stepTimeoutMs: 70000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - at: main/you
    to: main/text_size
    checks:
      - { tool: assert_text, args: { text: ["Follow the system", "Theo hệ thống"], exact: true } }
      - { tool: assert_text, args: { text: "130%", exact: true } }
  - { at: main/text_size, to: main/you }
verify:
  - { tool: assert_absent, args: { text: "150%", exact: true, timeout: 3000 } }
---

# ClamTone — Larger text picker

"Larger text" on the You tab opens a sheet (Follow the system, 115 %, 130 %, 150 %). The plan opens it, checks
the choices and closes it with Close: nothing is chosen. (This plan used to aim at a "Text size" screen the app
does not have, to show a run stopping with needs_agent.)
