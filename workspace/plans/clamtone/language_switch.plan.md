---
name: clamtone_language_switch
app: clamtone
platforms: [android]
goal: "Switch CalmTone to Vietnamese under You › Language, check the tab bar is in Vietnamese, then go back to Follow the system"
request: "v7: đổi ngôn ngữ trong app rồi trả về theo hệ thống"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - { at: main/you, to: main/language }
  - at: main/language
    to: main/language
    intent: "Pick Tiếng Việt, see the page in Vietnamese, then pick Follow the system again"
    steps:
      - { tool: tap_text, args: { text: "Tiếng Việt", exact: true } }
      - { tool: wait_text, args: { text: "Chỉ đổi ngôn ngữ của CalmTone", timeout: 10000 } }
      - { tool: tap_text, args: { text: "@string/language_system", exact: true } }
      - { tool: wait_text, args: { text: "@string/language_body", timeout: 10000 } }
  - { at: main/language, to: main/you }
verify:
  - { tool: assert_text, args: { text: "@string/tab_you", exact: true, timeout: 5000 } }
---

# ClamTone v7 — in-app language

Picking a language recreates the screen in it; "Follow the system" returns to the device language (English on the
emulator, Vietnamese on the M21), so the checks after it name the string key and accept every language.
