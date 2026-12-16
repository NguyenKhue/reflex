# AGENTS.md — viết và chạy test bằng `reflex`

Workspace này là nơi agent (Claude Code, Codex, …) biến một yêu cầu tự nhiên như
"mở màn Pin trong app Cài đặt rồi quay lại" thành **plan** (chuỗi chặng màn hình), rồi chạy plan đó trên thiết
bị thật bằng tool `reflex` (agent-device + bộ quyết định, hiện là Jev). Kiến thức "làm sao đi qua từng màn" nằm trong `screens/`,
dùng chung cho mọi plan và được runner **tự học thêm** mỗi khi Jev xử lý được một tình huống mới.

`reflex` bên dưới = `node ../reflex/bin/reflex.js` khi chạy từ thư mục workspace này (hoặc
`npm link` trong `reflex/` một lần). Không gán lệnh vào biến shell (`$MT`) — zsh không tách từ.

```bash
node ../reflex/bin/reflex.js doctor --platform android   # Node ≥ 22.12, adb/device, agent-device, .env
```

MCP (tuỳ chọn): `claude mcp add reflex -- node <abs>/reflex/bin/reflex.js mcp` — tool `context_show`,
`plan_validate`, `snapshot`, `screen_capture`, `screen_identify`, `run_start` + `run_status` (poll), `resume_start`.

## Bố cục

| Đường dẫn | Nội dung |
|---|---|
| `reflex.workspace.json` | `apps.<key>` (package/activity/bundleId), `defaults.platform`, `report.brand` / `report.uploadUrl` (tuỳ chọn). Không để tài khoản hay URL nội bộ ở đây |
| `.env` (gitignored) / `.env.example` | `REFLEX_TEST_PHONE`, `REFLEX_TEST_PASSWORD`, `REFLEX_TEST_PIN`, `JEV_CONFIDENCE_THRESHOLD` (0.75), `TYPESAFE_API_KEY`, `REPORT_UPLOAD_URL`. Biến shell thắng `.env`. `REFLEX_TEST_PHONE_ANDROID` / `_IOS` (và `PASSWORD_*`, `PIN_*`) thắng biến chung: chạy Android + iOS cùng lúc phải khác tài khoản, không thì đăng nhập bên này đá phiên bên kia |
| `screens/_shared/exceptions.yml` | luật cho mọi app, kiểm **đầu tiên** (eKYC/khuôn mặt → FAIL). Chỉ sửa tay |
| `screens/<app>/_app/` | `context.md` (ghi chú app), `exceptions.yml` (popup cấp app), `routes.yml` (máy ghi), `source/` (gợi ý từ `context build`) |
| `screens/<app>/core/<screen>/` | màn của app chủ: `screen.md`, `normal.yml`, `exceptions.yml`, `history.yml` |
| `screens/<app>/<miniapp>/_miniapp/` | `context.md`, `exceptions.yml` chung của mini app (vd `payments`) |
| `screens/<app>/<miniapp>/<screen>/` | màn trong mini app |
| `plans/<app>/*.plan.md` | plan = chuỗi chặng màn hình; `status: passed` khi đã PASS live |
| `reports/<runId>/` | report.html, status.json, resume.json, screenshots (gitignored) |

Screen id có dạng `<group>/<screen>`, `group` là `core` hoặc tên mini app: `core/home`, `core/battery`, mini app: `payments/confirm`.

### Một màn hình

- **`screen.md`**: front-matter `id`, `identify`, `inputs`. Thân là mô tả cho agent và Jev (≤ ~80 dòng).
  ```yaml
  ---
  id: core/home
  identify:                    # tất cả điều kiện có mặt phải đúng; so fold dấu, contains
    anyId: ["searchBar"]       # test ID (identifier hoặc node text dạng btn_continue) — ổn định nhất
    allText: ["Giao dịch", "Ưu đãi"]
    # anyText: [...]           # ít nhất một
    # noneText: [...]          # không được có (phân biệt màn giống nhau / popup vẽ đè)
  inputs: [phone]              # TÊN input màn này nhận (không phải giá trị)
  ---
  ```
  Không dùng text hay đổi (placeholder xoay vòng, lời chào theo giờ, số dư, ngày giờ) làm `identify`.
- **Chữ của app theo key: `"@string/<key>"`.** `reflex strings import <app> <thư mục app>` đọc mọi
  file XML trong `values*/` (`strings.xml`, `strings_notifications.xml`…; Android, Compose Multiplatform) vào `screens/<app>/_app/strings.yml` (commit; không sửa tay,
  nhập lại khi copy của app đổi). Trong plan (`flow`, `teardown`, `verify`) và `identify`, viết `"@string/listen_library"`
  thay cho `["LIBRARY", "THƯ VIỆN"]`: lúc tải nó thành danh sách chữ của mọi ngôn ngữ, ngôn ngữ mặc định trước; trong
  một danh sách thì được trải vào. Key mà hai module định nghĩa khác nhau được giữ là `<module>:<key>`. Chuỗi có
  placeholder (`%1$s`) bị từ chối: app không bao giờ hiện nó y như vậy. `normal.yml` / `exceptions.yml` giữ chữ thường
  (learner viết lại các file này). `screen capture` tự viết `@string/…` cho chữ khớp đúng một key.
- **`normal.yml`**: case **một bước** sang màn kế tiếp. Nhiều case cùng `to` được phép. Runner thử theo thứ tự
  `verified` → `learned` → `draft`.
  ```yaml
  - to: core/login_method        # màn NGAY SAU, không bao giờ xa hơn
    intent: "Enter the phone number and continue"
    steps:                        # DSL tool của reflex (tap_text, fill, wait_text, …)
      - { tool: fill, args: { index: 0, text: "{phone}" } }
      - { tool: tap_text, args: { text: "btn_continue", exact: true } }
    waitMs: 25000                 # tuỳ chọn: màn sau tới chậm (backend)
    status: verified              # draft | learned | verified
  ```
- **`exceptions.yml`**: tình huống không phụ thuộc màn đích.
  ```yaml
  - id: otp_resend_popup
    when: { allText: ["Bạn chưa nhận được mã OTP?"] }   # anyId | allText | anyText | noneText
    do: { tap: "Huỷ" }            # đúng một: tap | back | retry {wait,max} | fail | blocked
  ```
  `fail` = bug hoặc kỳ vọng sai. `blocked` = môi trường (UAT lỗi, hết hàng, bảo trì), không phải bug.
  Exception được kiểm theo tầng: `_shared` → màn → `_miniapp` → `_app`.

### Plan

```yaml
---
name: settings_open_battery
app: settings
platforms: [android]
goal: "Open the Battery screen of Settings and come back to the main list (read-only)"   # tiếng Anh, cho bộ quyết định
request: "mở màn Pin trong app Cài đặt rồi quay lại"
status: draft                                               # passed sau khi PASS live
inputs: []                                                  # plan có đăng nhập thì khai báo: { name: password, required: true, secret: true }
start: { launch: relaunch }      # fresh = xoá data app (KHÔNG dùng cho app hệ thống; iOS: chỉ simulator) | relaunch | attach
flow:
  - { at: core/home, to: core/battery }                     # một chặng có thể đi qua nhiều màn
  - at: core/battery
    to: core/home
    checks:                      # assertion trên màn `to` — không bao giờ lên bộ quyết định
      - { tool: assert_text, args: { text: "Network & Internet", exact: true } }
verify:
  - { tool: assert_text, args: { text: "Network & Internet", exact: true, timeout: 5000 } }
teardown:                        # tuỳ chọn: dọn những gì plan tạo ra, chạy sau MỖI row dù pass hay fail
  launch: relaunch               # mặc định relaunch (row có thể dừng ở bất kỳ đâu) | attach | fresh
  when: always                   # mặc định always | not_pass: chỉ sau row không pass
  flow:
    - { at: core/home, to: core/home }
---
```

Mỗi chặng có thể có `intent`, `data` (ghi đè giá trị row cho riêng chặng đó), `checks`, và `steps` (thao tác
riêng của plan, chạy thay `normal.yml`, không được học). `at` của chặng sau phải bằng `to` của chặng trước.

`teardown` là các chặng dọn dẹp (xoá mix/bản nháp plan đã tạo) để lần chạy sau không gặp lại dữ liệu cũ. Nó chạy
sau verdict và sau ảnh lỗi của từng row, **không đổi verdict**: teardown fail chỉ là cảnh báo trong report. Row
dừng `needs_agent` thì teardown đợi, và chạy khi `resume` xong (trong suite thì không ai resume, nên teardown chạy luôn). Chặng teardown nhập thông tin đăng nhập thì cả plan
bị coi là nhạy cảm (agent không được chạy).
Chặng `at == to` (đứng yên một màn, chỉ chạy `steps`) **fail khi một step của nó fail**: chặng đó "tới nơi" ngay từ đầu,
nên các step là thứ duy nhất nó kiểm tra. Lỗi ghi rõ step nào (`step 9 (system_wait_text): …`).

**Ngoài app (Android): công cụ `system_*`.** Widget trên màn hình chính, ô Cài đặt nhanh, khay thông báo, hộp thoại ghim
của launcher không nằm trong cây của app, và agent-device từ chối cú chạm làm app rời màn hình. Dùng:
`system_key {key: home|back|notifications|quick_settings|collapse}`, `system_scroll_to_text {text, direction: left, fy}`
(lật trang launcher / trang Cài đặt nhanh; `required: false` thì không fail, value rỗng khi không thấy),
`system_tap_text`, `system_wait_text`, `system_wait_any_text` (không bao giờ fail, value = chữ khớp hoặc rỗng, dùng với
`saveAs` + `when`), `system_capture_text {pattern}` (lấy một chữ khớp regex làm value), `system_assert_absent`.
`within: <nhãn khung>` chỉ nhận phần tử nằm trong khung có nhãn đúng như vậy (widget mang tên của nó; nhận list cho
nhiều ngôn ngữ), `checked: true|false` đọc trạng thái bật/tắt của công tắc hoặc của khung có thể bật/tắt bao quanh nhãn
(ô tile). Xong việc ngoài app thì về app bằng `launch_app {relaunch: true}`: đưa app đang chạy ra trước có thể bật
quảng cáo toàn màn hình. Trong app, `wait_text` / `assert_text` cũng nhận `checked` và `within: <test id>`.
`reflex run <thư mục> --skip a,b` bỏ các plan có tên chứa một trong các chữ đó (plan cần thứ máy không có).
**Giờ của máy: `device_time`.** `device_time {addMinutes, roundUpTo}` lấy đồng hồ của máy (Android: `adb shell date`),
cộng phút, làm tròn lên rồi trả về `%H:%M` làm value (một nhắc nhở vài phút nữa). `device_time {at: "{at}", format:
"%-H"}` định dạng lại giờ đã lưu thay vì đọc đồng hồ lần nữa, nên nhãn giờ và nhãn phút luôn từ cùng một lần đọc
(`%H %M` có số 0 đứng đầu, `%-H %-M` thì không; không dùng `{H}` vì ngoặc nhọn là biến của plan).
Thông báo: `system_expand_notification {title, until}` mở rộng thông báo có tiêu đề đó (One UI chỉ hiện nút hành động khi
đã mở rộng), không bấm nếu `until` đã hiện trong hàng của nó.
`wait_any_text {texts, checked: true|false, required: false}` dò trạng thái một công tắc mà không fail (value rỗng khi
công tắc không ở trạng thái đó): bật một công tắc chỉ khi nó đang tắt.
Mỗi app có thể có `plans/<app>/COVERAGE.md`: bảng tính năng ↔ plan, phần cố ý không phủ và lý do. Thêm plan thì cập
nhật bảng đó. Plan nào cần dữ liệu (mục nhật ký, bản phối đã lưu) thì tự tạo trước: plan `launch: fresh` xoá dữ liệu
app, và thứ tự chạy trong suite là theo tên file.

Thiếu cột data thì lấy lần lượt từ `{env:VAR}`, `.env` (`REFLEX_TEST_PHONE/PASSWORD/PIN`), rồi `defaults.account` của manifest (chỉ giá trị không nhạy cảm). `when: not_pass` chỉ chạy teardown sau row không pass: dùng khi flow của plan đã tự dọn và kiểm tra việc
đó ở chặng cuối (plan mix đã lưu xoá mix rồi `assert_absent`), để row pass khỏi tốn thêm một lượt dọn.

## Quy trình khi nhận yêu cầu test

1. **Xác định app + phạm vi.** App là key trong `apps` của `reflex.workspace.json` (vd `settings` = package
   `com.android.settings`; thêm app mới bằng `reflex app init`). Yêu cầu mơ hồ thì hỏi người dùng. Nhiều tính năng thì mỗi tính năng một plan.
2. **Tìm plan có sẵn** trong `plans/<app>/`. Có plan phù hợp thì chạy luôn (bước 6).
3. **Phác thảo chặng**, tham khảo plan đã có. Ví dụ: Home → Pin → quay lại Home. `reflex context show --app <key>` liệt kê màn và plan đã có.
4. **Màn đã có** trong `screens/` thì dùng lại nguyên vẹn. **Màn thiếu** thì tạo màn `draft`:
   - Đưa app tới màn đó (chạy plan tới chặng trước, hoặc thao tác tay), rồi
     `reflex screen capture --as <group>/<screen> --app <key> --serial <s>`. Lệnh ghi `screen.md` với text
     và test ID thật (đã lọc riêng tư) làm gợi ý `identify`.
   - Sửa `identify` cho chắc (ưu tiên test ID; thêm `noneText` nếu giống màn khác), viết `normal.yml` với
     case `status: draft` đoán từ màn đã chụp hoặc từ source app.
   - Mini app mới thì thêm `screens/<app>/<miniapp>/_miniapp/context.md`.
   - Kiểm tra: `reflex screen identify --app <key> --serial <s>` phải ra đúng màn đang đứng.
5. `reflex plan validate plans/<app>/<slug>.plan.md`, sửa tới khi ok.
   Validate còn so `identify` với các màn thật mà run trên máy này từng tới (`.agentic/seen.json`): cảnh báo khi một
   màn thật bị nhận thành màn khác hoặc hoà giữa hai màn (thêm `noneText` / `identify` cụ thể hơn), khi copy đổi làm
   `identify` không còn khớp, và khi plan nhắm tới màn chưa run nào tới (màn không có trong app, hoặc `identify` chưa
   được kiểm). Đọc kỹ các cảnh báo này trước khi chạy.
6. `reflex run plans/<app>/<slug>.plan.md --serial <s> --screenshots fail --json` rồi đọc dòng
   `REFLEX_JSON`. Exit: `0` pass, `1` fail/blocked/error/invalid, `3` needs_agent.
   Cả thư mục: `reflex run plans/<app>/ --serial <s> [--match <chữ trong tên file>]` chạy mọi `*.plan.md`
   theo thứ tự tên, in một bảng pass/fail (kèm đường dẫn report và ảnh lỗi) vào `reports/suite_*/suite.md`.
   Plan lỗi runner (`error`, vd daemon không trả lời) thì daemon của reflex được khởi động lại trước plan sau.
   Máy rớt khỏi adb (cáp lỏng) thì suite đợi máy quay lại tối đa 90 giây rồi chạy tiếp; không quay lại thì dừng,
   các plan còn lại ghi `skipped`. Teardown fail (kể cả một bước fail trong chặng `at == to`) hiện trong cột lý do.
   Plan dừng `needs_agent` trong suite thì suite đi tiếp: muốn resume, chạy riêng plan đó.
7. **Báo cáo**: status từng row (`pass`/`fail`/`blocked`/`needs_agent`), chặng dừng + lý do, `captures`, số
   lần gọi Jev, mục **"Knowledge changes"** (case/rule đã học, lên hạng, hạ cấp, gỡ) và đường dẫn report.
   Nhắc người dùng xem lại phần đã học bằng `reflex knowledge review --app <key>` trước khi tin nó.
8. Plan PASS live và người dùng muốn giữ thì đặt `status: passed`.

### Runner làm gì ở mỗi chặng (tool tự làm)

Mỗi vòng: snapshot → **nhận diện màn** → **exception** khớp thì xử lý → **đã tới `to`** thì chạy `checks` và
xong chặng → **case đã biết** của màn hiện tại thì chạy rồi đợi màn đổi → không có case thì **hỏi Jev** một
action (bấm / điền input theo TÊN / cuộn / back, hoặc verdict `arrived` / `fail` / `blocked`).

- Jev có confidence ≥ `JEV_CONFIDENCE_THRESHOLD` (mặc định 0.75, `--jev-threshold` để đổi) thì runner làm luôn.
  Chặng qua được thì cách làm đó được **lưu thành case `learned`** (hoặc exception `learned` nếu là đóng popup).
  Lần sau chạy thẳng, không cần Jev.
- Case `learned`/`draft` đúng 3 lần liên tiếp thì lên `verified`. `learned` sai 2 lần liên tiếp thì bị gỡ (vào
  `history.yml`). `verified` sai thì hạ xuống `learned`. `pinned: true` và `_shared` không bao giờ bị đổi.
- Jev không đủ tự tin, hết ngân sách, lặp action, hoặc màn không nhận diện được → dừng `needs_agent`.
- `--no-learn`: chạy mà không ghi gì vào `screens/` (CI, debug).
- Chặng có `steps` riêng mà thao tác bị một lớp phủ nuốt (exception L1 đóng nó), và máy vẫn ở `at`: `steps` được
  chạy lại **một lần** rồi mới hỏi Jev. Không áp dụng cho chặng `at == to` (không phân biệt được bước bị nuốt với
  bước đã làm xong, và xoá hai lần thì tệ hơn dừng).
- Reflex chạy daemon agent-device **riêng** trong `~/.reflex/agent-device` (đổi bằng `REFLEX_AGENT_DEVICE_STATE_DIR`),
  nên daemon mới hơn của CLI/MCP agent-device không chặn run nữa. Thiết bị thì vẫn chỉ một phiên giữ: đang có
  phiên CLI/MCP agent-device trên máy thì run lỗi `DEVICE_IN_USE` ("ownership claim…") kèm gợi ý; đóng phiên đó
  (`agent-device close`) rồi chạy lại. Suite gặp lỗi này thì dừng, các plan còn lại ghi `skipped`.
  `reflex doctor` báo phiên bản của cả hai daemon.

### Khi run trả `needs_agent` (exit 3)

Chặng `k` không vượt được. Session thiết bị vẫn giữ nguyên.

1. Đọc `reports/<runId>/resume.json` (`legIndex`, `screen` nhận diện được, lỗi, text đang hiện) và
   `reflex screen identify --serial <s>` / `reflex snapshot --serial <s>`.
2. Sửa **knowledge** (`identify` sai, case thiếu hoặc sai, exception thiếu) hoặc sửa chặng `k` trở đi của plan.
   Sửa chặng trước `k` thì resume bị từ chối (`resume_prefix_changed`), phải chạy lại từ đầu.
3. `reflex resume <runId>`. Tối đa 2 lần resume cho một chặng, sau đó dừng và hỏi người dùng.
4. `resume_lost_app` (app đã chết hoặc không còn foreground) thì chạy lại từ đầu.

## Luật bắt buộc

- Gặp xác thực tài khoản / khuôn mặt / eKYC / CCCD → **FAIL case ngay**, không bao giờ tự làm eKYC.
- Không bịa OTP, mật khẩu, token. OTP lấy bằng `fill_otp_from_api`; thiếu token thì hỏi người dùng.
- Không commit account thật, `TYPESAFE_API_KEY`, token. Account và token nằm trong `.env` (gitignored).
- Giá trị input (SĐT, mật khẩu, OTP), số tiền, token **không bao giờ** được ghi vào `screens/`, plan, report hay
  gửi cho Jev. Case dùng placeholder `{phone}`; `fill` học được không ghi `label` (trên Android nhãn của ô nhập
  chính là giá trị).
- Không đổi dữ liệu test để "cho qua" (hết mệnh giá 100k thì không tự chọn 50k): đó là `blocked`.
- So sánh số tiền, ngày, bộ đếm bằng `capture_*` + `assert_value` trong `checks`/`verify`, không giao cho Jev.
- **Một nguồn đọc màn hình: snapshot của reflex.** Xem màn hình bằng `reflex snapshot` / `reflex screen identify`
  (hoặc tool MCP cùng tên), không bằng `adb shell uiautomator dump`: hai cây khác nhau (uiautomator chỉ dump cửa sổ
  đang focus và gộp node khác, nên có lúc thiếu dialog Compose mà reflex thấy), nên một `identify` hay một `tap_text`
  viết theo dump có thể đúng trên dump mà sai lúc chạy. Reflex chỉ tự đọc qua uiautomator khi một cửa sổ hệ thống che
  app; mẫu màn thật (`seen.json`) không bao giờ lấy từ lần đọc đó.
- `goal`/`intent` viết tiếng Anh; text trên màn hình giữ nguyên tiếng Việt trong `args` / `identify` / `when`.
- Back hệ thống có thể thoát app: runner ưu tiên nút back trong app ("‹", `btn_navigation_back`).
- iOS: simulator (`--platform ios --udid <sim>`, `fresh` xoá data container của app) hoặc máy thật (không có
  `fresh`, dùng `relaunch`/`attach`); prompt passcode là việc của người. Chạy iOS với `--no-learn` cho tới khi case
  của màn đã chạy được trên iOS (case trượt trên iOS sẽ hạ cấp case của Android). `identify` nên có test ID dùng
  chung hai nền tảng: tiêu đề nhiều màu và ô Compose trên iOS không lộ text; ô Compose điền bằng `fill` + `label`
  (placeholder).
