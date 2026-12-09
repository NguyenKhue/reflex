---
name: clamtone_profile_journey
app: clamtone
platforms: [android]
goal: "Cold start an already onboarded ClamTone on the Listen tab, visit Sleep, Journal and You, and come back to Listen (read-only)"
request: "Cold start + đi qua 4 tab: hành trình chính để đo và để làm baseline profile"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 60000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/nights }
  - { at: main/nights, to: main/journal }
  - { at: main/journal, to: main/you }
  - { at: main/you, to: main/listen }
verify:
  - { tool: assert_text, args: { text: ["Journal", "Nhật ký"], exact: true, timeout: 10000 } }
---

# ClamTone — profile journey

The same journey as `baselineprofile/.../BaselineProfileGenerator.kt` in the app repo: a warm-data cold start
(`relaunch` kills and restarts the process but keeps the data) and one pass over the tabs. Needs an onboarded
app — run `clamtone_first_run` once first. Read-only: nothing is saved and no sound is started.
