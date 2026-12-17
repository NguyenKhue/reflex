---
name: clamtone_measure_from_you
app: clamtone
platforms: [android, ios]
goal: "From a fresh install skip onboarding, then measure the tone from You's sound profile row and save it"
request: "v7: đo tông từ tab Bạn (SM-01…05)"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 45000 }
start: { launch: fresh }
flow:
  - { at: main/onboarding, to: main/onboarding_goals }
  - { at: main/onboarding_goals, to: main/onboarding_how }
  - { at: main/onboarding_how, to: main/onboarding_offer }
  - { at: main/onboarding_offer, to: main/onboarding_default }
  - { at: main/onboarding_default, to: guide/intro }
  - { at: guide/intro, to: main/listen }
  - { at: main/listen, to: main/you }
  - { at: main/you, to: matching/intro }
  - { at: matching/intro, to: matching/headphones }
  - { at: matching/headphones, to: matching/check }
  - { at: matching/check, to: matching/tone }
  - { at: matching/tone, to: matching/fine }
  - { at: matching/fine, to: matching/profile }
  - { at: matching/profile, to: main/you }
  - { at: main/you, to: main/profile }
  - { at: main/profile, to: main/you }
verify:
  - { tool: assert_text, args: { text: "@string/settings_section", exact: true, timeout: 5000 } }
---

# ClamTone v7 — measure from You

Fresh install so no tone is saved: the sound profile row then opens SM-01 instead of ST-04. After saving, the row
opens the profile (ST-04), which the last two legs check.
