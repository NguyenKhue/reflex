---
id: player/main
identify:
  anyText:
    - "@string/player_minimise"
  noneText:
    - "@string/timer_title"
    - "@string/player_stop"
inputs: []
---
Full player (HM-02): NOW PLAYING, the sound and its layers, the timer state, Play/Pause, Mixer and Timer. Minimise the player (top left) returns.
The timer and options sheets draw over it, hence the noneText. It is told apart by the minimise button, not by NOW
PLAYING: matching folds accents, so the Vietnamese "ĐANG PHÁT" also matches Listen's hero and the Mixer's
"2 lớp đang phát.". The Mixer has no minimise button, so it never matches here.
