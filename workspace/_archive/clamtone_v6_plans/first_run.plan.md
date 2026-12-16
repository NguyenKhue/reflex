---
name: clamtone_first_run
app: clamtone
platforms: [android]
goal: "From a fresh install, go through onboarding skipping every question, without playing or setting reminders, and land on the Listen tab"
request: "Cold start lần đầu: xoá data, đi hết onboarding (bỏ qua câu hỏi) rồi vào Listen"
status: draft
inputs: []
options: { legTimeoutMs: 120000, stepTimeoutMs: 70000 }
start: { launch: fresh }
flow:
  - { at: main/onboarding, to: main/onboarding_where }
  - { at: main/onboarding_where, to: main/onboarding_when }
  - { at: main/onboarding_when, to: main/onboarding_sounds }
  - { at: main/onboarding_sounds, to: main/onboarding_mix }
  - { at: main/onboarding_mix, to: main/listen }
verify:
  - { tool: assert_text, args: { text: ["Journal", "Nhật ký"], exact: true, timeout: 10000 } }
---

# ClamTone — first run

`launch: fresh` clears the app's data, so this is the first-run cold start (ON-01 to ON-05). Nothing is
answered, played or scheduled. Run it before `clamtone_profile_journey` and before generating a baseline
profile: both need an onboarded app, because the tabs do not exist until onboarding is finished.
