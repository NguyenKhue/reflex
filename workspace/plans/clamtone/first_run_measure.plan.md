---
name: clamtone_first_run_measure
app: clamtone
platforms: [android, ios]
goal: "From a fresh install take the quick two-step tone measurement in onboarding, start listening, skip the guide and land on Listen"
request: "v7: onboarding có đo tông nhanh (SM-Q1, SM-Q2, ON-05)"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 45000 }
start: { launch: fresh }
flow:
  - { at: main/onboarding, to: main/onboarding_goals }
  - { at: main/onboarding_goals, to: main/onboarding_how }
  - { at: main/onboarding_how, to: main/onboarding_offer }
  - { at: main/onboarding_offer, to: main/onboarding_setup }
  - { at: main/onboarding_setup, to: main/onboarding_match }
  - { at: main/onboarding_match, to: main/onboarding_profile }
  - { at: main/onboarding_profile, to: guide/intro }
  - { at: guide/intro, to: main/listen }
verify:
  - { tool: assert_absent, args: { text: "@string/listen_measure_label", exact: true, timeout: 5000 } }
---

# ClamTone v7 — first run with the quick measurement

Onboarding's own measurement is the quick one: SM-Q1 sets the volume while a test tone plays (without headphones it
only warns), SM-Q2 asks whether the tone sounds like the ringing ("Yes, close"), and ON-05 shows the saved profile.
The full three-step measurement (SM-01…05) is `measure_from_you`. Once a tone is saved, Listen drops its "Find your
tone" card: the verify checks it is gone.
