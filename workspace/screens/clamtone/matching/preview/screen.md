---
id: matching/preview
identify:
  anyText:
    - Switch between them to hear the difference.
    - Chuyển qua lại để nghe khác biệt.
inputs: []
---
SM-05 while the free one-minute preview runs: "Playing, cut at N Hz", a countdown, Cut / Not cut, "Keep this sound"
(opens Premium) and "Stop". The countdown runs from the ViewModel whether or not the engine makes sound, so a check
that sound really started has to look at the engine (logcat), not at this screen.
