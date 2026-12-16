---
name: clamtone_premium_gates
app: clamtone
platforms: [android]
goal: "Each Premium feature on the free plan opens Premium with its own title and Close returns where it came from: a premium pack, the report's PDF export, Measure again and Add another profile; the pack filters show only their packs"
request: "v7 PW-01 entry points, SP-01 filters"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/packs }
  - at: main/packs
    to: main/packs
    intent: "Filters: Nature hides the noise pack, Focus shows only it, All shows every pack"
    steps:
      - { tool: tap_text, args: { text: "@string/packs_filter_nature", exact: true } }
      - { tool: assert_absent, args: { text: "@string/pack_noise", exact: true, timeout: 5000 } }
      - { tool: assert_text, args: { text: "@string/pack_rain", exact: true } }
      - { tool: tap_text, args: { text: "@string/packs_filter_focus", exact: true } }
      - { tool: wait_text, args: { text: "@string/pack_noise", exact: true, timeout: 5000 } }
      - { tool: assert_absent, args: { text: "@string/pack_rain", exact: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/packs_filter_all", exact: true } }
      - { tool: wait_text, args: { text: "@string/pack_rain", exact: true, timeout: 5000 } }
  - at: main/packs
    to: main/pack
    intent: "Open a Premium pack"
    steps:
      - { tool: tap_text, args: { text: "@string/pack_rainforest", exact: true } }
  - at: main/pack
    to: main/pack
    intent: "Unlock with Premium opens Premium for this pack; a pack unlocked for the day with an ad (pack_ad_unlock) plays instead"
    steps:
      - { tool: scroll_to_text, args: { text: [ "@string/pack_cta_unlock", "@string/pack_cta_play" ] } }
      - { tool: wait_any_text, args: { texts: [ "@string/pack_cta_unlock" ], exact: true, timeout: 2000, required: false }, saveAs: locked }
      - { tool: tap_text, args: { text: "@string/pack_cta_unlock", exact: true }, when: { value: "{locked}", match: "." } }
      - { tool: wait_text, args: { text: "@string/paywall_title_pack_2", timeout: 5000 }, when: { value: "{locked}", match: "." } }
      - { tool: tap_text, args: { text: "@string/paywall_close", exact: true }, when: { value: "{locked}", match: "." } }
      - { tool: wait_text, args: { text: "@string/pack_rainforest", exact: true, timeout: 5000 } }
      - { tool: assert_text, args: { text: "@string/pack_cta_play", exact: true }, when: { value: "{locked}", match: "^$" } }
  - { at: main/pack, to: main/packs }
  - { at: main/packs, to: main/listen }
  - { at: main/listen, to: main/journal }
  - { at: main/journal, to: main/journal_entry }
  - at: main/journal_entry
    to: main/journal
    intent: "Log today (saving again replaces it): the report row needs one entry, and a fresh-launch plan may have run before"
    steps:
      - { tool: tap_text, args: { text: "3", exact: true } }
      - { tool: tap_text, args: { text: "@string/sleep_answer_good", exact: true } }
      - { tool: tap_text, args: { text: "@string/entry_save", exact: true } }
  - { at: main/journal, to: main/report }
  - at: main/report
    to: paywall/main
    intent: "Export PDF opens Premium for the report"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/report_export" } }
      - { tool: tap_text, args: { text: "@string/report_export", exact: true } }
    checks:
      - { tool: assert_text, args: { text: "@string/paywall_title_pdf", timeout: 5000 } }
  - at: paywall/main
    to: main/report
    steps:
      - { tool: tap_text, args: { text: "@string/paywall_close", exact: true } }
  - { at: main/report, to: main/journal }
  - { at: main/journal, to: main/you }
  - { at: main/you, to: main/profile }
  - at: main/profile
    to: paywall/main
    intent: "Measure again opens Premium for re-measuring"
    steps:
      - { tool: tap_text, args: { text: "@string/profile_remeasure", exact: true } }
    checks:
      - { tool: assert_text, args: { text: "@string/paywall_title_remeasure", timeout: 5000 } }
  - at: paywall/main
    to: main/profile
    steps:
      - { tool: tap_text, args: { text: "@string/paywall_close", exact: true } }
  - at: main/profile
    to: paywall/main
    intent: "Add another profile opens Premium for profiles"
    steps:
      - { tool: tap_text, args: { text: "@string/profile_add", exact: true } }
    checks:
      - { tool: assert_text, args: { text: "@string/paywall_title_profiles", timeout: 5000 } }
  - at: paywall/main
    to: main/profile
    steps:
      - { tool: tap_text, args: { text: "@string/paywall_close", exact: true } }
  - at: main/profile
    to: main/profile
    intent: "Listen to this profile plays a preview and stops it"
    steps:
      - { tool: tap_text, args: { text: "@string/profile_preview", exact: true } }
      - { tool: wait_text, args: { text: "@string/profile_preview_stop", exact: true, timeout: 8000 } }
      - { tool: tap_text, args: { text: "@string/profile_preview_stop", exact: true } }
      - { tool: wait_text, args: { text: "@string/profile_preview", exact: true, timeout: 8000 } }
  - { at: main/profile, to: main/you }
verify:
  - { tool: assert_text, args: { text: "@string/tab_you", exact: true, timeout: 5000 } }
---

# ClamTone v7 — Premium entry points on the free plan

PW-01 is one screen with a title per entry point: "Open <pack> / and every other pack", "Export the PDF report",
"Measure your tone again", "Add another sound profile". Each leg checks its title, then Close returns to the screen it
came from. Nothing is bought: the plan never touches Continue or a plan option.

Needs a saved tone (the sound profile page only exists after one): `clamtone_measure_from_you` or the onboarding
measure leaves one. The pack filters are checked on the packs list first (Nature hides "Pink and brown noise",
Focus shows only it).
