---
id: player/main
identify:
  anyText:
    - NOW PLAYING
    - ĐANG PHÁT
  noneText:
    # Listen's status line "Playing" / "Đang phát" folds to the same words as NOW PLAYING.
    - LIBRARY
    - THƯ VIỆN
    - Fade before stopping
    - Nhỏ dần trước khi dừng
    - YOU ARE SAVING
    - BẠN ĐANG LƯU
    - Add a sound
    - Thêm âm thanh
    - Add a fourth layer with Premium
    - Thêm lớp thứ tư với Premium
    - No headphones found
    - Không thấy tai nghe
inputs: []
---
Full player (MX-01): the mix name, play button, volume, and three tiles Mix / Timer / Save. The tab bar stays under it.
Opened from the Listen hero card or the mini player. The sheets (mix, timer, save) draw over it, hence the noneText.
Identified by one distinctive text in English or Vietnamese (the app follows the device language).
