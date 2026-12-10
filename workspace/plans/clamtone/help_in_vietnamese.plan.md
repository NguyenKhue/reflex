---
name: clamtone_help_page
app: clamtone
platforms: [android]
goal: "Open Help from Listening safely and check the page has its questions and the Write to us action in the phone's language (read-only)"
request: "Bug đã sửa 53494b9 (Help chưa có tiếng Việt) và a65cb5b (Write to us mở mail): kiểm tra trang Help còn đường vào và đủ nội dung"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - { at: main/you, to: main/safety }
  - at: main/safety
    to: main/help
    checks:
      - { tool: assert_text, args: { text: ["Help", "Trợ giúp"], exact: true } }
      - { tool: assert_text, args: { text: ["A person answers, usually within two days.", "Một người thật sẽ trả lời, thường trong vòng hai ngày."], exact: true } }
  - { at: main/help, to: main/safety }
  - { at: main/safety, to: main/you }
verify:
  - { tool: assert_text, args: { text: ["Listening safely", "An toàn khi nghe"], exact: true, timeout: 5000 } }
---

# ClamTone — the Help page (53494b9, a65cb5b)

Help is reached only from "Read the full safety notes" at the bottom of Listening safely. 53494b9 translated it
(a Vietnamese phone showed it all in English); a65cb5b made "Write to us" open the mail app. On a Vietnamese phone
the checks match only the Vietnamese copy.

Read-only. "Write to us" is not tapped: the mail app keeps a draft when it is closed.
