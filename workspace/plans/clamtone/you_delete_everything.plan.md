---
name: clamtone_you_delete_everything
app: clamtone
platforms: [android]
goal: "You › Delete account › Delete for good erases this phone's data and starts over: onboarding comes back, and a setting changed before is back to its default"
request: "v7 YO-01 account deletion (Delete for good)"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 45000 }
start: { launch: fresh }
# Whatever the deletion left (onboarding mid-way while the bug below stands), the plans after this one need an
# onboarded app: start fresh and go through onboarding again, as first_run_skip does.
teardown:
  launch: fresh
  flow:
    - { at: main/onboarding, to: main/onboarding_goals }
    - { at: main/onboarding_goals, to: main/onboarding_how }
    - { at: main/onboarding_how, to: main/onboarding_offer }
    - { at: main/onboarding_offer, to: main/onboarding_default }
    - { at: main/onboarding_default, to: guide/intro }
    - { at: guide/intro, to: main/listen }
flow:
  - { at: main/onboarding, to: main/onboarding_goals }
  - { at: main/onboarding_goals, to: main/onboarding_how }
  - { at: main/onboarding_how, to: main/onboarding_offer }
  - { at: main/onboarding_offer, to: main/onboarding_default }
  - { at: main/onboarding_default, to: guide/intro }
  - { at: guide/intro, to: main/listen }
  - { at: main/listen, to: main/you }
  - { at: main/you, to: main/notifications }
  - at: main/notifications
    to: main/notifications
    intent: "Change a setting that the deletion must undo: Weekly summary on"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/notify_weekly" } }
      - { tool: tap_text, args: { text: "@string/notify_weekly", exact: true } }
      - { tool: wait_text, args: { text: "@string/notify_weekly", exact: true, checked: true, timeout: 5000 } }
  - { at: main/notifications, to: main/you }
  - at: main/you
    to: main/onboarding
    intent: "Delete account → Delete for good: the data is erased and onboarding starts over"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/settings_delete" } }
      - { tool: tap_text, args: { text: "@string/settings_delete", exact: true } }
      - { tool: wait_text, args: { text: "@string/settings_delete_title", timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/settings_delete_confirm", exact: true } }
      # Starting over means the welcome (ON-01), not the step onboarding last stood on.
      - { tool: wait_any_text, args: { texts: [ "@string/onboarding_title", "@string/onboarding_default_title" ], timeout: 15000, required: false }, saveAs: after }
      - { tool: assert_text, args: { text: "@string/onboarding_title", timeout: 2000 } }
  - { at: main/onboarding, to: main/onboarding_goals }
  - { at: main/onboarding_goals, to: main/onboarding_how }
  - { at: main/onboarding_how, to: main/onboarding_offer }
  - { at: main/onboarding_offer, to: main/onboarding_default }
  - { at: main/onboarding_default, to: guide/intro }
  - { at: guide/intro, to: main/listen }
  - { at: main/listen, to: main/you }
  - { at: main/you, to: main/notifications }
  - at: main/notifications
    to: main/notifications
    intent: "The setting is back to its default: Weekly summary off"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/notify_weekly" } }
      - { tool: assert_text, args: { text: "@string/notify_weekly", exact: true, checked: false, timeout: 5000 } }
  - { at: main/notifications, to: main/you }
verify:
  - { tool: assert_text, args: { text: "@string/tab_you", exact: true, timeout: 5000 } }
---

# ClamTone v7 — Delete for good

Only the app's own data on the test device, the same data a `launch: fresh` plan clears with `pm clear`: it starts
fresh, turns Weekly summary on, deletes for good, checks onboarding comes back, goes through it again and checks Weekly
summary is off. It ends where `first_run_skip` does (onboarded, nothing measured), so the plans after it run as usual.

Found 2026-12-16 on `feature/v7-ui-refine` (d1da960): after Delete for good the app shows ON-05b "Starting point" with
its preview playing, not ON-01. `OnboardingRoute` takes its ViewModel with `metroViewModel()` outside `NavDisplay`, so it
lives on the Activity's store and `restartOnboarding()` brings back the old instance, still on its last step. The plan
expects ON-01 and fails there until that is fixed.
