---
name: clamtone_widgets_home
app: clamtone
platforms: [android]
goal: "The home-screen widgets, the Quick Settings tile and the playback notification work without opening the app: Quick play starts the last sound, Now listening shows it with the time left, +15 adds time, the tile and the widget pause it, and Journal's Today opens How is today"
request: "v7 W1–W4, T1, N1"
status: draft
inputs: []
options: { legTimeoutMs: 240000, stepTimeoutMs: 60000 }
start: { launch: relaunch }
flow:
  - at: main/listen
    to: main/listen
    intent: "Home screen: start from silence, play from Quick play, Now listening follows, +15 adds time, pause from the widget"
    steps:
      - { tool: system_key, args: { key: home } }
      - { tool: system_scroll_to_text, args: { text: "@string/widget_quick_play", direction: left, maxSwipes: 4 } }
      # The relaunch stopped playback, but the widgets may say LISTENING for a few seconds until they
      # refresh (Glance took over 10 s on an emulator short of memory). Wait for Play; only if it never comes is something
      # really playing, and it is paused.
      - { tool: system_wait_any_text, args: { texts: "@string/w_play_cd", exact: true, within: "@string/widget_quick_play", timeout: 25000 }, saveAs: idle }
      - { tool: system_tap_text, args: { text: "@string/w_pause_cd", exact: true, within: "@string/widget_now_playing" }, when: { value: "{idle}", match: "^$" } }
      - { tool: system_wait_text, args: { text: "@string/w_play_cd", exact: true, within: "@string/widget_quick_play", timeout: 30000 } }
      - { tool: system_tap_text, args: { text: "@string/w_play_cd", exact: true, within: "@string/widget_quick_play" } }
      - { tool: system_wait_text, args: { text: "@string/w_listening", within: "@string/widget_now_playing", timeout: 30000 } }
      - { tool: system_wait_text, args: { text: "@string/w_pause_cd", exact: true, within: "@string/widget_quick_play", timeout: 10000 } }
      - { tool: system_capture_text, args: { pattern: "\\d+ MIN LEFT|CÒN \\d+ PHÚT", within: "@string/widget_now_playing" }, saveAs: leftBefore }
      - { tool: system_tap_text, args: { text: "+15", exact: true, within: "@string/widget_now_playing" } }
      - { tool: system_wait_any_text, args: { texts: [ "zzz-never" ], timeout: 2500 } }
      - { tool: system_capture_text, args: { pattern: "\\d+ MIN LEFT|CÒN \\d+ PHÚT", within: "@string/widget_now_playing" }, saveAs: leftAfter }
      # +15 must change the minutes left: the two captures may not be equal.
      - { tool: assert_value, args: { value: "{leftBefore}|{leftAfter}", notMatch: "^(.*)\\|\\1$" } }
      # Widgets redraw ~10 s after a cold start on the M21: 30 s still catches the 35–75 s lag fixed in WidgetSync.
      # On a phone whose launcher put Bedtime on another page (the M21: page 4, the others on page 3) swipe to it and back.
      - { tool: system_scroll_to_text, args: { text: "@string/widget_bedtime", direction: left, maxSwipes: 2 } }
      - { tool: system_wait_text, args: { text: "@string/w_fading", within: "@string/widget_bedtime", timeout: 10000 } }
      - { tool: system_scroll_to_text, args: { text: "@string/w_listening", direction: right, maxSwipes: 2 } }
      - { tool: system_tap_text, args: { text: "@string/w_pause_cd", exact: true, within: "@string/widget_now_playing" } }
      - { tool: system_wait_text, args: { text: "@string/w_play_cd", exact: true, within: "@string/widget_now_playing", timeout: 10000 } }
      - { tool: launch_app, args: { relaunch: true } }
  - at: main/listen
    to: main/listen
    intent: "Quick Settings: the ClamTone tile plays and stops, and the playback notification says what plays"
    steps:
      - { tool: system_key, args: { key: quick_settings } }
      # Android 12 cannot offer the tile (no add-tile dialog): a phone where nobody dragged it into the tray (the M21)
      # has none, and the tile steps are skipped; the emulator (Android 13+) adds it from You › Widgets and runs them.
      - { tool: system_scroll_to_text, args: { text: "@string/tile_label", direction: left, fy: 0.3, maxSwipes: 3, required: false, checked: false }, saveAs: tile }
      - { tool: system_scroll_to_text, args: { text: "@string/tile_label", direction: left, fy: 0.3, maxSwipes: 3, checked: false }, when: { value: "{tile}", match: "." } }
      - { tool: system_wait_text, args: { text: "@string/tile_label", exact: true, checked: false, timeout: 8000 }, when: { value: "{tile}", match: "." } }
      - { tool: system_tap_text, args: { text: "@string/tile_label", exact: true, checked: false }, when: { value: "{tile}", match: "." } }
      - { tool: system_wait_text, args: { text: "@string/tile_label", exact: true, checked: true, timeout: 10000 }, when: { value: "{tile}", match: "." } }
      - { tool: system_key, args: { key: notifications }, when: { value: "{tile}", match: "." } }
      - { tool: system_wait_text, args: { text: [ "fades out at", "tắt dần lúc" ], timeout: 10000 }, when: { value: "{tile}", match: "." } }
      - { tool: system_key, args: { key: quick_settings }, when: { value: "{tile}", match: "." } }
      - { tool: system_scroll_to_text, args: { text: "@string/tile_label", direction: left, fy: 0.3, maxSwipes: 3, checked: true }, when: { value: "{tile}", match: "." } }
      - { tool: system_tap_text, args: { text: "@string/tile_label", exact: true, checked: true }, when: { value: "{tile}", match: "." } }
      - { tool: system_wait_text, args: { text: "@string/tile_label", exact: true, checked: false, timeout: 10000 }, when: { value: "{tile}", match: "." } }
      - { tool: system_key, args: { key: collapse } }
      - { tool: launch_app, args: { relaunch: true } }
  - at: main/listen
    to: main/journal_entry
    intent: "7-day journal widget: Today opens How is today"
    steps:
      - { tool: system_key, args: { key: home } }
      - { tool: system_scroll_to_text, args: { text: "@string/w_journal", direction: left, maxSwipes: 4 } }
      # A tap while the launcher page is still sliding only stops the slide: read the button again first.
      - { tool: system_wait_text, args: { text: "@string/w_today", exact: true, within: "@string/widget_journal", timeout: 5000 } }
      - { tool: system_tap_text, args: { text: "@string/w_today", exact: true, within: "@string/widget_journal" } }
      # Debug builds: the app-open TEST ad can cover the screen the widget opened; close it with its own control
      # ("Continue to app"), only when it carries the "Test Ad" label, never by tapping the ad.
      - { tool: wait_any_text, args: { texts: [ "Test Ad" ], timeout: 6000, required: false }, saveAs: testAd }
      - { tool: tap_text, args: { text: [ "Continue to app", "Tiếp tục đến ứng dụng" ], exact: true }, when: { value: "{testAd}", match: "." } }
      - { tool: wait_any_text, args: { texts: [ "@string/entry_title" ], timeout: 10000, required: false }, saveAs: opened }
      - { tool: system_tap_text, args: { text: "@string/w_today", exact: true, within: "@string/widget_journal" }, when: { value: "{opened}", match: "^$" } }
      - { tool: wait_text, args: { text: "@string/entry_title", timeout: 15000 } }
  - { at: main/journal_entry, to: main/journal }
verify:
  - { tool: assert_text, args: { text: "@string/tab_journal", exact: true, timeout: 5000 } }
---

# ClamTone v7 — widgets, the tile and the notification (W1–W4, T1, N1)

Needs the four ClamTone widgets on a home-screen page and the ClamTone tile in Quick Settings (pin them once from
You › Widgets and shortcuts, or `clamtone_widgets_add` without backing out). Everything outside the app goes through
the `system_*` tools: adb input plus `uiautomator`, because agent-device reads the launcher but not the shade.

- Quick play's Play starts the last sound while the launcher stays in front; Now listening then shows LISTENING and
  "NN MIN LEFT", and +15 changes that number (the two captures must differ). Bedtime shows FADES OUT while it plays.
- The tile is a checkable box around its "ClamTone" label: off → tap → on, and the notification shade shows the
  playback notification ("Tuned around … · fades out at …"); tap again → off.
- Journal's Today opens How is today (JR-02) straight away.

Each leg comes back to the app with a relaunch: bringing the running app back to the front can show a full-screen
interstitial, and on a fresh emulator Android's "Viewing full screen" hint (System UI, which the snapshot cannot see)
covers its Close. A cold start shows no interstitial.

Not covered here: Bedtime's tap opens Sleep, but a test interstitial ad covers it right after launch.
