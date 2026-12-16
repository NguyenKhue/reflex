---
name: clamtone_pack_ad_unlock
app: clamtone
platforms: [android]
goal: "A Premium pack unlocks for a day by watching an ad (Google's test rewarded ad in a debug build): the offer sheet, the video, 'is yours for a day', then the whole pack plays; when today's two free unlocks are used the pack says so instead"
request: "v7 SP-02 rewarded unlock (AD-01…03)"
status: draft
inputs: []
options: { legTimeoutMs: 180000, stepTimeoutMs: 120000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/packs }
  - at: main/packs
    to: main/pack
    intent: "Open the Premium pack Tropical night forest"
    steps:
      - { tool: tap_text, args: { text: "@string/pack_rainforest", exact: true } }
  - at: main/pack
    to: main/pack
    intent: "Watch the ad when an unlock is left; otherwise the pack is already open or says both unlocks are used"
    steps:
      - { tool: scroll_to_text, args: { text: [ "@string/pack_cta_watch", "@string/pack_note_exhausted", "@string/pack_cta_play" ] } }
      - { tool: wait_any_text, args: { texts: [ "@string/pack_cta_watch" ], timeout: 3000, required: false }, saveAs: offer }
      - { tool: wait_any_text, args: { texts: [ "reflex-unset-zz" ], exact: true, timeout: 0, required: false }, saveAs: hint }
      - { tool: wait_any_text, args: { texts: [ "reflex-unset-zz" ], exact: true, timeout: 0, required: false }, saveAs: done }
      - { tool: tap_text, args: { text: "@string/pack_cta_watch", exact: true }, when: { value: "{offer}", match: "." } }
      - { tool: wait_text, args: { text: "@string/ad_offer_title", timeout: 8000 }, when: { value: "{offer}", match: "." } }
      - { tool: assert_text, args: { text: "@string/ad_offer_later", exact: true }, when: { value: "{offer}", match: "." } }
      - { tool: tap_text, args: { text: "@string/ad_offer_play", exact: true }, when: { value: "{offer}", match: "." } }
      - { tool: system_wait_any_text, args: { texts: [ "Got it" ], exact: true, timeout: 20000 }, saveAs: hint, when: { value: "{offer}", match: "." } }
      - { tool: system_tap_text, args: { text: "Got it", exact: true }, when: { value: "{hint}", match: "." } }
      - { tool: wait_any_text, args: { texts: [ "is yours for a day", "là của bạn trong 1 ngày" ], timeout: 45000, required: false }, saveAs: done, when: { value: "{offer}", match: "." } }
      - { tool: system_key, args: { key: back }, when: { value: "{offer}|{done}", match: "^[^|]+\\|$" } }
      - { tool: wait_text, args: { text: [ "is yours for a day", "là của bạn trong 1 ngày" ], timeout: 30000 }, when: { value: "{offer}", match: "." } }
      - { tool: assert_text, args: { text: "@string/ad_done_listen", exact: true }, when: { value: "{offer}", match: "." } }
      - { tool: tap_text, args: { text: "@string/ad_done_listen", exact: true }, when: { value: "{offer}", match: "." } }
      - { tool: wait_text, args: { text: "@string/pack_rainforest", exact: true, timeout: 10000 }, when: { value: "{offer}", match: "." } }
      - { tool: tap_text, args: { text: "@string/player_pause" }, when: { value: "{offer}", match: "." } }
      - { tool: wait_text, args: { text: "@string/player_play", exact: true, timeout: 10000 }, when: { value: "{offer}", match: "." } }
      - { tool: back, args: {}, when: { value: "{offer}", match: "." } }
      - { tool: scroll_to_text, args: { text: [ "@string/pack_cta_play", "@string/pack_note_exhausted" ] } }
      - { tool: assert_absent, args: { text: "@string/pack_cta_watch", timeout: 3000 }, when: { value: "{offer}", match: "." } }
verify:
  - { tool: assert_absent, args: { text: "@string/ad_offer_title", timeout: 3000 } }
---

# ClamTone v7 — unlock a pack for a day with an ad

"Watch an ad to unlock for 1 day" opens the offer ("Watch 30 seconds, keep the pack for a day", Play the video /
Not now). The video is the ad SDK's own full-screen activity: in a debug build `TestUnitsAdConfigSource` serves
Google's test rewarded unit only, so watching it is allowed. The rule `interstitial_ad` and the stuck-leg system look
close what covers it; the reward then shows "Tropical night forest is yours for a day" with Listen now, which plays
the whole pack (five layers) in the player; back on the pack, "Play the whole pack" replaces the ad offer. Two free
unlocks a day: when they are used, or the pack is still open from an earlier run, the leg checks that state instead.
