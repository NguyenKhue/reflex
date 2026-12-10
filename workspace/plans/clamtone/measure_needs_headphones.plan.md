---
name: clamtone_measure_needs_headphones
app: clamtone
platforms: [android]
goal: "With no headphones plugged in, open sound matching from the You tab, press Start, see the Plug in headphones dialog with its three choices, then leave measuring with Later"
request: "Bug đã sửa 578861d: đo tông cần tai nghe — bấm Bắt đầu mà không có tai nghe thì phải hỏi"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - { at: main/you, to: matching/intro }
  - at: matching/intro
    to: matching/headphones_needed
    steps:
      - { tool: tap_text, args: { text: ["Start", "Bắt đầu"], exact: true } }
    checks:
      - { tool: assert_text, args: { text: ["Plug in headphones to measure", "Cắm tai nghe để đo"], exact: true } }
      - { tool: assert_text, args: { text: ["Try again", "Thử lại"], exact: true } }
      - { tool: assert_text, args: { text: ["Measure anyway", "Vẫn đo"], exact: true } }
      - { tool: assert_text, args: { text: ["Later", "Để sau"], exact: true } }
  - at: matching/headphones_needed
    to: main/you
    checks:
      # Later leaves measuring altogether, like the intro's own Later: back on the You tab, no dialog.
      - { tool: assert_absent, args: { text: ["Plug in headphones to measure", "Cắm tai nghe để đo"], exact: true } }
verify:
  - { tool: assert_absent, args: { text: ["Plug in headphones to measure", "Cắm tai nghe để đo"], exact: true, timeout: 3000 } }
---

# ClamTone — measuring asks for headphones (578861d)

Pressing Start on the measuring intro with no headphones used to go straight to the left/right check, which
cannot work through the phone speaker. Since 578861d the app shows "Plug in headphones to measure" first, with
Try again / Measure anyway / Later, whatever the You tab's "Check headphones when starting" says.

**Run with nothing plugged in** (no wired or Bluetooth headphones): with headphones the dialog never shows and
the second leg fails. Read-only: nothing is measured or saved, no sound plays.
