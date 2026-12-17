---
name: clamtone_you_settings
app: clamtone
platforms: [android, ios]
goal: "The switches on You change and stay changed, and Check headphones when starting really asks before Play when no headphones are connected"
request: "v7 YU-01 settings: headphone check, reduce motion, high contrast"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
# The switches are the app's own settings on the device: put them back off when the run did not pass.
teardown:
  when: not_pass
  launch: relaunch
  flow:
    - { at: main/listen, to: main/you }
    - at: main/you
      to: main/you
      intent: "Headphone check, Reduce motion and High contrast off"
      steps:
        - { tool: scroll_to_text, args: { text: "@string/settings_high_contrast" } }
        - { tool: wait_any_text, args: { texts: [ "@string/settings_headphone_check" ], exact: true, checked: true, timeout: 2000, required: false }, saveAs: hp }
        - { tool: tap_text, args: { text: "@string/settings_headphone_check", exact: true }, when: { value: "{hp}", match: "." } }
        - { tool: wait_any_text, args: { texts: [ "@string/settings_reduce_motion" ], exact: true, checked: true, timeout: 2000, required: false }, saveAs: rm }
        - { tool: tap_text, args: { text: "@string/settings_reduce_motion", exact: true }, when: { value: "{rm}", match: "." } }
        - { tool: wait_any_text, args: { texts: [ "@string/settings_high_contrast" ], exact: true, checked: true, timeout: 2000, required: false }, saveAs: hc }
        - { tool: tap_text, args: { text: "@string/settings_high_contrast", exact: true }, when: { value: "{hc}", match: "." } }
flow:
  - { at: main/listen, to: main/you }
  - at: main/you
    to: main/you
    intent: "Turn on Check headphones when starting"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/settings_headphone_check" } }
      # A run that failed midway can leave it on: turn it on only when it is off.
      - { tool: wait_any_text, args: { texts: [ "@string/settings_headphone_check" ], exact: true, checked: false, timeout: 3000, required: false }, saveAs: off }
      - { tool: tap_text, args: { text: "@string/settings_headphone_check", exact: true }, when: { value: "{off}", match: "." } }
      - { tool: wait_text, args: { text: "@string/settings_headphone_check", exact: true, checked: true, timeout: 5000 } }
  - { at: main/you, to: main/listen }
  - at: main/listen
    to: main/listen
    intent: "Play with no headphones: the app asks first; Cancel plays nothing"
    steps:
      - { tool: tap_text, args: { text: "@string/w_play_cd", exact: true, within: listen_hero } }
      - { tool: wait_text, args: { text: "@string/listen_headphone_prompt_title", timeout: 8000 } }
      # Debug builds only: the AdMob native validator can pop over the dialog and hide Cancel (M21, 2026-12-16).
      # The app-level rule closes it between legs, not inside these steps; Dismiss closes the validator, not the ad.
      - { tool: wait_any_text, args: { texts: [ "AdMob native ad validator" ], timeout: 1500, required: false }, saveAs: validator }
      - { tool: tap_text, args: { text: "Dismiss", exact: true }, when: { value: "{validator}", match: "." } }
      - { tool: tap_text, args: { text: "@string/listen_headphone_prompt_cancel", exact: true } }
      - { tool: assert_absent, args: { text: "@string/listen_headphone_prompt_title", timeout: 5000 } }
      - { tool: assert_text, args: { text: "@string/w_play_cd", exact: true, timeout: 3000 } }
  - { at: main/listen, to: main/you }
  - at: main/you
    to: main/you
    intent: "Turn the headphone check off again; Reduce motion and High contrast on, then off"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/settings_headphone_check" } }
      - { tool: tap_text, args: { text: "@string/settings_headphone_check", exact: true } }
      - { tool: wait_text, args: { text: "@string/settings_headphone_check", exact: true, checked: false, timeout: 5000 } }
      - { tool: scroll_to_text, args: { text: "@string/settings_high_contrast" } }
      - { tool: tap_text, args: { text: "@string/settings_reduce_motion", exact: true } }
      - { tool: wait_text, args: { text: "@string/settings_reduce_motion", exact: true, checked: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/settings_reduce_motion", exact: true } }
      - { tool: wait_text, args: { text: "@string/settings_reduce_motion", exact: true, checked: false, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/settings_high_contrast", exact: true } }
      - { tool: wait_text, args: { text: "@string/settings_high_contrast", exact: true, checked: true, timeout: 5000 } }
      - { tool: tap_text, args: { text: "@string/settings_high_contrast", exact: true } }
      - { tool: wait_text, args: { text: "@string/settings_high_contrast", exact: true, checked: false, timeout: 5000 } }
  - { at: main/you, to: main/listen }
verify:
  - { tool: assert_text, args: { text: "@string/tab_listen", exact: true, timeout: 5000 } }
---

# ClamTone v7 — switches on You

Check headphones when starting (`UserSettings.headphoneCheck`) is off by default. On, a Play with no headphones raises
"No headphones found" (HM-01) before anything sounds; Cancel leaves it silent. The emulator and the M21 have no
headphones, which is what the plan relies on. The plan puts every switch back the way it found it.
A switch's state is read from the checkable box around its label (`checked`).
