---
name: clamtone_headphone_prompt_on_play
app: clamtone
platforms: [android]
goal: "Turn on Check headphones when starting, press Play on the Listen tab with no headphones, see the No headphones found prompt with correct wording, cancel it and check nothing plays"
request: "Bug đã sửa 9a27c3b + eebe388: Check headphones when starting phải hỏi trước khi phát; popup không còn chữ won\\'t"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - at: main/you
    to: main/you
    steps:
      # The switch is within two screens of the top, where a relaunch opens the tab.
      - { tool: scroll_to_text, args: { text: ["Check headphones when starting", "Kiểm tra tai nghe khi bắt đầu"], direction: down, maxSwipes: 3 } }
      # Its label and its state are two texts ("…khi bắt đầu", "Tắt"): read the state, tap only when off.
      - { tool: capture_values, args: { fields: { en: "Check headphones when starting", vi: "Kiểm tra tai nghe khi bắt đầu" }, valuePattern: "^(On|Off|Bật|Tắt)$", window: 2, required: false }, saveAs: before }
      - { tool: tap_text, args: { text: ["Check headphones when starting", "Kiểm tra tai nghe khi bắt đầu"], exact: true }, when: { value: "{before}", match: "=(Off|Tắt)$" } }
    checks:
      - { tool: capture_values, args: { fields: { en: "Check headphones when starting", vi: "Kiểm tra tai nghe khi bắt đầu" }, valuePattern: "^(On|Off|Bật|Tắt)$", window: 2, required: false }, saveAs: after }
      - { tool: assert_value, args: { value: "{after}", match: "=(On|Bật)$" } }
  - { at: main/you, to: main/listen }
  - at: main/listen
    to: main/headphone_prompt
    steps:
      - { tool: tap_text, args: { text: ["Play", "Phát"], exact: true } }
    checks:
      - { tool: assert_text, args: { text: ["No headphones found", "Không thấy tai nghe"], exact: true } }
      - { tool: assert_text, args: { text: ["Play anyway", "Vẫn phát"], exact: true } }
      # eebe388: a resource apostrophe used to reach the screen as a literal backslash ("won\'t").
      - { tool: assert_absent, args: { text: "\\'", timeout: 1000 } }
  - at: main/headphone_prompt
    to: main/listen
    steps:
      - { tool: tap_text, args: { text: ["Cancel", "Huỷ"], exact: true } }
    checks:
      # Cancel must not start the sound: the hero still offers Play.
      - { tool: assert_text, args: { text: ["Play", "Phát"], exact: true } }
      - { tool: assert_absent, args: { text: ["Playing", "Đang phát"], exact: true, timeout: 2000 } }
  - { at: main/listen, to: main/you }
  - at: main/you
    to: main/you
    steps:
      # Back to off, as a relaunch of this plan expects to find it.
      - { tool: scroll_to_text, args: { text: ["Check headphones when starting", "Kiểm tra tai nghe khi bắt đầu"], direction: down, maxSwipes: 3 } }
      - { tool: tap_text, args: { text: ["Check headphones when starting", "Kiểm tra tai nghe khi bắt đầu"], exact: true } }
    checks:
      - { tool: capture_values, args: { fields: { en: "Check headphones when starting", vi: "Kiểm tra tai nghe khi bắt đầu" }, valuePattern: "^(On|Off|Bật|Tắt)$", window: 2, required: false }, saveAs: restored }
      - { tool: assert_value, args: { value: "{restored}", match: "=(Off|Tắt)$" } }
verify:
  - { tool: assert_text, args: { text: ["Listening safely", "An toàn khi nghe"], exact: true, timeout: 5000 } }
---

# ClamTone — the headphone prompt before playing (9a27c3b, eebe388)

With "Check headphones when starting" on and nothing plugged in, Play asks "No headphones found" before any
sound starts; Cancel leaves it silent. eebe388 fixed the prompt's text showing `won\'t` with the backslash.
(d161c72 — a Bluetooth watch's SCO link no longer counts as headphones — needs a paired watch: not covered.)

Turns "Check headphones when starting" on for the check and off again at the end (its default). Run with no
headphones plugged in. Nothing plays.
