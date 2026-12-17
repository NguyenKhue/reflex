---
name: clamtone_premium_from_you
app: clamtone
platforms: [android, ios]
goal: "Open Premium from You and close it without buying (read-only)"
request: "v7: PW-01 từ tab Bạn"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - at: main/you
    to: paywall/main
    checks:
      - { tool: assert_text, args: { text: "@string/paywall_restore", exact: true } }
  - { at: paywall/main, to: main/you }
verify:
  - { tool: assert_text, args: { text: "@string/settings_section", exact: true, timeout: 5000 } }
---

# ClamTone v7 — Premium from You

Never buys: a debug build without a store key shows "—" for prices and a disabled Continue anyway.
