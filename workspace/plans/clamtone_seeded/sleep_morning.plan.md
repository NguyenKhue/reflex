---
name: clamtone_sleep_morning
app: clamtone
platforms: [android]
goal: "SL-03: the morning after a night the app opens Good morning by itself with the night's numbers; an answer and Save to journal open How is today; it shows once per night"
request: "v7: SL-03 Chào buổi sáng"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - at: main/listen
    to: main/morning
    intent: "The app comes to the front on the morning after an ended night: SL-03 opens on its own"
    steps:
      - { tool: wait_text, args: { text: "@string/morning_title", timeout: 20000 } }
    checks:
      - { tool: assert_text, args: { text: "@string/morning_listened", exact: true } }
      # The seeded night listened 3600 s.
      - { tool: assert_text, args: { text: [ "60 MIN", "60 PHÚT" ], exact: true } }
      - { tool: assert_text, args: { text: "@string/morning_skip", exact: true } }
  - at: main/morning
    to: main/journal_entry
    intent: "Slept well, then Save to journal: How is today opens"
    steps:
      - { tool: tap_text, args: { text: "@string/sleep_answer_good", exact: true } }
      - { tool: wait_text, args: { text: "@string/morning_prefill_note", timeout: 5000 } }
      - { tool: scroll_to_text, args: { text: "@string/morning_save" } }
      - { tool: tap_text, args: { text: "@string/morning_save", exact: true } }
      - { tool: wait_text, args: { text: "@string/entry_title", timeout: 10000 } }
  - { at: main/journal_entry, to: main/journal }
  - at: main/journal
    to: main/listen
    intent: "Once per night: coming back to the app does not show SL-03 again"
    steps:
      - { tool: launch_app, args: { relaunch: true } }
      - { tool: wait_any_text, args: { texts: [ "@string/morning_title" ], timeout: 8000, required: false }, saveAs: again }
      - { tool: assert_value, args: { value: "{again}", match: "^$" } }
verify:
  - { tool: assert_absent, args: { text: "@string/morning_title", timeout: 3000 } }
---

# ClamTone v7 — SL-03, the morning after a night

Needs one ended night that has not been summarised, on a device whose clock is between 04:00 and 14:59 on that night's
morning. It lives outside `plans/clamtone/` so the everyday suite does not run it without its data. Run it with its
seed, which touches no clock and no setting (debug builds only, test data):

    plans/clamtone_seeded/seed_morning_night.sh <serial> && reflex run plans/clamtone_seeded/ --serial <serial>

The script stops the app, replaces every sleep_session row with one night (02:00–06:00 today, 60 minutes of sound)
and refuses to run outside 04:00–14:59.
