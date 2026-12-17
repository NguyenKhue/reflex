---
name: clamtone_sleep_session
app: clamtone
platforms: [android, ios]
goal: "Start a sleep session from the Sleep tab, unlock the sleeping screen by holding 2 seconds, and stop the session"
request: "v7: SL-01 → SL-02 → mở khoá → dừng"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/sleep }
  - { at: main/sleep, to: main/sleeping }
  - at: main/sleeping
    to: main/sleep
    checks:
      - { tool: assert_text, args: { text: "@string/sleep_stop", exact: true } }
  - at: main/sleep
    to: main/sleep
    intent: "Stop the session"
    steps:
      - { tool: tap_text, args: { text: "@string/sleep_stop", exact: true } }
      - { tool: wait_text, args: { text: "@string/sleep_start", exact: true, timeout: 10000 } }
verify:
  - { tool: assert_absent, args: { text: "@string/sleep_resume", exact: true, timeout: 5000 } }
---

# ClamTone v7 — a sleep session

"Start sleeping" opens SL-02, which ignores stray touches; only a 2-second hold unlocks it. The unlocked Sleep tab
offers "Back to sleep" and "Stop"; Stop ends the session and plays nothing. After the first session the app may ask
once about reminders (NT-01): the `notification_prime` exception answers "Later".
