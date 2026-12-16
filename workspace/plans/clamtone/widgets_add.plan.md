---
name: clamtone_widgets_add
app: clamtone
platforms: [android]
goal: "From You › Widgets and shortcuts, every Add opens the launcher's pin dialog (or the app's by-hand sheet where the launcher has none), and backing out leaves the home screen unchanged"
request: "v7 WG-03: Add buttons for the four widgets"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - { at: main/you, to: main/widgets }
  - at: main/widgets
    to: main/widgets
    intent: "Add Quick play: the pin dialog opens, then back out of it"
    steps:
      - { tool: system_tap_text, args: { text: [ "Add Quick play", "Thêm Phát nhanh" ], exact: true, timeout: 8000 } }
      - { tool: system_wait_any_text, args: { texts: [ "Add to home screen", "Add to Home screen", "Thêm vào màn hình chính", "Thêm vào màn hình Chờ", "@string/widgets_manual_title" ], timeout: 8000 }, saveAs: pinUi }
      - { tool: assert_value, args: { value: "{pinUi}", match: "." } }
      - { tool: system_tap_text, args: { text: "@string/widgets_manual_ok", exact: true }, when: { value: "{pinUi}", match: "hand|bằng tay" } }
      - { tool: system_key, args: { key: back }, when: { value: "{pinUi}", notMatch: "hand|bằng tay" } }
      - { tool: system_wait_text, args: { text: "@string/widgets_section_home", timeout: 8000 } }
  - at: main/widgets
    to: main/widgets
    intent: "Add Now listening"
    steps:
      - { tool: system_tap_text, args: { text: [ "Add Now listening", "Thêm Đang nghe" ], exact: true, timeout: 8000 } }
      - { tool: system_wait_any_text, args: { texts: [ "Add to home screen", "Add to Home screen", "Thêm vào màn hình chính", "Thêm vào màn hình Chờ", "@string/widgets_manual_title" ], timeout: 8000 }, saveAs: pinUi }
      - { tool: assert_value, args: { value: "{pinUi}", match: "." } }
      - { tool: system_tap_text, args: { text: "@string/widgets_manual_ok", exact: true }, when: { value: "{pinUi}", match: "hand|bằng tay" } }
      - { tool: system_key, args: { key: back }, when: { value: "{pinUi}", notMatch: "hand|bằng tay" } }
      - { tool: system_wait_text, args: { text: "@string/widgets_section_home", timeout: 8000 } }
  - at: main/widgets
    to: main/widgets
    intent: "Add Bedtime"
    steps:
      - { tool: system_tap_text, args: { text: [ "Add Bedtime", "Thêm Giờ ngủ" ], exact: true, timeout: 8000 } }
      - { tool: system_wait_any_text, args: { texts: [ "Add to home screen", "Add to Home screen", "Thêm vào màn hình chính", "Thêm vào màn hình Chờ", "@string/widgets_manual_title" ], timeout: 8000 }, saveAs: pinUi }
      - { tool: assert_value, args: { value: "{pinUi}", match: "." } }
      - { tool: system_tap_text, args: { text: "@string/widgets_manual_ok", exact: true }, when: { value: "{pinUi}", match: "hand|bằng tay" } }
      - { tool: system_key, args: { key: back }, when: { value: "{pinUi}", notMatch: "hand|bằng tay" } }
      - { tool: system_wait_text, args: { text: "@string/widgets_section_home", timeout: 8000 } }
  - at: main/widgets
    to: main/widgets
    intent: "Add 7-day journal (below the fold)"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/widgets_journal" } }
      - { tool: system_tap_text, args: { text: [ "Add 7-day journal", "Thêm Nhật ký 7 ngày" ], exact: true, timeout: 8000 } }
      - { tool: system_wait_any_text, args: { texts: [ "Add to home screen", "Add to Home screen", "Thêm vào màn hình chính", "Thêm vào màn hình Chờ", "@string/widgets_manual_title" ], timeout: 8000 }, saveAs: pinUi }
      - { tool: assert_value, args: { value: "{pinUi}", match: "." } }
      - { tool: system_tap_text, args: { text: "@string/widgets_manual_ok", exact: true }, when: { value: "{pinUi}", match: "hand|bằng tay" } }
      - { tool: system_key, args: { key: back }, when: { value: "{pinUi}", notMatch: "hand|bằng tay" } }
      - { tool: system_wait_text, args: { text: "@string/widgets_journal", timeout: 8000 } }
  - { at: main/widgets, to: main/you }
verify:
  - { tool: assert_text, args: { text: "@string/tab_you", exact: true, timeout: 5000 } }
---

# ClamTone v7 — Add from Widgets and shortcuts (WG-03)

Each Add calls `requestPinAppWidget`. A launcher that supports pinning shows its own dialog ("Add to home screen" on the
Pixel launcher); one that does not makes the app show "Add it by hand" with three steps. The leg accepts either, then
backs out (Back on the launcher dialog, "Got it" on the sheet), so running the plan never adds a widget.

The Add buttons are tapped through adb (`system_tap_text`): the launcher dialog takes the foreground, and agent-device
refuses a tap whose result leaves the app. Their content description is "Add <widget name>".

The pin dialog is the launcher's: Pixel's says "Add to home screen", Samsung One UI's (SM-M215F, Android 12) asks
"Thêm vào màn hình Chờ?" with Thoát / Thêm. Back closes either without adding.
