---
name: clamtone_premium_restore
app: clamtone
platforms: [android, ios]
goal: "Premium from You: Restore purchases answers without buying (nothing to restore, or the store is not available and nothing was charged), and Back returns to You"
request: "v7: PW-01 Khôi phục giao dịch"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 40000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - { at: main/you, to: paywall/main }
  - at: paywall/main
    to: main/you
    intent: "Restore purchases: either PW-01's inline 'no earlier purchase' line, or PW-02b's 'did not finish' with 'not charged'; then leave"
    steps:
      - { tool: scroll_to_text, args: { text: "@string/paywall_restore" } }
      - { tool: tap_text, args: { text: "@string/paywall_restore", exact: true } }
      - { tool: wait_any_text, args: { texts: [ "@string/paywall_nothing_to_restore", "@string/paywall_failed_title" ], timeout: 30000 }, saveAs: outcome }
      # A restore never ends silently: one of the two answers has to show.
      - { tool: assert_value, args: { value: "{outcome}", match: "." } }
      # Every failure body tells the user nothing was charged (no store key in a debug build: "Google Play is not available").
      - { tool: wait_any_text, args: { texts: [ "You have not been charged", "Bạn chưa bị trừ tiền" ], timeout: 5000 }, saveAs: charged, when: { value: "{outcome}", match: "did not finish|chưa hoàn tất|không hoàn tất" } }
      - { tool: assert_value, args: { value: "{charged}", match: "." }, when: { value: "{outcome}", match: "did not finish|chưa hoàn tất|không hoàn tất" } }
      - { tool: tap_text, args: { text: "@string/paywall_back_settings", exact: true, index: -1 }, when: { value: "{outcome}", match: "did not finish|chưa hoàn tất|không hoàn tất" } }
      - { tool: tap_text, args: { text: "@string/paywall_close", exact: true }, when: { value: "{outcome}", match: "^(?!.*(did not finish|chưa hoàn tất|không hoàn tất)).+" } }
verify:
  - { tool: assert_text, args: { text: "@string/settings_section", exact: true, timeout: 5000 } }
---

# ClamTone v7 — Premium: Restore purchases

Never buys: only Restore purchases is pressed, which asks the store for earlier purchases and charges nothing.
A debug build without a store key answers StoreUnavailable (PW-02b, "Google Play is not available right now. You have
not been charged."); with a store and an account that never bought, PW-01 shows "No earlier purchase was found".
Either way the plan leaves by the screen's own Back / Close.
