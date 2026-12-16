---
name: clamtone_premium_from_you
app: clamtone
platforms: [android]
goal: "Open Premium from the Free plan card on the You tab, check the plans are offered, and close it without buying (read-only)"
request: "Luồng thường: mở Premium từ tab Bạn rồi đóng"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - at: main/you
    to: paywall/main
    checks:
      - { tool: assert_text, args: { text: "@string/paywall_start_trial", exact: true } }
  - { at: paywall/main, to: main/you }
verify:
  - { tool: assert_text, args: { text: "@string/settings_free", exact: true, timeout: 5000 } }
---

# ClamTone — Premium from the You tab

Needs the free plan. Never buys: Premium is closed with "Close". Without a store key the plans may not load; the
check is on the trial button, which is there either way.
