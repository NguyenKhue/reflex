---
name: clamtone_mix_limit_delete
app: clamtone
platforms: [android, ios]
goal: "Saving a mix from the Mixer: under the free plan's three it is saved, Sleep's Sound picker lists it, a night with it puts it in Listen's RECENT, where swiping it left then Delete removes it everywhere; with three saved the sheet offers Premium instead (Close returns to the Mixer) and a swiped mix's Delete asks first, Cancel keeps it"
request: "v7 SV-01 save and its free limit, HM-01 swipe to delete"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: player/main }
  - { at: player/main, to: player/mixer }
  - at: player/mixer
    to: player/mixer
    intent: "Save the mix as Reflex mix; on a full free plan the sheet's button is Save more with Premium instead"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/mix_save" } }
      - { tool: tap_text, args: { text: "@string/mix_save", exact: true } }
      - { tool: wait_text, args: { text: "@string/save_default", timeout: 8000 } }
      # The limit line sits at the bottom of the sheet: read it before a keyboard can cover it.
      - { tool: wait_any_text, args: { texts: [ "@string/save_limit", "@string/save_limit_action" ], timeout: 3000, required: false }, saveAs: limited }
      - { tool: fill, args: { index: 0, text: "Reflex mix" }, when: { value: "{limited}", match: "^$" } }
      - { tool: keyboard, args: { action: enter }, when: { value: "{limited}", match: "^$" } }
      - { tool: tap_text, args: { text: "@string/save_limit_action", exact: true }, when: { value: "{limited}", match: "." } }
      - { tool: wait_text, args: { text: "@string/paywall_title_settings_2", timeout: 8000 }, when: { value: "{limited}", match: "." } }
      - { tool: tap_text, args: { text: "@string/paywall_close", exact: true }, when: { value: "{limited}", match: "." } }
      - { tool: tap_text, args: { text: "@string/save_confirm", exact: true, index: -1 }, when: { value: "{limited}", match: "^$" } }
      - { tool: assert_absent, args: { text: "@string/save_default", timeout: 8000 } }
      - { tool: assert_text, args: { text: "@string/mix_save", exact: true, timeout: 5000 } }
  - { at: player/mixer, to: player/main }
  - at: player/main
    to: player/main
    intent: "Pause before leaving"
    steps:
      - { tool: tap_text, args: { text: "@string/player_pause" } }
      - { tool: wait_text, args: { text: "@string/player_play", exact: true, timeout: 10000 } }
  - { at: player/main, to: main/listen }
  - { at: main/listen, to: main/sleep }
  - at: main/sleep
    to: main/sleep
    intent: "A saved mix is listed by Sleep's Sound picker (Listen shows only mixes that played): pick Reflex mix"
    steps:
      - { tool: tap_text, args: { text: "@string/sleep_sound", exact: true }, when: { value: "{limited}", match: "^$" } }
      - { tool: wait_text, args: { text: "@string/sleep_sound_sheet_title", timeout: 5000 }, when: { value: "{limited}", match: "^$" } }
      - { tool: tap_text, args: { text: "Reflex mix", exact: true }, when: { value: "{limited}", match: "^$" } }
      - { tool: assert_absent, args: { text: "@string/sleep_sound_sheet_title", timeout: 5000 }, when: { value: "{limited}", match: "^$" } }
      - { tool: assert_text, args: { text: "Reflex mix", exact: true }, when: { value: "{limited}", match: "^$" } }
  - { at: main/sleep, to: main/sleeping }
  - { at: main/sleeping, to: main/sleep }
  - at: main/sleep
    to: main/listen
    intent: "Stop the night (the mix has now played), then relaunch: while the engine still holds the mix, Listen's card stands for it and RECENT leaves it out"
    steps:
      - { tool: tap_text, args: { text: "@string/sleep_stop", exact: true } }
      - { tool: wait_text, args: { text: "@string/sleep_start", exact: true, timeout: 10000 } }
      - { tool: launch_app, args: { relaunch: true } }
  - at: main/listen
    to: main/listen
    intent: "Saved: Reflex mix is in RECENT; swipe it left and Delete it. Full: swipe the first saved mix, Cancel keeps it"
    steps:
      # Debug builds only: the AdMob native validator pops up a few seconds after Listen opens, over the RECENT rows.
      # A swipe that lands on it opens its full page and this Listen → Listen leg cannot run again. Close it first.
      - { tool: wait_any_text, args: { texts: [ "AdMob native ad validator" ], timeout: 6000, required: false }, saveAs: validator }
      - { tool: tap_text, args: { text: "Dismiss", exact: true }, when: { value: "{validator}", match: "." } }
      - { tool: scroll_to_text, args: { text: "Reflex mix" }, when: { value: "{limited}", match: "^$" } }
      - { tool: swipe_within, args: { text: "Reflex mix", within: saved_mix, fx1: 0.9, fy1: 0.5, fx2: 0.1, fy2: 0.5, durationMs: 400 }, when: { value: "{limited}", match: "^$" } }
      - { tool: swipe_within, args: { text: [ "layers ·", "lớp ·" ], within: saved_mix, fx1: 0.9, fy1: 0.5, fx2: 0.1, fy2: 0.5, durationMs: 400 }, when: { value: "{limited}", match: "." } }
      - { tool: wait_text, args: { text: "@string/listen_delete_mix_body", timeout: 8000 } }
      - { tool: tap_text, args: { text: "@string/listen_delete_mix_confirm", exact: true }, when: { value: "{limited}", match: "^$" } }
      - { tool: tap_text, args: { text: "@string/listen_delete_mix_cancel", exact: true }, when: { value: "{limited}", match: "." } }
      - { tool: assert_absent, args: { text: "@string/listen_delete_mix_body", timeout: 5000 } }
      - { tool: assert_absent, args: { text: "Reflex mix", timeout: 5000 } }
      - { tool: assert_text, args: { text: [ "layers ·", "lớp ·" ], within: saved_mix, timeout: 3000 }, when: { value: "{limited}", match: "." } }
  - at: main/listen
    to: main/sleep
    checks:
      - { tool: assert_absent, args: { text: "Reflex mix", timeout: 3000 } }
teardown:
  when: not_pass
  launch: relaunch
  flow:
    - at: main/listen
      to: main/listen
      intent: "Delete a leftover Reflex mix (only one that played is listed)"
      steps:
        # Debug builds only: the AdMob native validator pops up a few seconds after Listen opens, over the RECENT rows.
        # A swipe that lands on it opens its full page and this Listen → Listen leg cannot run again. Close it first.
        - { tool: wait_any_text, args: { texts: [ "AdMob native ad validator" ], timeout: 6000, required: false }, saveAs: validator }
        - { tool: tap_text, args: { text: "Dismiss", exact: true }, when: { value: "{validator}", match: "." } }
        - { tool: scroll_to_text, args: { text: "Reflex mix", maxSwipes: 3 } }
        - { tool: swipe_within, args: { text: "Reflex mix", within: saved_mix, fx1: 0.9, fy1: 0.5, fx2: 0.1, fy2: 0.5, durationMs: 400 } }
        - { tool: tap_text, args: { text: "@string/listen_delete_mix_confirm", exact: true } }
verify:
  - { tool: assert_text, args: { text: "@string/sleep_start", exact: true, timeout: 3000 } }
---

# ClamTone v7 — save a mix (and the free plan's limit), swipe to delete

"The free plan keeps three mixes." With fewer saved, the sheet's own "Save mix" (the last one on screen; the Mixer's
sits behind it) saves "Reflex mix", which then shows in Listen's recent rows (`saved_mix`); a swipe from right to left
asks "Delete …?" and Delete removes it, so the phone ends as it started. Listen's RECENT lists only mixes that have
played (`lastPlayedAt`, stamped by Listen and Sleep, not by saving), so the plan picks the new mix in Sleep's Sound
sheet and sleeps one night with it first; after the delete, Sleep's Sound row must no longer name it. The card above
RECENT stands for the engine's mix while a session lasts, otherwise for the default mix (onboarding makes one), and
RECENT leaves out the card's mix: the plan relaunches after the night so "Reflex mix" is a RECENT row. With three saved, the new name turns the
sheet's button into "Save more with Premium", which opens Premium (the generic title); Close returns to the Mixer with
nothing saved, and on Listen a swiped mix's Cancel keeps it. `wait_any_text` + `saveAs: limited` picks the branch;
the teardown deletes a leftover "Reflex mix" only when the row did not pass.

The name field's keyboard action is Done: `keyboard enter` hides the keyboard and keeps the sheet. `keyboard dismiss`
does not do on every phone: on SM-M215F (Samsung Keyboard) agent-device's dismiss closed the sheet and the Mixer too.
