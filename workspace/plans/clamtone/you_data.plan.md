---
name: clamtone_you_data
app: clamtone
platforms: [android]
goal: "You › Delete account asks first and Keep it deletes nothing; Export my data hands clamtone-data.json to the system share sheet, which Back closes"
request: "v7 YO-01 data rows (FN-27 export, account deletion question)"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - at: main/you
    to: main/you
    intent: "Delete account opens 'Delete everything?'; Keep it closes it (never Delete for good)"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/settings_delete" } }
      - { tool: tap_text, args: { text: "@string/settings_delete", exact: true } }
      - { tool: wait_text, args: { text: "@string/settings_delete_title", timeout: 5000 } }
      - { tool: assert_text, args: { text: "@string/settings_delete_confirm", exact: true } }
      - { tool: tap_text, args: { text: "@string/settings_delete_cancel", exact: true } }
      - { tool: assert_absent, args: { text: "@string/settings_delete_title", timeout: 5000 } }
  - at: main/you
    to: main/you
    intent: "Export my data opens the share sheet titled 'Save your data'; system Back closes it without sharing"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/settings_export" } }
      - { tool: tap_text, args: { text: "@string/settings_export", exact: true } }
      - { tool: system_capture_text, args: { pattern: "Save your data|Lưu dữ liệu của bạn|clamtone-data", timeout: 10000 } }
      - { tool: system_key, args: { key: back } }
      - { tool: wait_text, args: { text: "@string/settings_export", exact: true, timeout: 8000 } }
      - { tool: assert_absent, args: { text: "@string/settings_export_failed", timeout: 2000 } }
verify:
  - { tool: assert_text, args: { text: "@string/settings_delete", exact: true, timeout: 5000 } }
---

# ClamTone v7 — your data: delete question and export

Delete account only opens the question and answers **Keep it**: the plan never taps "Delete for good". Export my
data writes `clamtone-data.json` and opens Android's chooser titled "Save your data" (a system window, read with
`system_capture_text`); system Back closes it, so nothing is shared. A write failure would show
"The file could not be written" under the row, which the leg rules out.
