---
name: clamtone_reminder_on_time
app: clamtone
platforms: [android]
goal: "Set the bedtime reminder to 22:00 on a phone that allows exact alarms, check the On-time reminders hint stays hidden, then turn the reminder off again"
request: "Bug đã sửa 1e862f6: nhắc nhở đúng giờ khi có quyền Báo thức và lời nhắc; không có quyền thì hiện dòng Nhắc đúng giờ"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - at: main/you
    to: main/you
    steps:
      - { tool: scroll_to_text, args: { text: ["Bedtime reminder", "Nhắc giờ đi ngủ"], direction: down, maxSwipes: 3 } }
      - { tool: tap_text, args: { text: ["Bedtime reminder", "Nhắc giờ đi ngủ"], exact: true } }
      - { tool: tap_text, args: { text: "22:00", exact: true } }
    checks:
      # The row's label and its value are two texts: "Nhắc giờ đi ngủ", "22:00".
      - { tool: capture_values, args: { fields: { en: "Bedtime reminder", vi: "Nhắc giờ đi ngủ" }, valuePattern: "^(Off|Tắt|\\d\\d:\\d\\d)$", window: 2, required: false }, saveAs: set }
      - { tool: assert_value, args: { value: "{set}", match: "=22:00$" } }
      # Android 12–13 grant SCHEDULE_EXACT_ALARM: the reminder is exact and the hint must not show.
      # On Android 14+ without "Alarms & reminders" this check fails by design: the hint is the fix there.
      - { tool: assert_absent, args: { text: ["On-time reminders", "Nhắc đúng giờ"], timeout: 2000 } }
  - at: main/you
    to: main/you
    steps:
      - { tool: tap_text, args: { text: ["Bedtime reminder", "Nhắc giờ đi ngủ"], exact: true } }
      - { tool: tap_text, args: { text: ["Off", "Tắt"], exact: true } }
    checks:
      - { tool: capture_values, args: { fields: { en: "Bedtime reminder", vi: "Nhắc giờ đi ngủ" }, valuePattern: "^(Off|Tắt|\\d\\d:\\d\\d)$", window: 2, required: false }, saveAs: cleared }
      - { tool: assert_value, args: { value: "{cleared}", match: "=(Off|Tắt)$" } }
verify:
  - { tool: assert_text, args: { text: ["Listening safely", "An toàn khi nghe"], exact: true, timeout: 5000 } }
---

# ClamTone — on-time reminders (1e862f6)

A daily reminder is one exact alarm when the phone allows exact alarms (`SCHEDULE_EXACT_ALARM`, granted on
Android 12–13 and by the user's "Alarms & reminders" switch on 14+), otherwise a ten-minute window — and then the
You tab shows "On-time reminders" leading to that system page. This plan is written for a phone that allows
them (the SM-M215F, Android 12): the hint must stay hidden. `dumpsys alarm` shows `window=0` there.

Leaves the bedtime reminder **off**, as most phones have it. Nothing else changes.
