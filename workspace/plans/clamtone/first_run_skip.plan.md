---
name: clamtone_first_run_skip
app: clamtone
platforms: [android, ios]
goal: "From a fresh install go through onboarding without measuring, skip the guide, and land on Listen"
request: "v7: onboarding, bỏ qua đo tông và hướng dẫn"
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
verify:
  - { tool: assert_text, args: { text: "@string/listen_measure_label", exact: true, timeout: 5000 } }
---

# ClamTone v7 — first run, measuring skipped

ON-01 → ON-02 → ON-03 → ON-04 (Later) → ON-05b (the default sound) → GE-00 (Skip) → Listen.
With no tone saved, Listen keeps its "Find your tone" card: the verify checks it.
`launch: fresh` clears the app's data, so every later plan starts from this unmeasured state.
