---
name: clamtone_journal_log
app: clamtone
platforms: [android, ios]
goal: "Log today in the Journal (ringing 3, slept well), then open the 30-day report and come back"
request: "v7: JR-02 ghi hôm nay, JR-03 báo cáo 30 ngày"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/journal }
  - { at: main/journal, to: main/journal_entry }
  - at: main/journal_entry
    to: main/journal
    intent: "Pick ringing 3 and Slept well, then Save"
    steps:
      - { tool: tap_text, args: { text: "3", exact: true } }
      - { tool: tap_text, args: { text: "@string/sleep_answer_good", exact: true } }
      - { tool: tap_text, args: { text: "@string/entry_save", exact: true } }
  - { at: main/journal, to: main/report }
  - { at: main/report, to: main/journal }
verify:
  - { tool: assert_text, args: { text: "@string/journal_this_week", exact: true, timeout: 5000 } }
---

# ClamTone v7 — log a day

Writes one journal entry for today (saving again replaces it). The 30-day report then counts it.
