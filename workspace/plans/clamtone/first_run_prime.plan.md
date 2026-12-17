---
name: clamtone_first_run_prime
app: clamtone
platforms: [android, ios]
goal: "After the first finished listening session (a 5-minute timer that runs out), ClamTone asks once which reminders to turn on (NT-01), and Later closes it without asking Android for anything"
request: "v7 NT-01 notification prime after the first session; ST-02 custom timer"
status: draft
inputs: []
options: { legTimeoutMs: 480000, stepTimeoutMs: 420000 }
start: { launch: fresh }
flow:
  - { at: main/onboarding, to: main/onboarding_goals }
  - { at: main/onboarding_goals, to: main/onboarding_how }
  - { at: main/onboarding_how, to: main/onboarding_offer }
  - { at: main/onboarding_offer, to: main/onboarding_default }
  - { at: main/onboarding_default, to: guide/intro }
  - { at: guide/intro, to: main/listen }
  - { at: main/listen, to: player/main }
  - { at: player/main, to: player/timer }
  - at: player/timer
    to: player/main
    intent: "Custom timer down to 5 minutes, then set it"
    steps:
      - { tool: tap_text, args: { text: "@string/timer_custom", exact: true } }
      - { tool: tap_text, args: { text: "@string/timer_custom_less", exact: true } }
      - { tool: tap_text, args: { text: "@string/timer_custom_less", exact: true } }
      - { tool: tap_text, args: { text: "@string/timer_custom_less", exact: true } }
      - { tool: tap_text, args: { text: "@string/timer_custom_less", exact: true } }
      - { tool: tap_text, args: { text: "@string/timer_custom_less", exact: true } }
      - { tool: tap_text, args: { text: "@string/timer_custom_less", exact: true } }
      - { tool: tap_text, args: { text: "@string/timer_custom_less", exact: true } }
      - { tool: tap_text, args: { text: "@string/timer_custom_less", exact: true } }
      - { tool: wait_text, args: { text: [ "Set 5 minutes", "Hẹn 5 phút" ], exact: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: [ "Set 5 minutes", "Hẹn 5 phút" ], exact: true } }
    checks:
      - { tool: wait_text, args: { text: [ "TIMER · 04:", "TIMER · 05:", "HẸN GIỜ · CÒN 04:", "HẸN GIỜ · CÒN 05:" ], timeout: 8000 } }
  - at: player/main
    to: player/main
    intent: "Wait for the timer to run out: the first session is finished and NT-01 asks; Later closes it"
    steps:
      - { tool: wait_text, args: { text: "@string/prime_title", timeout: 400000 } }
      - { tool: assert_text, args: { text: [ "FIRST SESSION ·", "BUỔI NGHE ĐẦU TIÊN ·" ] } }
      - { tool: tap_text, args: { text: "@string/prime_later", exact: true } }
      - { tool: assert_absent, args: { text: "@string/prime_title", timeout: 5000 } }
      - { tool: assert_text, args: { text: "@string/player_play", exact: true, timeout: 5000 } }
  - { at: player/main, to: main/listen }
verify:
  - { tool: assert_absent, args: { text: "@string/prime_title", timeout: 3000 } }
---

# ClamTone v7 — the notification prime after the first session (NT-01)

A session counts as finished when it stops after 5 minutes or when its timer runs out (AppSupervisor). From a fresh
install the plan skips measuring, sets a 5-minute custom timer (45 − 8 × 5) and waits for it to run out (~5 min);
NT-01 then opens over the player with "FIRST SESSION · 5 MIN". Later closes it without the permission dialog
("Turn on reminders" would raise Android's, which a plan never answers). The `notification_prime` exception rule taps
Later for every other plan; here the leg's own steps see it first.

Named to run right after `first_run_measure` and before the plans that need a measured tone: it clears the app's data.
