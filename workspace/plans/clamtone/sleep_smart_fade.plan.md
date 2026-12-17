---
name: clamtone_sleep_smart_fade
app: clamtone
platforms: [android, ios]
goal: "Smart Fade-out (SL-01) is a Premium row on Sleep: on the free plan it opens Premium for that feature, and Close comes back to Sleep with nothing changed"
request: "v7 SL-01 Smart Fade-out row, PaywallSource.SleepFade"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/sleep }
  - at: main/sleep
    to: paywall/main
    intent: "Tap Smart Fade-out (PREMIUM badge) on the free plan"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/sleep_smart_fade" } }
      - { tool: assert_text, args: { text: "@string/sleep_smart_fade_body" } }
      - { tool: tap_text, args: { text: "@string/sleep_smart_fade", exact: true } }
    checks:
      - { tool: assert_text, args: { text: "@string/paywall_title_fade_2", timeout: 5000 } }
  - at: paywall/main
    to: main/sleep
    steps:
      - { tool: tap_text, args: { text: "@string/paywall_close", exact: true } }
verify:
  - { tool: assert_text, args: { text: "@string/sleep_smart_fade", exact: true, timeout: 5000 } }
---

# ClamTone v7 — Smart Fade-out opens Premium

`SleepIntent.SmartFade` toggles the fade only with Premium; a free user goes to `PaywallRoute(SleepFade)`, whose
title is "Smart Fade-out / that fades as you fall asleep". The plan never touches a plan option or Continue.
