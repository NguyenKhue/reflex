---
name: clamtone_you_pages
app: clamtone
platforms: [android]
goal: "Open each settings page under You (Safe listening, Notifications, Widgets and shortcuts, Help) and come back each time (read-only)"
request: "v7: các trang trong tab Bạn"
status: draft
inputs: []
options: { legTimeoutMs: 60000, stepTimeoutMs: 30000 }
start: { launch: relaunch }
flow:
  - { at: main/listen, to: main/you }
  - { at: main/you, to: main/safety }
  - { at: main/safety, to: main/you }
  - { at: main/you, to: main/notifications }
  - { at: main/notifications, to: main/you }
  - { at: main/you, to: main/widgets }
  - { at: main/widgets, to: main/you }
  - { at: main/you, to: main/help }
  - { at: main/help, to: main/you }
  - { at: main/you, to: main/listen }
verify:
  - { tool: assert_text, args: { text: "@string/tab_listen", exact: true, timeout: 5000 } }
---

# ClamTone v7 — the pages under You

ST-03, NT-02, WG-03 and ST-02, each left with system Back. No switch is touched.
