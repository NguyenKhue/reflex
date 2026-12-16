---
name: clamtone_safety_notifications
app: clamtone
platforms: [android]
goal: "Safe listening and Notifications keep what you switch: the volume warning and the weekly summary stay changed after leaving the page, and the Quiet hours sheet opens and closes"
request: "v7 YU-02 Safe listening, NT-02 Notifications"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - { at: main/you, to: main/safety }
  - at: main/safety
    to: main/safety
    intent: "Turn the volume warning off"
    steps:
      - { tool: assert_text, args: { text: "@string/safety_warning", exact: true, checked: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/safety_warning", exact: true } }
      - { tool: wait_text, args: { text: "@string/safety_warning", exact: true, checked: false, timeout: 5000 } }
  - { at: main/safety, to: main/you }
  - { at: main/you, to: main/safety }
  - at: main/safety
    to: main/safety
    intent: "Still off after leaving the page; turn it back on"
    steps:
      - { tool: assert_text, args: { text: "@string/safety_warning", exact: true, checked: false, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/safety_warning", exact: true } }
      - { tool: wait_text, args: { text: "@string/safety_warning", exact: true, checked: true, timeout: 5000 } }
  - { at: main/safety, to: main/you }
  - { at: main/you, to: main/notifications }
  - at: main/notifications
    to: main/notifications
    intent: "Turn the weekly summary on"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/notify_weekly" } }
      - { tool: assert_text, args: { text: "@string/notify_weekly", exact: true, checked: false, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/notify_weekly", exact: true } }
      - { tool: wait_text, args: { text: "@string/notify_weekly", exact: true, checked: true, timeout: 5000 } }
  - { at: main/notifications, to: main/you }
  - { at: main/you, to: main/notifications }
  - at: main/notifications
    to: main/notifications
    intent: "Still on after leaving; turn it off; open and close Quiet hours"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/notify_weekly" } }
      - { tool: assert_text, args: { text: "@string/notify_weekly", exact: true, checked: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/notify_weekly", exact: true } }
      - { tool: wait_text, args: { text: "@string/notify_weekly", exact: true, checked: false, timeout: 5000 } }
      - { tool: scroll_to_text, args: { text: "@string/notify_quiet" } }
      - { tool: tap_text, args: { text: "@string/notify_quiet" } }
      - { tool: wait_text, args: { text: "@string/notify_quiet_start", exact: true, timeout: 8000 } }
      - { tool: tap_text, args: { text: "@string/notify_done", exact: true } }
      - { tool: assert_absent, args: { text: "@string/notify_quiet_start", exact: true, timeout: 5000 } }
  - { at: main/notifications, to: main/you }
verify:
  - { tool: assert_text, args: { text: "@string/tab_you", exact: true, timeout: 5000 } }
---

# ClamTone v7 — Safe listening and Notifications

YU-02's "Warn me when it gets loud" is on by default; NT-02's "Weekly summary" is off. Each is switched, the page is
left and opened again to see the value was kept, then put back. Turning the weekly summary on needs no permission
dialog where notifications are already allowed (the emulator, Android 12 on the M21).
