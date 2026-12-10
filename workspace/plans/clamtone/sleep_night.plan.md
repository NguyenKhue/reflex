---
name: clamtone_sleep_night
app: clamtone
platforms: [android]
goal: "Open tonight's night of the sleep programme from the Sleep tab, check its three parts are listed, and go back (read-only)"
request: "Luồng thường: chương trình ngủ, mở đêm hôm nay"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/nights }
  - at: main/nights
    to: main/night
    checks:
      - { tool: assert_text, args: { text: ["Read · 1 minute", "Đọc · 1 phút"], exact: true } }
  - { at: main/night, to: main/nights }
verify:
  - { tool: assert_text, args: { text: ["YOUR PROGRESS", "TIẾN ĐỘ CỦA BẠN"], exact: true, timeout: 5000 } }
---

# ClamTone — one night of the sleep programme

The Sleep tab lists fourteen nights; tonight's has a Start button. A night has three parts (Read, Do, Set) and a
Finish button. Read-only: no part is marked done.
