---
id: player/main
identify:
  anyText:
    - "@string/player_now_playing"
  noneText:
    # Listen's status line "Playing" / "Đang phát" folds to the same words as NOW PLAYING.
    - "@string/listen_library"
    - "@string/timer_fade_title"
    - "@string/save_summary"
    - "@string/mix_add_sound"
    - "@string/mix_fourth_title"
    - No headphones found
    - Không thấy tai nghe
inputs: []
---
Full player (MX-01): the mix name, play button, volume, and three tiles Mix / Timer / Save. The tab bar stays under it.
Opened from the Listen hero card or the mini player. The sheets (mix, timer, save) draw over it, hence the noneText.
Identified by one distinctive text in English or Vietnamese (the app follows the device language).
