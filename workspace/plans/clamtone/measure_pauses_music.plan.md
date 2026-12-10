---
name: clamtone_measure_pauses_music
app: clamtone
platforms: [android]
goal: "Start a sound on Listen, open sound matching and start measuring, leave it, and check the sound is playing again on Listen; then pause it"
request: "Bug đã sửa 73d5acf: đo tông trong im lặng — nhạc đang phát tạm dừng khi đo và chỉ phát lại khi rời màn đo"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 45000 }
start: { launch: relaunch }
flow:
  - at: main/listen
    to: main/listen
    steps:
      - { tool: tap_text, args: { text: ["Play", "Phát"], exact: true } }
      - { tool: tap_if_present_text, args: { text: ["Play anyway", "Vẫn phát"], exact: true, timeout: 3000 } }
    checks:
      - { tool: wait_text, args: { text: ["Playing", "Đang phát"], exact: true, timeout: 8000 } }
  - { at: main/listen, to: main/you }
  - { at: main/you, to: matching/intro }
  - at: matching/intro
    to: matching/check
    checks:
      # Measuring started: the left/right check plays its own tones, the mix must be silent meanwhile.
      - { tool: assert_text, args: { text: ["Check your headphones", "Kiểm tra tai nghe"], exact: true } }
  - at: matching/check
    to: main/you
    steps:
      - { tool: back, args: {} }
      - { tool: tap_if_present_text, args: { text: ["Later", "Để sau"], exact: true, timeout: 3000 } }
  - at: main/you
    to: main/listen
    checks:
      # Leaving the measurement gives the mix back: it plays again by itself.
      - { tool: wait_text, args: { text: ["Playing", "Đang phát"], exact: true, timeout: 8000 } }
  - at: main/listen
    to: main/listen
    steps:
      - { tool: tap_text, args: { text: ["Pause", "Tạm dừng"], exact: true } }
    checks:
      - { tool: wait_text, args: { text: ["Paused", "Đã dừng"], exact: true, timeout: 5000 } }
verify:
  - { tool: assert_text, args: { text: ["LIBRARY", "THƯ VIỆN"], exact: true, timeout: 5000 } }
---

# ClamTone — measuring pauses the music and gives it back (73d5acf)

Sound matching plays test tones; a mix playing underneath made the match meaningless. Since 73d5acf the mix is
paused for the whole measurement and resumes only when the user leaves it. The screen cannot show the silence
itself (the engine state is internal), so the plan checks the half it can see: the mix plays again on Listen
after leaving the measurement.

Plays sound for a few seconds and leaves it paused. Nothing is measured or saved.
