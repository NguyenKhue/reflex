---
name: clamtone_journal_pages
app: clamtone
platforms: [android]
goal: "From the Journal tab open today's entry and close it without saving, then open the 30-day report and go back (read-only)"
request: "Luồng thường: nhật ký — mở bản ghi hôm nay, báo cáo 30 ngày"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/journal }
  - at: main/journal
    to: main/journal_entry
    checks:
      # Save stays "Pick a number first" until a number is chosen; Skip today is always there.
      - { tool: assert_text, args: { text: ["Skip today", "Bỏ qua hôm nay"], exact: true } }
  - { at: main/journal_entry, to: main/journal }
  - at: main/journal
    to: main/report
    checks:
      - { tool: assert_text, args: { text: ["Average score", "Điểm trung bình"], exact: true } }
  - { at: main/report, to: main/journal }
verify:
  - { tool: assert_text, args: { text: ["ENTRIES", "BẢN GHI"], exact: true, timeout: 5000 } }
---

# ClamTone — journal entry and report

Read-only: the entry is closed without picking a number, the report is only looked at (no PDF, no sharing).
