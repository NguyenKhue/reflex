---
name: clamtone_notch_preview_after_paywall
app: clamtone
platforms: [android]
goal: "Measure the tone, start the free preview of the cut sound, open Premium from Keep this sound, close it without buying, start the preview again and check the engine really plays it"
request: "Luồng test bug: preview SM-05 → Keep this sound → Premium → back → nghe lại thì đồng hồ chạy mà không có tiếng"
status: draft
inputs: []
options: { legTimeoutMs: 90000, stepTimeoutMs: 60000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - { at: main/you, to: matching/intro }
  - { at: matching/intro, to: matching/check }
  - { at: matching/check, to: matching/tone }
  - { at: matching/tone, to: matching/fine }
  - { at: matching/fine, to: matching/profile }
  - { at: matching/profile, to: matching/preview }
  - { at: matching/preview, to: paywall/main }
  - { at: paywall/main, to: matching/profile }
  - at: matching/profile
    to: matching/preview
    steps:
      - { tool: clear_logcat, args: {} }
      - { tool: tap_text, args: { text: ["Hear it free for a minute", "Nghe thử miễn phí 1 phút", "Hear it again", "Nghe lại"], exact: true } }
    checks:
      # The bug: the countdown ran but the engine was never prepared again, so nothing played.
      # A fixed build prepares the session again (AndroidAudioEngine logs it) and ExoPlayer starts.
      - { tool: expect_logcat, args: { pattern: "D/AndroidAudioEngine: prepare\\(", timeout: 10000 } }
      # expect_logcat reads `adb logcat -v brief`: "I/ExoPlayerImpl( 1234): Init …", the pid between tag and colon.
      - { tool: expect_logcat, args: { pattern: "ExoPlayerImpl\\(\\s*\\d+\\): Init", timeout: 10000 } }
      - { tool: assert_text, args: { text: ["Playing, cut at", "Đang phát, cắt ở"], timeout: 5000 } }
  - { at: matching/preview, to: matching/profile }
verify:
  - { tool: assert_text, args: { text: "@string/matching_profile_save", exact: true, timeout: 10000 } }
---

# ClamTone — the cut-sound preview plays again after Premium

Regression flow for SM-05 (fixed 2026-12-09 in the app repo, `SoundMatchingViewModel.startPreview`): "Keep this sound"
stops the preview's sound on the way to Premium. `AudioEngine.stop()` drops the players but keeps `state.layers`, and
the preview used to read "has layers" as "can play": back from Premium, the countdown ran and the phone stayed silent.

The screen alone cannot show the bug — "Playing, cut at N Hz" and the countdown come from the ViewModel either way —
so the second preview leg checks the engine in logcat instead. The log is cleared right before that tap, so the
`prepare(` line can only come from the second start.

Needs an onboarded app on the **free plan** (Premium users get no preview); run `clamtone_first_run` once first.
**Not read-only:** it measures again and saves a new ringing-tone profile (the first candidate tone, notch off). It
plays sound twice and leaves it stopped. It never buys: Premium is closed with "Close".
