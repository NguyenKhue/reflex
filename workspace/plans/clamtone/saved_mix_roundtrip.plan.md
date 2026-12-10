---
name: clamtone_saved_mix_roundtrip
app: clamtone
platforms: [android]
goal: "Set a 15-minute sleep timer in the player, save the mix, reopen the player and see Saved, play the saved mix from Your mixes and see its timer running, then delete it by swiping"
request: "Bug đã sửa 8502934 (Player giữ Saved khi mở lại), 068c88a (phát lại mix đã lưu chạy luôn hẹn giờ), 85cdd83 (vuốt để xoá mix)"
status: draft
inputs: []
options: { legTimeoutMs: 180000, stepTimeoutMs: 90000 }
start: { launch: relaunch }
flow:
  # A run that lost its device before its teardown leaves "Reflex test" saved: the player then opens on
  # it and says Saved, and leg "player/main → player/save" finds no Save. Clean before as well as after.
  - &clean_leftover_mix
    at: main/listen
    to: main/listen
    steps:
      - { tool: wait_text, args: { text: "@string/listen_library", exact: true, timeout: 15000 } }
      # The test ad's validator pops up a few seconds after Listen renders; met mid-scroll it stops the
      # capture on a screen nothing can name (2026-12-10). Wait for it and close it first.
      - { tool: tap_if_present_text, args: { text: "Dismiss", exact: true, timeout: 6000 } }
      # Two pages reach "Your mixes" under the hero and the library; each page costs ~13 s on the M21.
      - { tool: capture_texts, args: { pattern: "^Reflex test$", pages: 2, direction: down, required: false }, saveAs: leftover }
      # The delete of the last flow leg, from a fresh Listen (the capture above scrolled past the row).
      - tool: launch_app
        args: { package: dev.lowtide.clamtone, relaunch: true }
        when: { value: "{leftover}", match: "Reflex test" }
      - tool: wait_text
        args: { text: "@string/listen_library", exact: true, timeout: 15000 }
        when: { value: "{leftover}", match: "Reflex test" }
      - tool: scroll_to_text
        args: { text: "Reflex test", exact: true, direction: down, maxSwipes: 6 }
        when: { value: "{leftover}", match: "Reflex test" }
      - tool: scroll
        args: { direction: down }
        when: { value: "{leftover}", match: "Reflex test" }
      - tool: tap_if_present_text
        args: { text: "Dismiss", exact: true, timeout: 6000 }
        when: { value: "{leftover}", match: "Reflex test" }
      - tool: swipe_within
        args: { text: "Reflex test", exact: true, fx1: 0.95, fy1: 0.5, fx2: 0.0, fy2: 0.5, durationMs: 500, within: saved_mix }
        when: { value: "{leftover}", match: "Reflex test" }
      - tool: tap_if_present_text
        args: { text: "@string/listen_delete_mix_confirm", exact: true, timeout: 3000 }
        when: { value: "{leftover}", match: "Reflex test" }
      # Gone, or the leg reports it: an at == to leg cannot tell a swallowed swipe from a delete.
      - { tool: assert_absent, args: { text: "Reflex test", exact: true, timeout: 3000 } }
      # Back to the top: with no saved mix the capture stops under the library on the ad and the packs,
      # where nothing names Listen and the leg cannot tell it arrived. Scrolling back up from there did not
      # move (the swipe starts on the native ad, 2026-12-10, M21): open Listen afresh instead.
      - { tool: launch_app, args: { package: dev.lowtide.clamtone, relaunch: true } }
      - { tool: wait_text, args: { text: "@string/listen_library", exact: true, timeout: 15000 } }
  - at: main/listen
    to: player/main
    steps:
      # Play first: the player opened over a silent engine has no layers, and its Save stays disabled
      # (and its Play fails: see the note below).
      - { tool: tap_text, args: { text: ["Play", "Phát"], exact: true } }
      - { tool: tap_if_present_text, args: { text: ["Play anyway", "Vẫn phát"], exact: true, timeout: 3000 } }
      - { tool: wait_text, args: { text: ["Playing", "Đang phát"], exact: true, timeout: 8000 } }
      - { tool: tap_text, args: { text: ["layer", "lớp"] } }
  - at: player/main
    to: player/timer
  - at: player/timer
    to: player/main
    steps:
      - { tool: tap_text, args: { text: ["15 minutes", "15 phút"], exact: true } }
      - { tool: tap_text, args: { text: ["Done", "Xong"], exact: true } }
  - { at: player/main, to: player/save }
  - at: player/save
    to: player/main
    steps:
      # A fixed name: the row is then found by its own words, and its title spans most of the row's
      # width, which is what a swipe to delete needs. The sheet's only text field.
      - { tool: fill, args: { index: 0, text: "Reflex test" } }
      - { tool: tap_text, args: { text: "@string/save_confirm", exact: true } }
    checks:
      - { tool: assert_text, args: { text: "@string/player_saved", exact: true, timeout: 5000 } }
  - { at: player/main, to: main/listen }
  - at: main/listen
    to: player/main
    checks:
      # 8502934: the player read "Saved" from memory only, so it said Save again after reopening.
      - { tool: assert_text, args: { text: "@string/player_saved", exact: true, timeout: 5000 } }
  - { at: player/main, to: main/listen }
  - at: main/listen
    to: player/main
    steps:
      # A fresh process: the 15 minutes set above are gone, so a timer on the player can only be the
      # mix's own. (A timer already counting down is kept on purpose when another sound starts.)
      - { tool: launch_app, args: { package: dev.lowtide.clamtone, relaunch: true } }
      - { tool: wait_text, args: { text: "@string/listen_library", exact: true, timeout: 15000 } }
      - { tool: scroll_to_text, args: { text: ["1 layer", "1 lớp"], exact: true, direction: down, maxSwipes: 6 } }
      - { tool: scroll, args: { direction: down } }
      # The test ad's validator pops up over the row a few seconds after the ad renders: wait for it, close it.
      - { tool: tap_if_present_text, args: { text: "Dismiss", exact: true, timeout: 6000 } }
      # The row plays the mix it names and opens the player. (Listen's hero may carry the same name
      # once the mix has played: the row is the lower one.)
      - { tool: tap_text, args: { text: ["1 layer", "1 lớp"], exact: true, within: saved_mix } }
      # The validator can still land between the wait and the tap and swallow it: close it and tap again
      # while the row is still on screen.
      - { tool: tap_if_present_text, args: { text: "Dismiss", exact: true, timeout: 2500 } }
      # Still on Listen means the row is still listed (the hero above may show "1 layer" as well).
      - { tool: capture_texts, args: { pattern: "^(LIBRARY|THƯ VIỆN|YOUR MIXES|Your mixes|BẢN PHỐI CỦA BẠN)$", required: false }, saveAs: still }
      - tool: tap_text
        args: { text: ["1 layer", "1 lớp"], exact: true, within: saved_mix }
        when: { value: "{still}", match: "MIXES|mixes|PHỐI|LIBRARY|THƯ VIỆN" }
      - { tool: tap_if_present_text, args: { text: ["Play anyway", "Vẫn phát"], exact: true, timeout: 3000 } }
    checks:
      # 068c88a: playing a saved mix starts the timer saved with it ("Left · timer 15 minutes").
      - { tool: wait_text, args: { text: ["timer 15 minutes", "hẹn giờ 15 phút"], timeout: 8000 } }
  - at: player/main
    to: main/listen
    steps:
      - { tool: tap_text, args: { text: ["Pause", "Tạm dừng"], exact: true } }
      - { tool: tap_text, args: { text: ["Back", "Quay lại"], exact: true } }
  - at: main/listen
    to: main/listen
    steps:
      # A fresh Listen: coming back from the player re-renders the test ad under the row mid-drag.
      - { tool: launch_app, args: { package: dev.lowtide.clamtone, relaunch: true } }
      - { tool: wait_text, args: { text: "@string/listen_library", exact: true, timeout: 15000 } }
      - { tool: scroll_to_text, args: { text: ["1 layer", "1 lớp"], exact: true, direction: down, maxSwipes: 6 } }
      - { tool: scroll, args: { direction: down } }
      # 85cdd83: swipe a saved mix to the left to delete it, then confirm.
      # The test ad re-renders when Listen comes back, and the SDK's "AdMob native ad validator" pops up over
      # the row a moment later and swallows the drag. Wait for it and dismiss it (Dismiss only closes the
      # validator; it is not a tap on the ad). The wait also lets the scroll's fling stop.
      - { tool: tap_if_present_text, args: { text: "Dismiss", exact: true, timeout: 6000 } }
      - { tool: swipe_within, args: { text: "Reflex test", exact: true, fx1: 0.95, fy1: 0.5, fx2: 0.0, fy2: 0.5, durationMs: 500, within: saved_mix } }
      - { tool: tap_if_present_text, args: { text: "@string/listen_delete_mix_confirm", exact: true, timeout: 3000 } }
      - { tool: tap_if_present_text, args: { text: "Dismiss", exact: true, timeout: 2500 } }
      # One more drag when the first was not taken: the row is still listed.
      - { tool: capture_texts, args: { pattern: "^Reflex test$", required: false }, saveAs: left }
      - tool: tap_if_present_text
        args: { text: "Dismiss", exact: true, timeout: 2000 }
        when: { value: "{left}", match: "Reflex test" }
      - tool: swipe_within
        args: { text: "Reflex test", exact: true, fx1: 0.95, fy1: 0.5, fx2: 0.0, fy2: 0.5, durationMs: 500, within: saved_mix }
        when: { value: "{left}", match: "Reflex test" }
      - tool: tap_text
        args: { text: "@string/listen_delete_mix_confirm", exact: true, timeout: 5000 }
        when: { value: "{left}", match: "Reflex test" }
      # Back to the top, where Listen is recognised by LIBRARY.
      - { tool: scroll_to_text, args: { text: "@string/listen_library", exact: true, direction: up, maxSwipes: 8 } }
    checks:
      # 85cdd83: the row is gone, and with the only mix gone so is the Your mixes heading (the hero above may
      # still name the paused mix). Down to the packs, which sit right under the mixes, and look.
      - { tool: scroll_to_text, args: { text: ["PACKS", "Packs", "GÓI ÂM THANH"], exact: true, direction: down, maxSwipes: 8 } }
      - { tool: assert_absent, args: { text: ["YOUR MIXES", "Your mixes", "BẢN PHỐI CỦA BẠN"], exact: true, timeout: 3000 } }
      - { tool: scroll_to_text, args: { text: "@string/listen_library", exact: true, direction: up, maxSwipes: 8 } }
verify:
  - { tool: assert_text, args: { text: "@string/listen_library", exact: true, timeout: 5000 } }
# Whatever the verdict: a "Reflex test" mix left by a row that failed before its delete leg makes the next run
# start with a mix in "Your mixes" (and the hero named after it). Delete it when it is there; do nothing when not.
teardown:
  launch: relaunch
  # A passing row deleted the mix in its last leg and checked it is gone: only a row that stopped
  # earlier leaves "Reflex test" behind.
  when: not_pass
  flow:
    - *clean_leftover_mix
---

# ClamTone — a saved mix keeps its state (8502934, 068c88a, 85cdd83)

Three fixes around saved mixes in one walk: the player keeps showing "Saved" when reopened (it now reads the mixes
in Room), playing a saved mix starts the sleep timer saved with it, and a saved mix can be deleted by swiping its
row in "Your mixes".

**Not read-only:** saves one mix and deletes it again; it plays sound for a few seconds and leaves it paused.
Needs room for one more mix on the free plan (fewer than three saved). The swipe leg is the fragile one: its
swipe runs across the mix's title, which spans most of the row.

Found by this plan (2026-12-10, SM-M215F): with no saved mix, the Listen hero opened the player with no mix
(`mixName = null`, "0 layers playing"); its Play then called `play()` on an empty engine, which failed with
"This sound can't play — the file may not have finished downloading". Fixed in ClamTone 88cb5d0 (tapping the hero
with nothing playing now plays first); the plan still plays from Listen first.
